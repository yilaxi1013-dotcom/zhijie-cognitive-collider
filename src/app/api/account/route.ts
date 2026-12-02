import { NextResponse } from "next/server";
import { SESSION_COOKIE_NAME, getOrCreateSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function DELETE() {
  const { user } = await getOrCreateSessionUser();
  await prisma.user.delete({ where: { id: user.id } });

  const res = NextResponse.json({
    ok: true,
    message: "已彻底清除你的知界认知档案、历史对撞卡与模型配置",
  });
  res.cookies.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
  return res;
}
