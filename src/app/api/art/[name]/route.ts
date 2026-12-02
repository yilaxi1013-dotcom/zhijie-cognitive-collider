import fs from "node:fs";
import path from "node:path";
import { NextResponse } from "next/server";

// 热替换美术资源槽位：
// 1. 优先读取用户放入 public/art/custom/<slot>.(png|webp|jpg|svg) 的自定义高清视觉（零编译生效）
// 2. 自动回退至内置《黑豹 PANTHER》黑曜水晶雕塑主视觉（零 404）
const FALLBACK_BY_SLOT: Record<string, string> = {
  app_icon_panther: "panther_icon.svg",
  app_icon_owl: "panther_icon.svg",
  hero_briefing: "panther_crystal_hero.svg",
  hero_blueprint: "panther_crystal_hero.svg",
  hero_campaign: "panther_crystal_hero.svg",
  hero_tokenpay: "panther_crystal_hero.svg",
  empty_briefing: "panther_crystal_hero.svg",
  avatar_kaoyan: "avatar_kaoyan.svg",
  avatar_ecom: "avatar_ecom.svg",
  avatar_kaogong: "avatar_kaogong.svg",
  avatar_dev: "avatar_dev.svg",
  avatar_chief: "avatar_chief.svg",
};

const MIME: Record<string, string> = {
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".svg": "image/svg+xml",
};

export async function GET(
  _req: Request,
  context: { params: Promise<{ name: string }> }
) {
  const { name } = await context.params;
  const safe = name.replace(/[^a-zA-Z0-9_-]/g, "");
  if (!safe) return new NextResponse("Not Found", { status: 404 });

  const artDir = path.join(process.cwd(), "public", "art");
  const customDir = path.join(artDir, "custom");

  // 1. 优先读取用户自定义图片
  for (const ext of [".png", ".webp", ".jpg", ".jpeg", ".svg"]) {
    const candidate = path.join(customDir, `${safe}${ext}`);
    if (fs.existsSync(candidate)) {
      const buf = fs.readFileSync(candidate);
      return new NextResponse(buf, {
        status: 200,
        headers: {
          "Content-Type": MIME[ext] || "application/octet-stream",
          "Cache-Control": "no-cache, must-revalidate",
        },
      });
    }
  }

  // 2. 回退内置黑曜水晶雕塑视觉
  const fallbackRel = FALLBACK_BY_SLOT[safe];
  if (fallbackRel) {
    const fbPath = path.resolve(artDir, fallbackRel);
    if (fs.existsSync(fbPath)) {
      const ext = path.extname(fbPath).toLowerCase();
      const buf = fs.readFileSync(fbPath);
      return new NextResponse(buf, {
        status: 200,
        headers: {
          "Content-Type": MIME[ext] || "application/octet-stream",
          "Cache-Control": "public, max-age=300",
        },
      });
    }
  }

  return new NextResponse("Not Found", { status: 404 });
}
