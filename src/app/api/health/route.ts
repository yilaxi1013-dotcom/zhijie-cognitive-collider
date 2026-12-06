import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export async function GET() {
  try {
    const [userCount, collisionCount] = await Promise.all([
      prisma.user.count(),
      prisma.collisionCard.count(),
    ]);
    return NextResponse.json({
      ok: true,
      status: "healthy",
      service: "ZhiJie (知界 · 认知对撞机 | 知乎黑客松 S3)",
      users: userCount,
      collisions: collisionCount,
      cloud_llm_configured: Boolean((process.env.CLOUD_LLM_API_KEY || "").trim()),
      zhihu_cli_configured: Boolean((process.env.ZHIHU_API_TOKEN || "").trim()),
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    return NextResponse.json(
      { ok: false, status: "unhealthy", error: err instanceof Error ? err.message : "DB_ERROR" },
      { status: 500 }
    );
  }
}
