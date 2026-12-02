import crypto from "node:crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { prisma } from "./db";

export const SESSION_COOKIE_NAME = "zhijie_uid";

export async function getOrCreateSessionUser() {
  const cookieStore = await cookies();
  let uid = cookieStore.get(SESSION_COOKIE_NAME)?.value?.trim();
  let isNew = false;

  if (uid) {
    const existing = await prisma.user.findUnique({ where: { id: uid } });
    if (existing) {
      return { user: existing, isNew: false };
    }
  }

  uid = `zj_${crypto.randomBytes(6).toString("hex")}`;
  isNew = true;

  const created = await prisma.user.create({
    data: {
      id: uid,
      nickname: "知界探索者",
      profession: "",
      coachTone: "calm_strategist",
      pushSchedule: "08:00",
      aiProvider: "panther_builtin",
      aiModelName: "auto-live-ai",
    },
  });

  return { user: created, isNew };
}

export function attachSessionCookie(res: NextResponse, uid: string): NextResponse {
  res.cookies.set(SESSION_COOKIE_NAME, uid, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 60,
  });
  return res;
}
