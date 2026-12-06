import { NextRequest, NextResponse } from "next/server";
import { attachSessionCookie, getOrCreateSessionUser } from "@/lib/auth";
import { getLiveTodayGlobalDigest } from "@/lib/daily-digest";

export async function GET(req: NextRequest) {
  const { user, isNew } = await getOrCreateSessionUser();
  const force = req.nextUrl.searchParams.get("refresh") === "1";

  const payload = await getLiveTodayGlobalDigest({
    forceRefresh: force,
    zhihuConfig: {
      token: user.zhihuApiToken,
      apiBase: user.zhihuApiBase,
    },
  });

  const res = NextResponse.json({
    ok: true,
    ...payload,
  });
  return isNew ? attachSessionCookie(res, user.id) : res;
}
