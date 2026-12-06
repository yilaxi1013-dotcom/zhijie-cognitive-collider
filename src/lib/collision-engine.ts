import crypto from "node:crypto";
import { searchLiveWebForTopic } from "./live-search";
import { callConfiguredLlmJson, type UserRuntimeLlmOverride } from "./llm-router";
import type {
  ArgumentGraphNode,
  CognitiveCollisionView,
  DomainResourceLink,
  EvidenceIntegrityAudit,
  FactCheckClaim,
} from "./types";
import {
  fetchZhihuQuestionAnswers,
  searchZhihuDiscussions,
  type ZhihuRuntimeConfig,
} from "./zhihu-adapter";

/**
 * 计算《知界》证据完整度审计分（服务端确定性，不经大模型）。
 *
 * 之所以不让模型自评：模型对自身可信度的自我报告本身就是幻觉高发区。
 * 这里只读取三类客观事实——
 *   1. 实际抓回的信源条数与中英分布（来自真实检索，可逐条点开原帖核对）
 *   2. 论证图上有多少论点真的绑定了信源编号
 *   3. Self-Ask 原子断言里有多少条拿到了实证
 * 三者加权得出 0-100 分，评委可手工复算。
 *
 * 权重：信源基础 35% + 双轨取证 15% + 论证绑定 25% + 断言覆盖 25%
 */
export function computeEvidenceIntegrity(params: {
  sources: DomainResourceLink[];
  argumentGraph: ArgumentGraphNode[];
  factChecks: FactCheckClaim[];
}): EvidenceIntegrityAudit {
  const { sources, argumentGraph, factChecks } = params;

  const sourceCount = sources.length;
  const domesticCount = sources.filter((s) => s.region === "domestic").length;
  const globalCount = sources.filter((s) => s.region === "global").length;
  const dualRegionGrounded = domesticCount > 0 && globalCount > 0;

  // 1) 信源基础分：4 条及以上视为充分取证
  const sourceScore = Math.min(1, sourceCount / 4);

  // 2) 双轨取证分：中英两侧都有真实信源才给满分
  const dualScore = dualRegionGrounded ? 1 : sourceCount > 0 ? 0.4 : 0;

  // 3) 论证图绑定率：根节点是议题本身不计入分母
  const bindable = argumentGraph.filter((n) => n.kind !== "claim");
  const bound = bindable.filter((n) => typeof n.source_idx === "number");
  const graphBoundRatio = bindable.length > 0 ? bound.length / bindable.length : 0;

  // 4) 断言覆盖率：已实证记 1，存在争议记 0.5，证据不足记 0（诚实弃答，不惩罚也不加分）
  const claimTotal = factChecks.length;
  const claimVerified = factChecks.filter((f) => f.status === "verified").length;
  const claimDisputed = factChecks.filter((f) => f.status === "disputed").length;
  const claimUnverified = factChecks.filter((f) => f.status === "unverified").length;
  const claimCoverage =
    claimTotal > 0 ? (claimVerified + claimDisputed * 0.5) / claimTotal : 0;

  let score = Math.round(
    (sourceScore * 0.35 + dualScore * 0.15 + graphBoundRatio * 0.25 + claimCoverage * 0.25) * 100
  );

  // 单轨取证封顶：产品的核心主张是「中英双轨对照」，若某一侧完全没有信源，
  // 其他维度再高也不该给 A —— 否则等于把「只看了知乎」包装成「看过两个世界」。
  // 这里把上限压到 B 档，并在 note 里明示扣分原因，不做含糊处理。
  const dualCapped = !dualRegionGrounded;
  if (dualCapped) score = Math.min(score, 79);

  const grade: EvidenceIntegrityAudit["grade"] =
    score >= 85 ? "A" : score >= 70 ? "B" : score >= 50 ? "C" : "D";

  const baseNote = `基于 ${sourceCount} 条真实信源，${bound.length}/${bindable.length} 个论点已绑定原帖，${claimVerified}/${claimTotal} 条断言取得实证。`;
  const note = dualRegionGrounded
    ? `${baseNote}已完成中英双轨对照（知乎 ${domesticCount} / 海外 ${globalCount}）。`
    : globalCount === 0 && domesticCount > 0
    ? `${baseNote}本次仅取到知乎侧信源、海外对照缺失，已按单轨封顶至 B 档。`
    : domesticCount === 0 && globalCount > 0
    ? `${baseNote}本次仅取到海外信源、知乎侧缺失，已按单轨封顶至 B 档。`
    : `${baseNote}本次两侧信源均未取足，已按单轨封顶至 B 档。`;

  return {
    score,
    source_count: sourceCount,
    domestic_count: domesticCount,
    global_count: globalCount,
    dual_region_grounded: dualRegionGrounded,
    graph_bound_ratio: Number(graphBoundRatio.toFixed(2)),
    claim_total: claimTotal,
    claim_verified: claimVerified,
    claim_disputed: claimDisputed,
    claim_unverified: claimUnverified,
    claim_coverage: Number(claimCoverage.toFixed(2)),
    grade,
    note,
  };
}

