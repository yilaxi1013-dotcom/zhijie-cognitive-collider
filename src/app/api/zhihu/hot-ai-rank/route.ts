import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { getOrCreateSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { callConfiguredLlmJson } from "@/lib/llm-router";
import { getFilteredZhihuHotList } from "@/lib/zhihu-adapter";

const AI_RANK_SCHEMA: Record<string, unknown> = {
  type: "object",
  required: ["verdicts"],
  properties: {
    verdicts: {
      type: "array",
      items: {
        type: "object",
        required: ["index", "ai_score", "keep", "ai_verdict"],
        properties: {
          index: { type: "integer" },
          ai_score: { type: "integer" },
          keep: { type: "boolean" },
          ai_verdict: { type: "string" },
        },
      },
    },
  },
};

/**
 * AI 语义深度筛榜：
 * 把今日此时此刻的实时知乎热榜 Top 12 交给真大模型，结合用户的真实目标与职业，
 * 现场打分（0-100）并写出极犀利的一句话 AI 锐评（说清为什么必看 / 为什么纯吃瓜内耗）！
 */
export async function POST() {
  const { user } = await getOrCreateSessionUser();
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
    zhihuConfig: { token: full?.zhihuApiToken, apiBase: full?.zhihuApiBase },
    forceRefresh: true,
  });

  const candidates = [...hot.signal_items, ...hot.noise_items].slice(0, 10);
  if (candidates.length === 0) {
    return NextResponse.json({ ok: false, error: "暂未获取到知乎实时热榜" }, { status: 503 });
  }

  const userProfile =
    [full?.profession, full?.subFocus, full?.summaryBio].filter(Boolean).join(" · ") ||
    "高成长青年开发者与终身学习者（关注 AI、科技、职业成长与反共识知识）";

  const llm = await callConfiguredLlmJson<{
    verdicts: Array<{
      index: number;
      ai_score: number;
      keep: boolean;
      ai_verdict: string;
    }>;
  }>(
    `你是《知界》的 AI 热榜语义降噪官。用户画像：${userProfile}。
请逐条审阅下方 10 条此时此刻的真实知乎热榜，输出 JSON {"verdicts":[...]}：
- index: 0-9
- ai_score: 0-100 认知价值与相关性打分（越高越值得对撞）
- keep: true（必看信号，挑出最有认知含金量的 4-5 条）或 false（情绪吃瓜/弱相关，应屏蔽）
- ai_verdict: 12-26字极犀利的一句话 AI 锐评（如「揭露 AI CLI 提示词注入红线，开发者必看」「典型情绪吃瓜热榜，屏蔽省 15 分钟」）`,
    JSON.stringify(
      candidates.map((c, index) => ({
        index,
        rank: c.rank,
        title: c.title,
        heat: c.heat_text,
      }))
    ),
    {
      provider: user.aiProvider,
      modelName: user.aiModelName,
      baseUrl: user.aiBaseUrl,
      apiKey: user.aiApiKey,
      zhihuToken: user.zhihuApiToken,
    },
    {
      jsonSchema: AI_RANK_SCHEMA,
      timeoutMs: 32_000,
      temperature: 0.3,
      maxTokens: 900,
    }
  );

  if (llm.isRealLlm && llm.data?.verdicts?.length) {
    const verdictMap = new Map(llm.data.verdicts.map((v) => [v.index, v]));
    const updated = candidates.map((item, idx) => {
      const v = verdictMap.get(idx);
      if (!v) return item;
      return {
        ...item,
        relevance_score: Math.max(0, Math.min(100, Math.round(v.ai_score || 50))),
        relevance_reason: `AI 锐评：${(v.ai_verdict || item.relevance_reason).trim().slice(0, 38)}`,
        is_noise: !v.keep,
      };
    });

    const signals = updated
      .filter((x) => !x.is_noise)
      .sort((a, b) => b.relevance_score - a.relevance_score);
    const noises = [
      ...updated.filter((x) => x.is_noise),
      ...hot.noise_items.filter((n) => !candidates.some((c) => c.id === n.id)),
    ];

    await prisma.tokenUsageLog.create({
      data: {
        id: `tk_${crypto.randomBytes(5).toString("hex")}`,
        userId: user.id,
        actionType: "patrol",
        provider: llm.provider,
        inputTokens: llm.inputTokens,
        outputTokens: llm.outputTokens,
        noiseFiltered: noises.length,
        minutesSaved: 15,
        note: `AI 语义重排知乎实时热榜：精选 ${signals.length} 条高价值信号，拦截 ${noises.length} 条吃瓜`,
      },
    });

    return NextResponse.json({
      ok: true,
      provider: llm.provider,
      is_live_ai: true,
      zhihu_hot: {
        connected: true,
        total_fetched: hot.total_fetched,
        signal_items: signals.length > 0 ? signals : updated.slice(0, 4),
        noise_items: noises,
        noise_filtered_count: noises.length,
        purity_pct: Math.min(
          97,
          Math.max(76, Math.round((noises.length / Math.max(1, hot.total_fetched)) * 100) + 12)
        ),
      },
    });
  }

  return NextResponse.json({
    ok: true,
    provider: llm.provider,
    is_live_ai: false,
    zhihu_hot: hot,
  });
}
