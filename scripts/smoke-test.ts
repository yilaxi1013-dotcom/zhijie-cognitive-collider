import assert from "node:assert/strict";

const BASE = process.env.SMOKE_BASE_URL || "http://127.0.0.1:3006";

async function run() {
  console.log("=== 《知界 · ZHIJIE》（知乎黑客松 S3 · 最佳知识洞察奖）全链路自动化验证开始 ===");
  let cookieHeader = "";

  const api = async (path: string, body?: unknown, methodOverride?: string) => {
    const res = await fetch(`${BASE}${path}`, {
      method: methodOverride || (body === undefined ? "GET" : "POST"),
      headers: {
        "Content-Type": "application/json",
        ...(cookieHeader ? { Cookie: cookieHeader } : {}),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const setCookie = res.headers.get("set-cookie");
    if (setCookie) {
      const m = setCookie.match(/zhijie_uid=[^;]+/);
      if (m) cookieHeader = m[0];
    }
    const json = await res.json();
    return { status: res.status, json };
  };

  // 1. 初始化会话 + 校验零冷启动示范卡、知乎热榜、蓝海好问与官方免费配额监控
  const s0 = await api("/api/state");
  assert.equal(s0.status, 200);
  assert.equal(s0.json.ok, true);
  assert.ok(s0.json.zhihu_hot.connected, "必须实时连通知乎热榜接口");
  assert.ok(s0.json.zhihu_hot.total_fetched >= 5, "应抓回至少 5 条真实知乎热榜");
  assert.ok(s0.json.zhihu_hot.signal_items.length >= 3, "应筛出高价值信号热榜");
  assert.ok(s0.json.collisions.length >= 1, "首次访问应预置 1 张示范对撞卡实现零冷启动");
  assert.equal(s0.json.zhihu_config.has_token, true, "应已自动挂载 hackathon-s3 官方凭证");
  assert.ok(
    Array.isArray(s0.json.zhihu_config.quotas) && s0.json.zhihu_config.quotas.length >= 4,
    "应通过官方 /api/v1/quota 免费拉取配额清单"
  );
  const discRes = await api("/api/zhihu/discover");
  assert.equal(discRes.status, 200);
  assert.equal(discRes.json.ok, true);
  assert.ok(discRes.json.items.length >= 3, "蓝海好问题发现应返回至少 3 个高潜问题");
  console.log(
    `[PASS] 1. 零冷启动、热榜(${s0.json.zhihu_hot.total_fetched}条)、蓝海好问(${discRes.json.items.length}条, ${discRes.json.via})与官方配额(${s0.json.zhihu_config.quotas.length}项)校验通过`
  );

  // 2. 真 AI 语义筛榜（/api/zhihu/hot-ai-rank）
  const rankRes = await api("/api/zhihu/hot-ai-rank", {});
  assert.equal(rankRes.status, 200);
  assert.equal(rankRes.json.ok, true);
  assert.equal(rankRes.json.is_live_ai, true, "AI 语义筛榜必须由真大模型生成");
  assert.ok(rankRes.json.zhihu_hot.signal_items[0].relevance_reason.length >= 6);
  console.log(
    `[PASS] 2. 真 AI 语义筛榜通过 (${rankRes.json.provider}): 首条锐评「${rankRes.json.zhihu_hot.signal_items[0].relevance_reason.slice(0, 32)}」`
  );

  // 3. 对今日真实知乎热榜第 1 名发起「实时 SSE 多智能体检索 × 三方专家圆桌直播」（/api/zhihu/debate-stream）
  const topHot = rankRes.json.zhihu_hot.signal_items[0];
  assert.ok(topHot && topHot.url.startsWith("https://www.zhihu.com/question/"));
  const sseRes = await fetch(`${BASE}/api/zhihu/debate-stream`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(cookieHeader ? { Cookie: cookieHeader } : {}),
    },
    body: JSON.stringify({
      topic: topHot.title,
      source_type: "zhihu_hot",
      hot_excerpt: topHot.excerpt,
      hot_url: topHot.url,
    }),
  });
  assert.equal(sseRes.status, 200);
  const sseText = await sseRes.text();
  const events: Array<{ ev: string; data: Record<string, unknown> }> = [];
  for (const block of sseText.split("\n\n")) {
    const evM = block.match(/^event:\s*(.+)$/m);
    const dataM = block.match(/^data:\s*(.+)$/m);
    if (evM && dataM) {
      events.push({ ev: evM[1].trim(), data: JSON.parse(dataM[1]) as Record<string, unknown> });
    }
  }
  const stepEvents = events.filter((e) => e.ev === "agent_step");
  const turnEvents = events.filter((e) => e.ev === "debate_turn");
  const completeEvent = events.find((e) => e.ev === "complete");
  assert.ok(stepEvents.length >= 3, "SSE 流应包含规划/检索/圆桌多阶段 agent_step");
  assert.equal(turnEvents.length, 3, "SSE 流应依次推送 3 位 AI 专家发言");
  assert.ok(completeEvent, "SSE 流必须返回 complete 事件");
  const col = completeEvent.data.collision as {
    id: string;
    is_live_ai: boolean;
    consensus_pct: number;
    contrarian_pct: number;
    mainstream_view: string;
    contrarian_view: string;
    global_gap_view: string;
    zhihu_share_md: string;
    provider: string;
    sources: Array<{ url: string }>;
    radar_scores?: { hype_bubble: number; info_gap: number };
    argument_graph?: Array<{ kind: string; label: string }>;
    fact_checks?: Array<{ claim: string; status: string }>;
    cross_lingual?: { zh_concept_term: string; en_concept_term: string };
  };
  assert.equal(col.is_live_ai, true, "圆桌对撞必须由真大模型实时生成");
  assert.equal(col.consensus_pct + col.contrarian_pct, 100);
  assert.ok(col.radar_scores && col.radar_scores.hype_bubble > 0, "应生成 5 维认知雷达评分");
  assert.ok(Array.isArray(col.argument_graph) && col.argument_graph.length >= 4, "应生成 4 节点交互式论证攻防图");
  assert.ok(Array.isArray(col.fact_checks) && col.fact_checks.length >= 3, "应生成 3 条 Self-Ask 断言事实核查");
  assert.ok(col.cross_lingual && col.cross_lingual.en_concept_term.length >= 2, "应生成中英两个世界概念对齐");
  assert.ok(col.zhihu_share_md.includes("【知界 · AI 圆桌对撞】"));
  assert.ok(col.sources.some((s) => s.url.includes("zhihu.com")));
  console.log(
    `[PASS] 3. SSE 多智能体圆桌 + 论证攻防图(${col.argument_graph.length}节点) + Self-Ask核查(${col.fact_checks.length}条) + 中英双世界(${col.cross_lingual.zh_concept_term}⇄${col.cross_lingual.en_concept_term}) 通过`
  );

  // 4. 用户亲自下场「质问/追问圆桌反方专家」+ 追问记录真持久化 + 勾选微行动
  const chRes = await api("/api/zhihu/debate-challenge", {
    collision_id: col.id,
    topic: topHot.title,
    target_role: "contrarian",
    challenge: "请举一个普通人最容易踩坑的可验证判断红线",
    history: turnEvents.map((t) => t.data),
  });
  assert.equal(chRes.status, 200);
  assert.equal(chRes.json.ok, true);
  assert.equal(chRes.json.is_live_ai, true);
  assert.equal(chRes.json.persisted, true, "圆桌追问记录必须持久化落盘至 CollisionCard");
  assert.ok(chRes.json.turn.speech.length >= 20);
  const patchCol = await api("/api/zhihu/collide", { id: col.id, action_done: true }, "PATCH");
  assert.equal(patchCol.status, 200);
  assert.equal(patchCol.json.action_done, true);
  const sAfterChallenge = await api("/api/state");
  const savedCol = sAfterChallenge.json.collisions.find((x: { id: string }) => x.id === col.id);
  assert.ok(savedCol && Array.isArray(savedCol.roundtable) && savedCol.roundtable.length >= 5, "重新读取 /api/state 应保留全部 3 专家 + 追问对话");
  assert.ok(savedCol.radar_scores && savedCol.radar_scores.long_term_value > 0, "重新读取 /api/state 应保留 5 维雷达分数");
  console.log(
    `[PASS] 4. 用户下场「质问反方专家」真 AI 追答 (${chRes.json.provider}) + 追问永久持久化(共${savedCol.roundtable.length}轮)通过`
  );

  // 5. 实时深度探索定制（非预设全新主题：法语 DELF B2 + 知乎口碑对照 + 真题/软件）
  const bpRes = await api("/api/blueprint/analyze", {
    raw_input:
      "我准备冲刺法语 DELF B2 考试，每天投入 1-2 小时，请结合知乎亲历者避坑经验与国际官网给我实用建议、历年真题和最热门学习软件排行",
  });
  assert.equal(bpRes.status, 200);
  assert.equal(bpRes.json.blueprint.is_live_ai, true);
  assert.ok((bpRes.json.blueprint.live_sources_count ?? 0) >= 2);
  assert.ok(bpRes.json.blueprint.viewpoint_collision?.contrarian);
  assert.ok(bpRes.json.blueprint.popular_apps.length >= 3);
  assert.ok(
    Array.isArray(bpRes.json.blueprint.recommended_creators) &&
      bpRes.json.blueprint.recommended_creators.length >= 2,
    "探索定制必须返回国内外平台与高口碑博主推荐"
  );
  console.log(
    `[PASS] 5. 深度探索定制(法语 DELF B2)真 AI + 知乎口碑 + 国内外博主(${bpRes.json.blueprint.recommended_creators.length}位)实时分析通过`
  );

  // 6. 确认方案落盘 + 自动生成首张主题对撞卡 + 实时双轨巡检
  const cfRes = await api("/api/blueprint/confirm", {
    raw_input: "我准备冲刺法语 DELF B2 考试，需要知乎避坑与国际一手双轨资料",
    blueprint: bpRes.json.blueprint,
  });
  assert.equal(cfRes.status, 200);
  const s1 = await api("/api/state");
  assert.ok(s1.json.collisions.length >= 2, "应持久化热榜对撞卡与定制主题对撞卡");
  assert.equal(s1.json.dossier_meta?.is_live_ai, true);
  console.log(
    `[PASS] 6. 定制方案持久化、主题对撞卡沉淀与双轨巡检通过 (对撞卡=${s1.json.collisions.length}张, 简报=${s1.json.briefings.length}条)`
  );

  // 7. 习惯感知名人名言真 AI 实时轮换
  const q1 = await api(
    `/api/quotes?offset=1&avoid=${encodeURIComponent(s1.json.daily_quote?.author || "")}`
  );
  assert.equal(q1.status, 200);
  assert.equal(q1.json.quote.is_live_ai, true);
  assert.notEqual(q1.json.quote.quote, s1.json.daily_quote?.quote);
  console.log(
    `[PASS] 7. 真 AI 习惯感知名人名言实时轮换通过: 「${s1.json.daily_quote?.author}」→「${q1.json.quote.author}」`
  );

  // 8. AI 参谋室自由提问 + 一键导出知乎想法体档案 (.md)
  const chatRes = await api("/api/ai/chat", {
    message: "学法语 B2 听力和口语怎么避开哑巴法语陷阱？",
  });
  assert.equal(chatRes.status, 200);
  assert.ok(chatRes.json.assistant_message.content.length > 40);

  const expRaw = await fetch(`${BASE}/api/export`, {
    headers: cookieHeader ? { Cookie: cookieHeader } : {},
  });
  assert.equal(expRaw.status, 200);
  const expText = await expRaw.text();
  assert.ok(expText.includes("《知界 · ZHIJIE》个人认知护照与知识洞察档案"));
  assert.ok(expText.includes("三方认知对撞卡"));
  console.log(`[PASS] 8. AI 参谋室对话与「知乎想法体」Markdown 档案导出 (${expText.length} chars) 通过`);

  // 9. SSRF 防护 + 健康检查 + 账号清理
  const ssrf = await api("/api/radars", {
    action: "create",
    title: "SSRF测试",
    target_url: "http://169.254.169.254/latest/meta-data/",
  });
  assert.equal(ssrf.status, 400);
  const health = await api("/api/health");
  assert.equal(health.status, 200);
  assert.equal(health.json.status, "healthy");
  const delAcc = await api("/api/account", undefined, "DELETE");
  assert.equal(delAcc.status, 200);
  console.log(`[PASS] 9. SSRF 安全拦截、健康检查与账号数据彻底清理闭环通过`);

  console.log("=== ALL 9 ZHIJIE V2 (知界 · 知乎黑客松 S3 创新 AI 版) E2E VERIFICATION SUITES PASSED! ===");
}

run().catch((err) => {
  console.error("[FAIL]", err);
  process.exit(1);
});
