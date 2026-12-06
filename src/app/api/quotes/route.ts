import { NextRequest, NextResponse } from "next/server";
import { attachSessionCookie, getOrCreateSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { generateHabitAwareQuoteWithAi } from "@/lib/quotes-engine";

/**
 * 基于用户真实行为习惯（时段、细分赛道、打卡活跃度、近期复盘卡点、参谋风格）
 * 优先由云端实时大模型（知乎直答云端 AI 或云端 LLM）现场推荐个性化名人名言激励！
 * 支持 ?offset=1&avoid=作者1,作者2 换一句绝不重复的名人名言。
 */
export async function GET(req: NextRequest) {
  const { user, isNew } = await getOrCreateSessionUser();
  const offset = Number(req.nextUrl.searchParams.get("offset") || "0") || 0;
  const avoidRaw = (req.nextUrl.searchParams.get("avoid") || "").trim();
  const avoidAuthors = avoidRaw
    ? avoidRaw
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean)
        .slice(0, 6)
    : [];

  const [actionsCompleted, activeCampaigns] = await Promise.all([
    prisma.briefingItem.count({ where: { userId: user.id, actionDone: true } }),
    prisma.campaign.findMany({
      where: { userId: user.id, active: true },
      include: { journals: { orderBy: { createdAt: "desc" }, take: 1 } },
      orderBy: { targetDate: "asc" },
      take: 2,
    }),
  ]);

  const minDaysLeft =
    activeCampaigns.length > 0
      ? Math.max(
          0,
          Math.ceil((activeCampaigns[0].targetDate.getTime() - Date.now()) / (24 * 3600 * 1000))
        )
      : null;

  const latestJournal = activeCampaigns[0]?.journals[0];
  const hasRecentBlocker = activeCampaigns.some((c) =>
    (c.journals[0]?.blockerTag || "").startsWith("攻坚")
  );

  const quote = await generateHabitAwareQuoteWithAi({
    domainTrack: user.domainTrack || "",
    profession: user.profession || "",
    subFocus: user.subFocus || "",
    nickname: user.nickname,
    coachTone: user.coachTone,
    actionsCompleted,
    daysLeftMin: minDaysLeft,
    hasRecentBlocker,
    recentJournal: latestJournal?.content || "",
    avoidAuthors,
    offset,
    llmConfig: {
      provider: user.aiProvider,
      modelName: user.aiModelName,
      baseUrl: user.aiBaseUrl,
      apiKey: user.aiApiKey,
      zhihuToken: user.zhihuApiToken,
    },
  });

  // 缓存本次实时生成的名言，避免刷新首页重复消耗 Token
  await prisma.user.update({
    where: { id: user.id },
    data: {
      dailyQuoteJson: JSON.stringify({
        date: new Date().toISOString().slice(0, 10),
        quote,
      }),
    },
  });

  const res = NextResponse.json({ ok: true, quote });
  return isNew ? attachSessionCookie(res, user.id) : res;
}
