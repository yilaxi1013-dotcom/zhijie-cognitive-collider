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

  // 1. 初始化会话 + 校验实时知乎热榜直连与目标降噪滤镜
  const s0 = await api("/api/state");
  assert.equal(s0.status, 200);
  assert.equal(s0.json.ok, true);
  assert.ok(s0.json.zhihu_hot.connected, "必须实时连通知乎热榜接口");
  assert.ok(s0.json.zhihu_hot.total_fetched >= 5, "应抓回至少 5 条真实知乎热榜");
  assert.ok(s0.json.zhihu_hot.signal_items.length >= 3, "应筛出高价值信号热榜");
  console.log(
    `[PASS] 1. 初始化知界会话 & 知乎实时热榜连通通过: uid=${s0.json.user.id}, AI=${s0.json.ai_config.effective_provider}, 热榜=${s0.json.zhihu_hot.total_fetched}条 (滤除${s0.json.zhihu_hot.noise_filtered_count}条)`
  );

  // 2. 对今日真实知乎热榜第 1 名发起「三方认知对撞」
  const topHot = s0.json.zhihu_hot.signal_items[0];
  assert.ok(topHot && topHot.url.startsWith("https://www.zhihu.com/question/"));
  const colRes = await api("/api/zhihu/collide", {
    topic: topHot.title,
    source_type: "zhihu_hot",
    hot_excerpt: topHot.excerpt,
    hot_url: topHot.url,
  });
  assert.equal(colRes.status, 200);
  assert.equal(colRes.json.ok, true);
  const col = colRes.json.collision;
  assert.equal(col.is_live_ai, true, "三方认知对撞必须由真大模型实时生成");
  assert.equal(col.consensus_pct + col.contrarian_pct, 100);
  assert.ok(col.mainstream_view.length >= 15);
  assert.ok(col.contrarian_view.length >= 15);
  assert.ok(col.global_gap_view.length >= 15);
  assert.ok(col.zhihu_share_md.includes("【知界 · 认知对撞】"));
  assert.ok(col.sources.some((s: { url: string }) => s.url.includes("zhihu.com")));
  console.log(
    `[PASS] 2. 知乎热榜「三方认知对撞」真 AI 实时生成通过: 「${topHot.title.slice(0, 20)}…」 共识${col.consensus_pct}%/反共识${col.contrarian_pct}% (${col.provider}, 信源=${col.sources.length}条)`
  );

  // 3. 勾选对撞卡微行动持久化
  const patchCol = await api("/api/zhihu/collide", { id: col.id, action_done: true }, "PATCH");
  assert.equal(patchCol.status, 200);
  assert.equal(patchCol.json.action_done, true);
  console.log(`[PASS] 3. 对撞卡 5 分钟微行动勾选持久化通过`);

  // 4. 实时深度探索定制（非预设全新主题：法语 DELF B2 + 知乎口碑对照 + 真题/软件）
  const bpRes = await api("/api/blueprint/analyze", {
    raw_input:
      "我准备冲刺法语 DELF B2 考试，每天投入 1-2 小时，请结合知乎亲历者避坑经验与国际官网给我实用建议、历年真题和最热门学习软件排行",
  });
  assert.equal(bpRes.status, 200);
  assert.equal(bpRes.json.blueprint.is_live_ai, true);
  assert.ok((bpRes.json.blueprint.live_sources_count ?? 0) >= 2);
  assert.ok(bpRes.json.blueprint.viewpoint_collision?.contrarian);
  assert.ok(bpRes.json.blueprint.popular_apps.length >= 3);
  console.log(
    `[PASS] 4. 深度探索定制(法语 DELF B2)真 AI + 知乎口碑实时分析通过: provider=${bpRes.json.blueprint.ai_provider}, 联网=${bpRes.json.blueprint.live_sources_count}源`
  );

  // 5. 确认方案落盘 + 自动生成首张主题对撞卡 + 实时双轨巡检
  const cfRes = await api("/api/blueprint/confirm", {
    raw_input: "我准备冲刺法语 DELF B2 考试，需要知乎避坑与国际一手双轨资料",
    blueprint: bpRes.json.blueprint,
  });
  assert.equal(cfRes.status, 200);
  const s1 = await api("/api/state");
  assert.ok(s1.json.collisions.length >= 2, "应持久化热榜对撞卡与定制主题对撞卡");
  assert.equal(s1.json.dossier_meta?.is_live_ai, true);
  console.log(
    `[PASS] 5. 定制方案持久化、主题对撞卡沉淀与双轨巡检通过 (对撞卡=${s1.json.collisions.length}张, 简报=${s1.json.briefings.length}条)`
  );

  // 6. 习惯感知名人名言真 AI 实时轮换
  const q1 = await api(
    `/api/quotes?offset=1&avoid=${encodeURIComponent(s1.json.daily_quote?.author || "")}`
  );
  assert.equal(q1.status, 200);
  assert.equal(q1.json.quote.is_live_ai, true);
  assert.notEqual(q1.json.quote.quote, s1.json.daily_quote?.quote);
  console.log(
    `[PASS] 6. 真 AI 习惯感知名人名言实时轮换通过: 「${s1.json.daily_quote?.author}」→「${q1.json.quote.author}」`
  );

  // 7. AI 参谋室自由提问 + 一键导出知乎想法体档案 (.md)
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
  console.log(`[PASS] 7. AI 参谋室对话与「知乎想法体」Markdown 档案导出 (${expText.length} chars) 通过`);

  // 8. SSRF 防护 + 健康检查 + 账号清理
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
  console.log(`[PASS] 8. SSRF 安全拦截、健康检查与账号数据彻底清理闭环通过`);

  console.log("=== ALL 8 ZHIJIE (知界 · 知乎黑客松 S3) E2E VERIFICATION SUITES PASSED! ===");
}

run().catch((err) => {
  console.error("[FAIL]", err);
  process.exit(1);
});
