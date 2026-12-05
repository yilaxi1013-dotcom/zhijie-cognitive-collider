import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

/**
 * 自适应解析 SQLite 路径：
 * - 本地开发/常规服务器：直接读写 prisma/dev.db（完全持久化）；
 * - 只读云容器环境（如知乎 AI Works / 无持久化容器）：自动将预置模板库复制到 os.tmpdir() 可写目录，
 *   避免 SQLITE_READONLY 崩溃，实现“一套代码同时兼容本地与云端零库托管”！
 */
function resolveWritableSqliteUrl(): string {
  const configured = (process.env.DATABASE_URL || "file:./dev.db").trim();
  if (!configured.startsWith("file:")) return configured;

  const prismaDir = path.join(process.cwd(), "prisma");
  const localDbPath = path.join(prismaDir, "dev.db");
  const templateDbPath = path.join(prismaDir, "template.db");

  // 显式指定 AI Works 模式或项目目录不可写时，切至 os.tmpdir()
  let canWriteLocal = true;
  if (process.env.AIWORKS_MODE === "1") {
    canWriteLocal = false;
  } else {
    try {
      fs.accessSync(prismaDir, fs.constants.W_OK);
      if (fs.existsSync(localDbPath)) {
        fs.accessSync(localDbPath, fs.constants.W_OK);
      }
    } catch {
      canWriteLocal = false;
    }
  }

  if (canWriteLocal) {
    return configured;
  }

  const runtimeDbPath = path.join(os.tmpdir(), "zhijie-runtime.db");
  if (!fs.existsSync(runtimeDbPath)) {
    const src = fs.existsSync(templateDbPath)
      ? templateDbPath
      : fs.existsSync(localDbPath)
      ? localDbPath
      : null;
    if (src) {
      try {
        fs.copyFileSync(src, runtimeDbPath);
      } catch {
        // fallback to configured url
        return configured;
      }
    }
  }
  return `file:${runtimeDbPath}`;
}

const resolvedUrl = resolveWritableSqliteUrl();

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    datasources: { db: { url: resolvedUrl } },
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
  });

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