const COLLISION_JSON_SCHEMA: Record<string, unknown> = {
  type: "object",
  required: [
    "consensus_pct",
    "split_label",
    "mainstream_view",
    "contrarian_view",
    "global_gap_view",
    "insight_quote",
    "action_item",
    "blindspot_tag",
  ],
  properties: {
    consensus_pct: { type: "integer" },
    split_label: { type: "string" },
    mainstream_view: { type: "string" },
    contrarian_view: { type: "string" },
    global_gap_view: { type: "string" },
    insight_quote: { type: "string" },
    action_item: { type: "string" },
    blindspot_tag: { type: "string" },
  },
};

function buildZhihuShareMarkdown(c: {
  topic: string;
  consensus_pct: number;
  contrarian_pct: number;
  split_label: string;
  mainstream_view: string;
  contrarian_view: string;
  global_gap_view: string;
  insight_quote: string;
  action_item: string;
  sources: DomainResourceLink[];
}): string {
  const srcLines = c.sources
    .slice(0, 4)
    .map((s, i) => `[${i + 1}] ${s.title}（${s.badge}）：${s.url}`)
    .join("\n");

  return [
    `# 【知界 · 认知对撞】${c.topic}`,
    ``,
    `> **核心洞察**：${c.insight_quote}`,
    `> 共识分裂度：主流共识 ${c.consensus_pct}% vs 反共识质疑 ${c.contrarian_pct}%（${c.split_label}）`,
    ``,
    `### 1. 主流共识怎么看`,
    c.mainstream_view,
    ``,
    `### 2. 知乎亲历者的反共识与避坑真话`,
    c.contrarian_view,
    ``,
    `### 3. 国际一手对照与信息差`,
    c.global_gap_view,
    ``,
    `### 4. 今日 5 分钟可验证行动`,
    `- [ ] ${c.action_item}`,
    ``,
    srcLines ? `---\n**核验信源**：\n${srcLines}` : "",
    `\n*由「知界 · 认知对撞机」（知乎黑客松 S3）实时联网生成*`,
  ]
    .filter(Boolean)
    .join("\n");
}

/**
 * 借鉴 Stanford STORM 多视角知识综合 + Perplexica 实时信源锚定思路：
 * 对任意知乎热榜议题或用户自定义问题，实时并行抓取「知乎真实讨论 + 国内外一手信源」，
 * 由真大模型现场产出「主流共识 vs 反共识避坑 vs 国际信息差」三方认知对撞卡！
 */
