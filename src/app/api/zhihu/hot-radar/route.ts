import { NextRequest, NextResponse } from "next/server";
import { attachSessionCookie, getOrCreateSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { getFilteredZhihuHotList } from "@/lib/zhihu-adapter";

/**
 * 实时知乎热榜 · 目标降噪滤镜 API
 * 支持 ?refresh=1 强制拉取最新热榜并按用户目标重算信噪比
 */
export async function GET(req: NextRequest) {
  const { user, isNew } = await getOrCreateSessionUser();
  const forceRefresh = req.nextUrl.searchParams.get("refresh") === "1";

  const full = await prisma.user.findUnique({
    where: { id: user.id },
    include: { radars: { where: { enabled: true } } },
  });

  const radarKeywords = (full?.radars || []).flatMap((r) => {
    try {
      return JSON.parse(r.keywordsJson || "[]") as string[];
    } catch {
      return [];
    }
  });

  const hot = await getFilteredZhihuHotList({
    profession: full?.profession || "",
    subFocus: full?.subFocus || "",
    rawInput: full?.rawInput || "",
    radarKeywords,
    noiseFilters: JSON.parse(full?.noiseFiltersJson || "[]"),
    likedTopics: JSON.parse(full?.likedTopicsJson || "[]"),
    zhihuConfig: {
      token: full?.zhihuApiToken,
      apiBase: full?.zhihuApiBase,
    },
    forceRefresh,
  });

  const res = NextResponse.json({ ok: true, ...hot });
  return isNew ? attachSessionCookie(res, user.id) : res;
}
