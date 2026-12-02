import crypto from "node:crypto";
import { NextRequest } from "next/server";
import { getOrCreateSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { buildDualSearchQueries, searchLiveWebForTopic } from "@/lib/live-search";
import { callConfiguredLlmJson } from "@/lib/llm-router";
import type {
  CognitiveCollisionView,
  CognitiveRadarScores,
  DebateTurn,
  DomainResourceLink,
} from "@/lib/types";
import { searchZhihuDiscussions } from "@/lib/zhihu-adapter";

const ROUNDTABLE_SCHEMA: Record<string, unknown> = {
  type: "object",
  required: [
    "consensus_pct",
    "split_label",
    "mainstream_speech",
    "contrarian_speech",
    "global_speech",
    "insight_quote",
    "action_item",
    "blindspot_tag",
    "hype_bubble",
    "actionability",
    "long_term_value",
    "info_gap",
    "risk_level",
  ],
  properties: {
    consensus_pct: { type: "integer" },
    split_label: { type: "string" },
    mainstream_speech: { type: "string" },
    contrarian_speech: { type: "string" },
    global_speech: { type: "string" },
    insight_quote: { type: "string" },
    action_item: { type: "string" },
    blindspot_tag: { type: "string" },
    hype_bubble: { type: "integer" },
    actionability: { type: "integer" },
    long_term_value: { type: "integer" },
    info_gap: { type: "integer" },
    risk_level: { type: "integer" },
  },
};

function clampScore(v: number | undefined, fallback: number): number {
  const n = Number(v);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(12, Math.min(96, Math.round(n)));
}

/**
 * 实时多智能体检索 + 三方专家圆桌辩论 SSE 流接口：
 * 1. Agent 1（AI 检索规划官）：实时拆解中英双语检索词
 * 2. Agent 2（知乎与国际信源捕手）：并行抓取真实 zhihu.com 问答 + 国内外一手网页并实时推送到前端
 * 3. Agent 3（三方 AI 专家圆桌）：主流派 vs 知乎十年亲历者 vs 国际观察员现场交锋 + 5 维认知雷达评分 + 裁决金句
 * 4. 完整落盘至 SQLite CollisionCard，返回完整对撞档案！
 */
export async function POST(req: NextRequest) {
  const { user } = await getOrCreateSessionUser();
  const body = (await req.json().catch(() => ({}))) as {
    topic?: string;
    source_type?: "zhihu_hot" | "custom_query" | "blueprint";
    hot_excerpt?: string;
    hot_url?: string;
  };

  const topic = (body.topic || "").trim().slice(0, 120);
  if (topic.length < 2) {
    return new Response(JSON.stringify({ ok: false, error: "请输入对撞议题" }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }

  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    async start(controller) {
      const send = (event: string, data: unknown) => {
        try {
          controller.enqueue(
            encoder.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`)
          );
        } catch {
          // stream closed
        }
      };

      try {
        // STEP 1: AI 自主拆词与检索规划
        const queries = buildDualSearchQueries(topic);
        send("agent_step", {
          phase: "plan",
          agent: "AI 检索规划官",
          message: `已拆解双语检索策略：中文「${queries.zhQuery}」× 国际「${queries.globalQuery}」`,
          queries,
        });

        // STEP 2: 并行实时抓取知乎站内问答 + 国内外一手网页
        send("agent_step", {
          phase: "search",
          agent: "知乎 & 国际信源捕手",
          message: "正在实时穿透知乎高赞问答与海外一手网页，核验事实依据...",
        });

        const [zhihuRes, webRes] = await Promise.all([
          searchZhihuDiscussions(
            topic,
            { token: user.zhihuApiToken, apiBase: user.zhihuApiBase },
            4
          ).catch(() => ({
            via: "zhihu_site_live" as const,
            directAnswer: undefined as string | undefined,
            items: [] as DomainResourceLink[],
          })),
          searchLiveWebForTopic(topic, { scope: "dual" }).catch(() => ({
            results: [],
            zhQuery: queries.zhQuery,
            globalQuery: queries.globalQuery,
          })),
        ]);

        const sources: DomainResourceLink[] = [];
        const seen = new Set<string>();
        const pushSrc = (s: DomainResourceLink) => {
          const k = s.url.toLowerCase();
          if (!s.url || seen.has(k)) return;
          seen.add(k);
          sources.push(s);
        };

        if (body.hot_url) {
          pushSrc({
            title: `知乎热榜原题：${topic.slice(0, 36)}`,
            url: body.hot_url,
            badge: "知乎热榜",
            desc: body.hot_excerpt || topic,
            region: "domestic",
            source_kind: "zhihu",
          });
        }
        for (const z of zhihuRes.items) pushSrc(z);
        for (const w of webRes.results.slice(0, 5)) {
          pushSrc({
            title: w.title.slice(0, 48),
            url: w.url,
            badge: w.region === "global" ? "国际一手" : "国内实证",
            desc: w.snippet.slice(0, 110),
            region: w.region,
            source_kind: w.region === "global" ? "global" : "official",
          });
        }

        const zhCount = sources.filter(
          (s) => s.source_kind === "zhihu" || s.url.includes("zhihu.com")
        ).length;
        const globalCount = sources.filter((s) => s.region === "global").length;

        send("source_found", {
          total: sources.length,
          zhihu_count: zhCount,
          global_count: globalCount,
          sources: sources.slice(0, 6),
        });

        // STEP 3: 三方 AI 专家圆桌实时交锋辩论 + 5维认知雷达评分
        send("agent_step", {
          phase: "debate",
          agent: "三方 AI 专家圆桌",
          message: `已将 ${sources.length} 条真实信源交由 3 位不同立场 AI 专家现场辩论与量化诊断...`,
        });

        const evidenceText = [
          body.hot_excerpt ? `【热榜背景】${body.hot_excerpt}` : "",
          zhihuRes.directAnswer ? `【知乎直答】${zhihuRes.directAnswer.slice(0, 220)}` : "",
          ...sources
            .slice(0, 6)
            .map(
              (s, i) =>
                `[${i + 1}] (${s.badge}|${s.region === "global" ? "国际" : "国内"}) ${s.title} — ${s.desc.slice(0, 90)}`
            ),
        ]
          .filter(Boolean)
          .join("\n");

        const sysPrompt = `你是《知界 · AI 圆桌对撞剧场》（知乎黑客松 S3 知识洞察引擎）的总导演。
请组织 3 位立场鲜明、绝不和稀泥的 AI 专家，针对议题展开第一人称圆桌辩论（必须直接互相点名反驳！），并给出 5 维认知雷达评分（0-100 整数）：
- mainstream_speech: 【产业主流派】第一人称发言（55-90字），阐述主流共识红利与合理性，可引用信源 [1]
- contrarian_speech: 【知乎十年亲历者·毒舌避坑派】第一人称发言（65-100字），必须直接反驳主流派（如「主流派只算了明账，没算一线踩坑的隐性成本…」），揭穿反共识真相！
- global_speech: 【国际前沿观察员】第一人称发言（55-90字），跳出国内情绪圈，抛出海外一手做法/数据/信息差做降维对照！
- consensus_pct: 整数 25-78（主流共识占比）
- split_label: 6-12字分歧定性（如「实操派强拆主流泡沫」）
- insight_quote: 1句极锋利、可直接发知乎想法的裁决金句（20-45字，不带引号）
- action_item: 给用户的今日 5 分钟可验证微行动（20-45字）
- blindspot_tag: 4-8字击穿盲区标签
- hype_bubble: 情绪泡沫度(0-100)
- actionability: 普通人可落地度(0-100)
- long_term_value: 长期认知复利(0-100)
- info_gap: 国内外信息差(0-100)
- risk_level: 盲目跟风风险(0-100)`;

        const userPrompt = `【辩论议题】${topic}
【提问者背景】${user.profession || "高成长知识探索者"}${user.subFocus ? ` · ${user.subFocus}` : ""}

【刚刚实时检索到的核验信源】
${evidenceText || "请结合知乎一线实操经验与国际前沿视角进行深度交锋。"}

请输出严格 JSON。`;

        const llm = await callConfiguredLlmJson<{
          consensus_pct: number;
          split_label: string;
          mainstream_speech: string;
          contrarian_speech: string;
          global_speech: string;
          insight_quote: string;
          action_item: string;
          blindspot_tag: string;
          hype_bubble: number;
          actionability: number;
          long_term_value: number;
          info_gap: number;
          risk_level: number;
        }>(sysPrompt, userPrompt, {
          provider: user.aiProvider,
          modelName: user.aiModelName,
          baseUrl: user.aiBaseUrl,
          apiKey: user.aiApiKey,
        }, {
          jsonSchema: ROUNDTABLE_SCHEMA,
          timeoutMs: 48_000,
          temperature: 0.4,
          maxTokens: 1100,
        });

        const consensusPct = Math.max(22, Math.min(82, Math.round(llm.data?.consensus_pct || 58)));
        const contrarianPct = 100 - consensusPct;
        const splitLabel = (llm.data?.split_label || "多方激烈交锋 · 细节存盲区").trim().slice(0, 20);
        const mainstreamSpeech = (
          llm.data?.mainstream_speech ||
          `从主流趋势看，「${topic}」确实释放出明确的阶段性红利，越早顺势占位越容易拿到基准回报。`
        )
          .trim()
          .slice(0, 210);
        const contrarianSpeech = (
          llm.data?.contrarian_speech ||
          `主流派只看到了表面热闹！作为一线亲历者我必须泼冷水：多数人盲目跟风时往往忽略了前置隐性成本和幸存者偏差，必须先看清避坑红线。`
        )
          .trim()
          .slice(0, 220);
        const globalSpeech = (
          llm.data?.global_speech ||
          `把视角拉到国际一手实践可以发现，海外市场更关注长期可复现标准与真实 ROI，而非短期情绪波动，这正是国内讨论里最容易漏掉的信息差。`
        )
          .trim()
          .slice(0, 210);
        const insightQuote = (
          llm.data?.insight_quote || "看清共识背后的约束条件，比急着站队更能保护你的时间与决策。"
        )
          .replace(/^[“"「『]+|[”"」』]+$/g, "")
          .trim()
          .slice(0, 80);
        const actionItem = (
          llm.data?.action_item || "对照下方知乎问答与国际信源，用 5 分钟写下 1 条你的反直觉判断。"
        )
          .trim()
          .slice(0, 100);
        const blindspotTag = (llm.data?.blindspot_tag || "多维认知对撞").trim().slice(0, 14);

        const radarScores: CognitiveRadarScores = {
          hype_bubble: clampScore(llm.data?.hype_bubble, 66),
          actionability: clampScore(llm.data?.actionability, 74),
          long_term_value: clampScore(llm.data?.long_term_value, 82),
          info_gap: clampScore(llm.data?.info_gap, 78),
          risk_level: clampScore(llm.data?.risk_level, 62),
        };

        const roundtable: DebateTurn[] = [
          {
            role: "mainstream",
            name: "产业主流派 AI",
            stance: "主流共识 · 看趋势红利",
            speech: mainstreamSpeech,
            citation_idx: sources.length >= 1 ? 1 : undefined,
          },
          {
            role: "contrarian",
            name: "知乎十年亲历者 AI",
            stance: "反共识拆坑 · 戳破盲区",
            speech: contrarianSpeech,
            citation_idx: sources.length >= 2 ? 2 : 1,
          },
          {
            role: "global",
            name: "国际前沿观察员 AI",
            stance: "国际对照 · 揭示信息差",
            speech: globalSpeech,
            citation_idx: sources.length >= 3 ? 3 : undefined,
          },
        ];

        // 逐位推送专家圆桌发言事件（让前端呈现实时交锋直播感！）
        for (const turn of roundtable) {
          send("debate_turn", turn);
          await new Promise((r) => setTimeout(r, 180));
        }

        const srcMd = sources
          .slice(0, 4)
          .map((s, i) => `[${i + 1}] ${s.title}（${s.badge}）：${s.url}`)
          .join("\n");

        const shareMd = [
          `# 【知界 · AI 圆桌对撞】${topic}`,
          ``,
          `> **裁决金句**：${insightQuote}`,
          `> 共识分裂：主流 ${consensusPct}% vs 反共识 ${contrarianPct}%（${splitLabel}）`,
          `> 5维诊断：情绪泡沫 ${radarScores.hype_bubble} · 实操可行 ${radarScores.actionability} · 长期复利 ${radarScores.long_term_value} · 信息差 ${radarScores.info_gap} · 风险 ${radarScores.risk_level}`,
          ``,
          `### 🔵 产业主流派`,
          mainstreamSpeech,
          ``,
          `### 🟠 知乎十年亲历者（反共识避坑）`,
          contrarianSpeech,
          ``,
          `### 🟢 国际前沿观察员（信息差）`,
          globalSpeech,
          ``,
          `### ⚡ 今日 5 分钟可验证行动`,
          `- [ ] ${actionItem}`,
          ``,
          srcMd ? `---\n**核验信源**：\n${srcMd}` : "",
          `\n*由「知界 · 认知对撞机」（知乎黑客松 S3）多智能体实时检索圆桌生成*`,
        ]
          .filter(Boolean)
          .join("\n");

        const collision: CognitiveCollisionView = {
          id: `col_${crypto.randomBytes(5).toString("hex")}`,
          topic,
          source_type: body.source_type || "custom_query",
          consensus_pct: consensusPct,
          contrarian_pct: contrarianPct,
          split_label: splitLabel,
          mainstream_view: mainstreamSpeech,
          contrarian_view: contrarianSpeech,
          global_gap_view: globalSpeech,
          insight_quote: insightQuote,
          action_item: actionItem,
          action_done: false,
          blindspot_tag: blindspotTag,
          sources: sources.slice(0, 6),
          zhihu_share_md: shareMd,
          provider: llm.provider,
          is_live_ai: llm.isRealLlm,
          radar_scores: radarScores,
          roundtable,
          created_at: new Date().toISOString(),
        };

        await prisma.$transaction([
          prisma.collisionCard.create({
            data: {
              id: collision.id,
              userId: user.id,
              topic: collision.topic,
              sourceType: collision.source_type,
              consensusPct: collision.consensus_pct,
              contrarianPct: collision.contrarian_pct,
              splitLabel: collision.split_label,
              mainstreamView: collision.mainstream_view,
              contrarianView: collision.contrarian_view,
              globalGapView: collision.global_gap_view,
              insightQuote: collision.insight_quote,
              actionItem: collision.action_item,
              actionDone: false,
              blindspotTag: collision.blindspot_tag,
              sourcesJson: JSON.stringify(collision.sources),
              zhihuShareMd: collision.zhihu_share_md,
              provider: collision.provider,
              isLiveAi: collision.is_live_ai,
            },
          }),
          prisma.tokenUsageLog.create({
            data: {
              id: `tk_${crypto.randomBytes(5).toString("hex")}`,
              userId: user.id,
              actionType: "collision",
              provider: collision.provider,
              inputTokens: llm.inputTokens,
              outputTokens: llm.outputTokens,
              noiseFiltered: 14,
              minutesSaved: 20,
              note: `AI 圆桌对撞：「${topic.slice(0, 22)}」(${splitLabel})`,
            },
          }),
        ]);

        send("complete", { collision, radar_scores: radarScores, roundtable });
      } catch (err) {
        send("error", {
          error: err instanceof Error ? err.message : "实时圆桌对撞异常，请稍后重试",
        });
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    },
  });
}
