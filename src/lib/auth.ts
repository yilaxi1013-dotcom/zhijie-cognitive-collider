import crypto from "node:crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { prisma } from "./db";
import { SUBSCRIPTION_PLANS } from "./plans";

export const SESSION_COOKIE = "watchowl_uid";

export async function getOrCreateSessionUser() {
  const cookieStore = await cookies();
  let uid = cookieStore.get(SESSION_COOKIE)?.value?.trim();
  let isNew = false;

  if (uid && /^[a-zA-Z0-9_-]{6,64}$/.test(uid)) {
    const existing = await prisma.user.findUnique({
      where: { id: uid },
      include: { subscription: true },
    });
    if (existing) {
      if (!existing.subscription) {
        const sub = await prisma.subscription.create({
          data: {
            id: `sub_${crypto.randomBytes(6).toString("hex")}`,
            userId: existing.id,
            planCode: "free",
            status: "INACTIVE",
            alipayMode: (process.env.ALIPAY_MODE || "demo").toLowerCase(),
            tokenQuota: SUBSCRIPTION_PLANS.free.token_quota,
          },
        });
        return { user: { ...existing, subscription: sub }, isNew: false };
      }
      return { user: existing, isNew: false };
    }
  }

  uid = `wo_${crypto.randomBytes(6).toString("hex")}`;
  isNew = true;
  const user = await prisma.user.create({
    data: {
      id: uid,
      nickname: "指挥官",
      subscription: {
        create: {
          id: `sub_${crypto.randomBytes(6).toString("hex")}`,
          planCode: "free",
          status: "INACTIVE",
          alipayMode: (process.env.ALIPAY_MODE || "demo").toLowerCase(),
          tokenQuota: SUBSCRIPTION_PLANS.free.token_quota,
        },
      },
    },
    include: { subscription: true },
  });

  return { user, isNew };
}

export function attachSessionCookie(res: NextResponse, userId: string): NextResponse {
  const isSecure =
    process.env.COOKIE_SECURE === "true" ||
    (process.env.ALIPAY_RETURN_URL || "").startsWith("https://");
  res.cookies.set(SESSION_COOKIE, userId, {
    httpOnly: true,
    sameSite: "lax",
    secure: isSecure,
    path: "/",
    maxAge: 60 * 60 * 24 * 180,
  });
  return res;
}

export function clearSessionCookie(res: NextResponse): NextResponse {
  res.cookies.set(SESSION_COOKIE, "", {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
  return res;
}