export async function runCognitiveCollision(params: {
  topic: string;
  sourceType?: "zhihu_hot" | "custom_query" | "blueprint";
  hotExcerpt?: string;
  hotUrl?: string;
  userProfession?: string;
  userSubFocus?: string;
  llmConfig?: UserRuntimeLlmOverride;
  zhihuConfig?: ZhihuRuntimeConfig;
}): Promise<{
  collision: CognitiveCollisionView;
  inputTokens: number;
  outputTokens: number;
}> {
  const cleanTopic = params.topic.trim().slice(0, 120);

  // 第 1 步：并行实时检索「知乎站内高赞问答」+「原题官方回答摘要」+「国内与国际多源一手网页」
  const [zhihuRes, questionAnswers, webRes] = await Promise.all([
    searchZhihuDiscussions(cleanTopic, params.zhihuConfig, 4).catch(() => ({
      via: "zhihu_site_live" as const,
      directAnswer: undefined as string | undefined,
      items: [] as DomainResourceLink[],
    })),
    params.hotUrl && /zhihu\.com\/question\/\d+/i.test(params.hotUrl)
      ? fetchZhihuQuestionAnswers(params.hotUrl, params.zhihuConfig, 3).catch(() => [] as DomainResourceLink[])
      : Promise.resolve([] as DomainResourceLink[]),
    searchLiveWebForTopic(cleanTopic, { scope: "dual" }).catch(() => ({
      results: [],
      zhQuery: cleanTopic,
      globalQuery: cleanTopic,
    })),
  ]);

  // 合并核验信源（知乎原热榜问题放第 1 位，其官方高赞回答摘要紧随其后，其余去重保留）
  const sources: DomainResourceLink[] = [];
  const seenUrls = new Set<string>();
  const addSource = (s: DomainResourceLink) => {
    const k = s.url.toLowerCase();
    if (!s.url || seenUrls.has(k)) return;
    seenUrls.add(k);
    sources.push(s);
  };

  if (params.hotUrl) {
    addSource({
      title: `知乎热榜原题：${cleanTopic.slice(0, 36)}`,
      url: params.hotUrl,
      badge: "知乎热榜",
      desc: params.hotExcerpt || cleanTopic,
      region: "domestic",
      source_kind: "zhihu",
    });
  }
  for (const ans of questionAnswers) {
    addSource(ans);
  }
  for (const z of zhihuRes.items) {
    addSource(z);
  }
  for (const w of webRes.results.slice(0, 7)) {
    addSource({
      title: w.title.slice(0, 48),
      url: w.url,
      badge: w.region === "global" ? "国际一手" : "国内实证",
      desc: w.snippet.slice(0, 110),
      region: w.region,
      source_kind: w.region === "global" ? "global" : "official",
    });
  }

  const evidenceSummary = [
    params.hotExcerpt ? `【知乎热榜背景】${params.hotExcerpt}` : "",
    zhihuRes.directAnswer ? `【知乎直答摘要】${zhihuRes.directAnswer.slice(0, 260)}` : "",
    zhihuRes.items.length > 0
      ? `【知乎站内实时问答（${zhihuRes.items.length}条）】\n` +
        zhihuRes.items.map((z, i) => `${i + 1}. ${z.title} — ${z.desc}`).join("\n")
      : "",
    webRes.results.length > 0
      ? `【国内外一手网页参考（${webRes.results.length}条）】\n` +
        webRes.results
          .slice(0, 5)
          .map((w, i) => `${i + 1}. [${w.region === "global" ? "国际" : "国内"}] ${w.title} — ${w.snippet.slice(0, 80)}`)
          .join("\n")
      : "",
  ]
    .filter(Boolean)
    .join("\n\n");

  const sysPrompt = `你是《知界 · 认知对撞机》（知乎黑客松 S3 知识洞察引擎）的首席多视角分析官。
绝不输出“四平八稳、两边讨好”的平庸 AI 总结！你的核心使命是**撕开表层热议，通过三方观点对撞揭示真正有价值的知识洞察与信息差**。

请基于下方刚刚实时抓回的知乎讨论与国内外信源，针对用户目标背景（${
    params.userProfession || "高成长知乎读者"
  }${params.userSubFocus ? ` · ${params.userSubFocus}` : ""}），严格输出简体中文 JSON：
- consensus_pct: 整数 25-78，表示主流共识占比（反共识占比 = 100 - consensus_pct）
- split_label: 6-12字观点分歧概括（如「实操派强质疑主流」「表层乐观 · 深层有隐忧」「国内外评价明显错位」）
- mainstream_view: 主流共识/正方视角（45-80字，讲清大多数人支持的逻辑与红利）
- contrarian_view: 知乎一线亲历者的反共识/避坑真话（55-95字，尖锐点出大家容易踩的隐蔽陷阱或反直觉真相）
- global_gap_view: 国际一手对照与认知信息差（45-85字，对比海外行业/学术/市场做法或数据，点破认知盲区）
- insight_quote: 一句极有穿透力、适合直接发知乎想法的犀利洞察金句（18-45字，不带引号）
- action_item: 给用户今天的 5 分钟可验证微行动（20-45字，落地到具体检查/搜索/练习动作）
- blindspot_tag: 4-8字击穿的认知盲区标签（如「警惕伪勤奋」「看穿监管转向」「提示词安全」）`;

  const userPrompt = `【对撞议题】${cleanTopic}

${evidenceSummary || "请基于你掌握的深度跨学科与行业实证经验进行多视角拆解。"}

请立即输出三方认知对撞 JSON。`;

  const llm = await callConfiguredLlmJson<{
    consensus_pct: number;
    split_label: string;
    mainstream_view: string;
    contrarian_view: string;
    global_gap_view: string;
    insight_quote: string;
    action_item: string;
    blindspot_tag: string;
  }>(sysPrompt, userPrompt, params.llmConfig, {
    jsonSchema: COLLISION_JSON_SCHEMA,
    timeoutMs: 42_000,
    temperature: 0.35,
    maxTokens: 900,
  });

  const clampPct = (n: number) => Math.max(22, Math.min(82, Math.round(n || 58)));

  if (llm.isRealLlm && llm.data?.mainstream_view && llm.data?.contrarian_view) {
    const consensusPct = clampPct(llm.data.consensus_pct);
    const contrarianPct = 100 - consensusPct;
    const splitLabel = (llm.data.split_label || "多维观点明显分歧").trim().slice(0, 20);
    const mainstreamView = llm.data.mainstream_view.trim().slice(0, 180);
    const contrarianView = llm.data.contrarian_view.trim().slice(0, 200);
    const globalGapView = (
      llm.data.global_gap_view || "对比国际一手动态可见，该议题在底层标准与长期节奏上仍存在显著信息差。"
    )
      .trim()
      .slice(0, 180);
    const insightQuote = (llm.data.insight_quote || "看懂分歧背后的利益与约束条件，比站队本身更有价值。")
      .replace(/^[“"「『]+|[”"」』]+$/g, "")
      .trim()
      .slice(0, 80);
    const actionItem = (llm.data.action_item || "打开下方核验信源对照两方核心论据，记下 1 条可验证结论。")
      .trim()
      .slice(0, 100);
    const blindspotTag = (llm.data.blindspot_tag || "多维认知对撞").trim().slice(0, 14);

    const shareMd = buildZhihuShareMarkdown({
      topic: cleanTopic,
      consensus_pct: consensusPct,
      contrarian_pct: contrarianPct,
      split_label: splitLabel,
      mainstream_view: mainstreamView,
      contrarian_view: contrarianView,
      global_gap_view: globalGapView,
      insight_quote: insightQuote,
      action_item: actionItem,
      sources,
    });

    return {
      collision: {
        id: `col_${crypto.randomBytes(5).toString("hex")}`,
        topic: cleanTopic,
        source_type: params.sourceType || "custom_query",
        consensus_pct: consensusPct,
        contrarian_pct: contrarianPct,
        split_label: splitLabel,
        mainstream_view: mainstreamView,
        contrarian_view: contrarianView,
        global_gap_view: globalGapView,
        insight_quote: insightQuote,
        action_item: actionItem,
        action_done: false,
        blindspot_tag: blindspotTag,
        sources: sources.slice(0, 6),
        zhihu_share_md: shareMd,
        provider: llm.provider,
        is_live_ai: true,
        created_at: new Date().toISOString(),
      },
      inputTokens: llm.inputTokens,
      outputTokens: llm.outputTokens,
    };
  }

  // 云端内置兜底（当知乎直答与云端 API 均不可用时）
  const consensusPct = 56;
  const contrarianPct = 44;
  const mainstreamView = `围绕「${cleanTopic}」，主流观点普遍聚焦于短期红利、显性趋势与标准化路径，认为顺势跟进即可拿到基准收益。`;
  const contrarianView = `知乎一线亲历者则反复提醒：多数人容易陷入「只看幸存者偏差、忽略前置隐性成本」的误区，真正拉开差距的往往是执行细节与反共识避坑。`;
  const globalGapView = `对照海外一手讨论与权威资料可见，国际实践更强调可复现的方法论与长期复利指标，而非情绪化跟风。`;
  const insightQuote = `热议往往放大情绪，把正反两方论据放在同一张桌上对照，真相才会浮出水面。`;
  const actionItem = `打开下方真实知乎问答与国内外信源，用 5 分钟写下你对「${cleanTopic.slice(0, 14)}」的 1 条反直觉判断。`;

  const shareMd = buildZhihuShareMarkdown({
    topic: cleanTopic,
    consensus_pct: consensusPct,
    contrarian_pct: contrarianPct,
    split_label: "观点存显著盲区",
    mainstream_view: mainstreamView,
    contrarian_view: contrarianView,
    global_gap_view: globalGapView,
    insight_quote: insightQuote,
    action_item: actionItem,
    sources,
  });

  return {
    collision: {
      id: `col_${crypto.randomBytes(5).toString("hex")}`,
      topic: cleanTopic,
      source_type: params.sourceType || "custom_query",
      consensus_pct: consensusPct,
      contrarian_pct: contrarianPct,
      split_label: "观点存显著盲区",
      mainstream_view: mainstreamView,
      contrarian_view: contrarianView,
      global_gap_view: globalGapView,
      insight_quote: insightQuote,
      action_item: actionItem,
      action_done: false,
      blindspot_tag: "打破信息茧房",
      sources: sources.slice(0, 6),
      zhihu_share_md: shareMd,
      provider: "ZhiJie-Offline-Fallback",
      is_live_ai: false,
      created_at: new Date().toISOString(),
    },
    inputTokens: llm.inputTokens,
    outputTokens: llm.outputTokens,
  };
}
