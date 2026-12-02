import crypto from "node:crypto";
import { prisma } from "./db";
import {
  synthesizeBriefingsFromHits,
  type RawSearchHit,
} from "./ai-engine";
import { fetchCuratedLiveRssHits } from "./live-feeds";
import { searchLiveWebForTopic } from "./live-search";
import { getPlanDef } from "./plans";
import { generateHabitAwareQuoteWithAi, selectHabitAwareQuote } from "./quotes-engine";
import type { CoachTone } from "./types";
import { isSafeExternalUrl } from "./url-guard";

// 博查 AI 全网实时搜索（直连 PAYATHON 2026 /me/benefits 免费 20,000 次搜索权益）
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
    const pages = data.data?.webPages?.value ?? [];
    return pages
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

// 真实多渠道主动推送（借鉴 TrendRadar：支持飞书 / 企业微信 / 钉钉 / 自定义 Webhook）
export async function dispatchWebhookDigest(params: {
  webhookUrl: string;
  webhookType: string;
  nickname: string;
  profession: string;
  quoteLine?: string;
  items: Array<{ urgency: string; title: string; factSummary: string; whyForYou: string; actionItem: string; sourceUrl?: string }>;
}): Promise<{ sent: boolean; message: string }> {
  const safeCheck = isSafeExternalUrl(params.webhookUrl);
  if (!safeCheck.ok || !safeCheck.normalized) {
    return { sent: false, message: safeCheck.reason || "未配置有效 Webhook 地址" };
  }
  const url = safeCheck.normalized;

  const lines = params.items.map((it, i) => {
    const icon = it.urgency === "red_alert" ? "🔴" : it.urgency === "high" ? "🟡" : "🔵";
    return `${i + 1}. ${icon} **${it.title}**\n   · 事实：${it.factSummary}\n   · 关系：${it.whyForYou}\n   · 行动：${it.actionItem}${it.sourceUrl ? `\n   · 原文：${it.sourceUrl}` : ""}`;
  });
  const quoteBlock = params.quoteLine ? `\n\n💬 ${params.quoteLine}` : "";
  const mdText = `【黑豹 PANTHER · 每日情报简报】\n致 ${params.nickname}（${params.profession}）\n\n${lines.join("\n\n")}${quoteBlock}`;

  let payload: unknown;
  if (params.webhookType === "feishu") {
    payload = { msg_type: "text", content: { text: mdText } };
  } else if (params.webhookType === "wecom") {
    payload = { msgtype: "markdown", markdown: { content: mdText } };
  } else if (params.webhookType === "dingtalk") {
    payload = { msgtype: "markdown", markdown: { title: "黑豹今日情报简报", text: mdText } };
  } else {
    payload = { title: "黑豹今日情报简报", text: mdText, items: params.items };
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
    if (!res.ok) {
      return { sent: false, message: `Webhook 返回 HTTP ${res.status}` };
    }
    return { sent: true, message: "已真实推送到你的消息通道！" };
  } catch (err) {
    return { sent: false, message: err instanceof Error ? err.message : "推送请求超时" };
  }
}

// 执行一次完整的「全网巡检 -> 去重去水 -> 生成 3 栏参谋简报 -> 扣减 Token 账本 -> 可选主动推送」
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
      subscription: true,
    },
  });

  if (!user) throw new Error("USER_NOT_FOUND");

  const sub = user.subscription;
  const effectivePlanCode =
    sub && sub.status === "ACTIVE" ? sub.planCode : "free";
  const planDef = getPlanDef(effectivePlanCode);

  // 检查 Token 电量是否耗尽
  if (sub && sub.tokenUsed >= sub.tokenQuota) {
    throw new Error("TOKEN_QUOTA_EXCEEDED");
  }

  const activeRadars = user.radars.slice(0, planDef.max_radars);
  const activeCampaigns = user.campaigns.slice(0, planDef.max_campaigns);

  // 读取近 40 条历史指纹，严防重复推送昨天看过的新闻
  const recentBriefings = await prisma.briefingItem.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    take: 40,
    select: { fingerprint: true },
  });
  const existingFingerprints = new Set(recentBriefings.map((b) => b.fingerprint));

  // 第 1 层：优先博查实时全网搜索（若已配 BOCHA_API_KEY）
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

  // 第 2 层：零 Key 实时「国内 + 国际」全网搜索（Google News 双轨 + DuckDuckGo + 维基）+ 官网盯梢/精选 RSS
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

  const [dualWebSearch, rssAndWebHits] = await Promise.all([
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
  for (const hit of dualWebSearch.results.slice(0, 6)) {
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
          ? { title: nextMs.title, dueDate: nextMs.dueDate, alertLevel: nextMs.alertLevel, note: nextMs.note }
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

  // 倒序插入并错开 10ms 时间戳，保证最高优先级（items[0] 红灯/领域核心情报）在首页 desc 排序中稳居第 1 张黑曜主卡！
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
        note: `巡检 ${activeRadars.length} 条雷达 + ${activeCampaigns.length} 个战役，拦截 ${synth.noiseFiltered} 条水文，输出 ${createdItems.length} 条高精简报`,
      },
    }),
    ...(sub
      ? [
          prisma.subscription.update({
            where: { id: sub.id },
            data: {
              tokenUsed: { increment: totalTokens },
              patrolCountCycle: { increment: 1 },
              noiseFilteredCycle: { increment: synth.noiseFiltered },
            },
          }),
        ]
      : []),
  ]);

  let pushResult: { sent: boolean; message: string } | null = null;
  if (opts?.triggerPush && user.webhookUrl && planDef.allow_webhook && createdItems.length > 0) {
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
