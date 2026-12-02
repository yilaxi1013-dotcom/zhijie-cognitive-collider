import crypto from "node:crypto";
import { prisma } from "./db";
import { synthesizeBriefingsFromHits, type RawSearchHit } from "./ai-engine";
import { fetchCuratedLiveRssHits } from "./live-feeds";
import { searchLiveWebForTopic } from "./live-search";
import { generateHabitAwareQuoteWithAi, selectHabitAwareQuote } from "./quotes-engine";
import type { CoachTone } from "./types";
import { isSafeExternalUrl } from "./url-guard";
import { searchZhihuDiscussions } from "./zhihu-adapter";

async function searchBochaWeb(query: string, count = 4): Promise<
  Array<{ title: string; snippet: string; url: string; siteName: string }>
> {
  const apiKey = (process.env.BOCHA_API_KEY || "").trim();
  if (!apiKey) return [];
  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 9000);
    const res = await fetch("https://api.bochaai.com/v1/web-search", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        query,
        freshness: "oneWeek",
        summary: true,
        count,
      }),
      signal: ctrl.signal,
    });
    clearTimeout(timer);
    if (!res.ok) return [];
    const data = (await res.json()) as {
      data?: {
        webPages?: {
          value?: Array<{
            name?: string;
            snippet?: string;
            summary?: string;
            url?: string;
            siteName?: string;
          }>;
        };
      };
    };
    return (data.data?.webPages?.value ?? [])
      .filter((p) => p.name && p.url)
      .map((p) => ({
        title: p.name || "",
        snippet: p.summary || p.snippet || "",
        url: p.url || "",
        siteName: p.siteName || "博查实时",
      }));
  } catch {
    return [];
  }
}

export async function dispatchWebhookDigest(params: {
  webhookUrl: string;
  webhookType: string;
  nickname: string;
  profession: string;
  quoteLine?: string;
  items: Array<{
    urgency: string;
    title: string;
    factSummary: string;
    whyForYou: string;
    actionItem: string;
    sourceUrl?: string;
  }>;
}): Promise<{ sent: boolean; message: string }> {
  const safeCheck = isSafeExternalUrl(params.webhookUrl);
  if (!safeCheck.ok || !safeCheck.normalized) {
    return { sent: false, message: safeCheck.reason || "未配置有效 Webhook 地址" };
  }
  const url = safeCheck.normalized;

  const lines = params.items.map((it, i) => {
    const icon = it.urgency === "red_alert" ? "🔴" : it.urgency === "high" ? "🔵" : "🟢";
    return `${i + 1}. ${icon} **${it.title}**\n   · 事实：${it.factSummary}\n   · 洞察：${it.whyForYou}\n   · 行动：${it.actionItem}${
      it.sourceUrl ? `\n   · 原文：${it.sourceUrl}` : ""
    }`;
  });
  const quoteBlock = params.quoteLine ? `\n\n💬 ${params.quoteLine}` : "";
  const mdText = `【知界 ZHIJIE · 每日认知洞察简报】\n致 ${params.nickname}（${params.profession}）\n\n${lines.join(
    "\n\n"
  )}${quoteBlock}`;

  let payload: unknown;
  if (params.webhookType === "feishu") {
    payload = { msg_type: "text", content: { text: mdText } };
  } else if (params.webhookType === "wecom") {
    payload = { msgtype: "markdown", markdown: { content: mdText } };
  } else if (params.webhookType === "dingtalk") {
    payload = { msgtype: "markdown", markdown: { title: "知界今日认知洞察", text: mdText } };
  } else {
    payload = { title: "知界今日认知洞察", text: mdText, items: params.items };
  }

  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 7000);
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      signal: ctrl.signal,
    });
    clearTimeout(timer);
    if (!res.ok) return { sent: false, message: `Webhook 返回 HTTP ${res.status}` };
    return { sent: true, message: "已推送至你的消息通道！" };
  } catch (err) {
    return { sent: false, message: err instanceof Error ? err.message : "推送请求超时" };
  }
}

/**
 * 执行一次完整的「知乎站内问答 + 国内外一手实时检索 -> 真 AI 降噪研判 -> 写入认知简报」
 */
export async function runPatrolForUser(userId: string, opts?: { triggerPush?: boolean }) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: {
      radars: { where: { enabled: true }, orderBy: { createdAt: "asc" } },
      campaigns: {
        where: { active: true },
        include: {
          milestones: { orderBy: { dueDate: "asc" } },
          journals: { orderBy: { createdAt: "desc" }, take: 1 },
        },
        orderBy: { targetDate: "asc" },
      },
    },
  });

  if (!user) throw new Error("USER_NOT_FOUND");

  const activeRadars = user.radars.slice(0, 8);
  const activeCampaigns = user.campaigns.slice(0, 4);

  const recentBriefings = await prisma.briefingItem.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    take: 40,
    select: { fingerprint: true },
  });
  const existingFingerprints = new Set(recentBriefings.map((b) => b.fingerprint));

  const liveHits: RawSearchHit[] = [];
  if ((process.env.BOCHA_API_KEY || "").trim()) {
    const searchPromises = activeRadars.slice(0, 3).map(async (r) => {
      const kws = JSON.parse(r.keywordsJson || "[]") as string[];
      const query = `${kws.slice(0, 3).join(" ")} 最新 2026`.trim();
      const hits = await searchBochaWeb(query, 3);
      return hits.map((h) => ({
        title: h.title,
        snippet: h.snippet,
        url: h.url,
        sourceName: h.siteName,
        radarId: r.id,
        radarTitle: r.title,
        category: r.category,
      }));
    });
    const all = await Promise.all(searchPromises);
    for (const group of all) liveHits.push(...group);
  }

  const noiseFilters = JSON.parse(user.noiseFiltersJson || "[]") as string[];
  const likedTopics = JSON.parse(user.likedTopicsJson || "[]") as string[];
  const mutedTopics = JSON.parse(user.mutedTopicsJson || "[]") as string[];

  const radarQueryTopic = [
    user.subFocus || user.profession,
    ...activeRadars.slice(0, 2).map((r) => {
      const kws = JSON.parse(r.keywordsJson || "[]") as string[];
      return kws[0] || r.title;
    }),
  ]
    .filter(Boolean)
    .join(" ");

  const [zhihuLive, dualWebSearch, rssAndWebHits] = await Promise.all([
    radarQueryTopic
      ? searchZhihuDiscussions(
          radarQueryTopic,
          { token: user.zhihuApiToken, apiBase: user.zhihuApiBase },
          3
        ).catch(() => ({ via: "zhihu_site_live" as const, items: [] }))
      : Promise.resolve({ via: "zhihu_site_live" as const, items: [] }),
    radarQueryTopic
      ? searchLiveWebForTopic(radarQueryTopic, { scope: "dual" }).catch(() => ({
          results: [],
          zhQuery: "",
          globalQuery: "",
        }))
      : Promise.resolve({ results: [], zhQuery: "", globalQuery: "" }),
    fetchCuratedLiveRssHits({
      radars: activeRadars.map((r) => ({
        id: r.id,
        title: r.title,
        category: r.category,
        keywords: JSON.parse(r.keywordsJson || "[]") as string[],
        targetUrl: r.targetUrl,
      })),
      profession: user.profession || "",
      likedTopics,
    }),
  ]);

  const primaryRadar = activeRadars[0];
  // 优先注入真实知乎站内亲历者高赞讨论
  for (const zh of zhihuLive.items) {
    liveHits.push({
      title: zh.title,
      snippet: zh.desc,
      url: zh.url,
      sourceName: `${zh.badge} · 知乎实证`,
      radarId: primaryRadar?.id || "zhihu_live",
      radarTitle: primaryRadar?.title || (user.subFocus || "知乎高赞实操"),
      category: primaryRadar?.category || "custom",
      region: "domestic",
    });
  }
  for (const hit of dualWebSearch.results.slice(0, 5)) {
    liveHits.push({
      title: hit.title,
      snippet: hit.snippet,
      url: hit.url,
      sourceName: hit.sourceName,
      radarId: primaryRadar?.id || "live_dual",
      radarTitle: primaryRadar?.title || (user.subFocus || user.profession || "实时情报"),
      category: primaryRadar?.category || "custom",
      region: hit.region,
    });
  }
  liveHits.push(...rssAndWebHits);

  const synth = await synthesizeBriefingsFromHits({
    profession: user.profession || "高成长探索者",
    domainTrack: user.domainTrack || "",
    summaryBio: user.summaryBio || user.rawInput,
    coachTone: (user.coachTone as CoachTone) || "calm_strategist",
    noiseFilters,
    likedTopics,
    mutedTopics,
    activeCampaigns: activeCampaigns.map((c) => {
      const nextMs = c.milestones.find((m) => !m.completed);
      return {
        id: c.id,
        title: c.title,
        category: c.category,
        targetDate: c.targetDate,
        currentFocus: c.currentFocus,
        latestBlocker: c.journals[0]?.blockerTag || undefined,
        nextMilestone: nextMs
          ? {
              title: nextMs.title,
              dueDate: nextMs.dueDate,
              alertLevel: nextMs.alertLevel,
              note: nextMs.note,
            }
          : undefined,
      };
    }),
    radars: activeRadars.map((r) => ({
      id: r.id,
      title: r.title,
      category: r.category,
      keywords: JSON.parse(r.keywordsJson || "[]") as string[],
      whyItMatters: r.whyItMatters,
      targetUrl: r.targetUrl,
    })),
    liveHits,
    existingFingerprints,
    llmConfig: {
      provider: user.aiProvider,
      modelName: user.aiModelName,
      baseUrl: user.aiBaseUrl,
      apiKey: user.aiApiKey,
    },
  });

  const createdItems = [];
  const baseTs = Date.now();
  const totalCount = synth.items.length;
  for (let i = 0; i < totalCount; i++) {
    const item = synth.items[i];
    const row = await prisma.briefingItem.create({
      data: {
        id: `br_${crypto.randomBytes(5).toString("hex")}`,
        userId,
        radarId: item.radarId,
        campaignId: item.campaignId,
        fingerprint: item.fingerprint,
        urgency: item.urgency,
        categoryLabel: item.categoryLabel,
        title: item.title,
        factSummary: item.factSummary,
        whyForYou: item.whyForYou,
        actionItem: item.actionItem,
        sourceName: item.sourceName,
        sourceUrl: item.sourceUrl,
        searchProvider: item.searchProvider,
        createdAt: new Date(baseTs + (totalCount - i) * 20),
      },
    });
    createdItems.push(row);
  }

  const totalTokens = synth.inputTokens + synth.outputTokens;
  const minutesSaved = Math.max(8, Math.round(synth.noiseFiltered * 0.85));

  await prisma.$transaction([
    prisma.radar.updateMany({
      where: { id: { in: activeRadars.map((r) => r.id) } },
      data: { lastPatrolAt: new Date() },
    }),
    prisma.tokenUsageLog.create({
      data: {
        id: `tk_${crypto.randomBytes(5).toString("hex")}`,
        userId,
        actionType: "patrol",
        provider: synth.provider,
        inputTokens: synth.inputTokens,
        outputTokens: synth.outputTokens,
        noiseFiltered: synth.noiseFiltered,
        minutesSaved,
        note: `巡检知乎高赞 + ${activeRadars.length} 条雷达，拦截 ${synth.noiseFiltered} 条噪音，产出 ${createdItems.length} 条洞察`,
      },
    }),
  ]);

  let pushResult: { sent: boolean; message: string } | null = null;
  if (opts?.triggerPush && user.webhookUrl && createdItems.length > 0) {
    const q = await generateHabitAwareQuoteWithAi({
      domainTrack: user.domainTrack || "",
      profession: user.profession || "",
      subFocus: user.subFocus || "",
      nickname: user.nickname,
      coachTone: user.coachTone,
      llmConfig: {
        provider: user.aiProvider,
        modelName: user.aiModelName,
        baseUrl: user.aiBaseUrl,
        apiKey: user.aiApiKey,
      },
    }).catch(() =>
      selectHabitAwareQuote({
        domainTrack: user.domainTrack || "",
        subFocus: user.subFocus || "",
        nickname: user.nickname,
        coachTone: user.coachTone,
      })
    );
    pushResult = await dispatchWebhookDigest({
      webhookUrl: user.webhookUrl,
      webhookType: user.webhookType,
      nickname: user.nickname,
      profession: user.profession,
      quoteLine: `“${q.quote}” —— ${q.author}（${q.habit_context}）`,
      items: createdItems,
    });
  }

  return {
    items: createdItems,
    tokensConsumed: totalTokens,
    noiseFiltered: synth.noiseFiltered,
    minutesSaved,
    pushResult,
  };
}
