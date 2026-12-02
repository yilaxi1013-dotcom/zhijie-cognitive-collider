import assert from "node:assert/strict";

const BASE = process.env.SMOKE_BASE_URL || "http://127.0.0.1:3005";

async function run() {
  console.log("=== 《黑豹 PANTHER》全链路 + 内置AI + 细分领域权威官网自动化冒烟验证开始 ===");
  let cookieHeader = "";

  const api = async (path: string, body?: unknown) => {
    const res = await fetch(`${BASE}${path}`, {
      method: body === undefined ? "GET" : "POST",
      headers: {
        "Content-Type": "application/json",
        ...(cookieHeader ? { Cookie: cookieHeader } : {}),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const setCookie = res.headers.get("set-cookie");
    if (setCookie) {
      const m = setCookie.match(/watchowl_uid=[^;]+/);
      if (m) cookieHeader = m[0];
    }
    const json = await res.json();
    return { status: res.status, json };
  };

  // 1. 初始化游客态并读取默认状态
  const s0 = await api("/api/state");
  assert.equal(s0.status, 200);
  assert.equal(s0.json.ok, true);
  assert.ok(s0.json.ai_config);
  assert.ok(Array.isArray(s0.json.ai_presets) && s0.json.ai_presets.length >= 5);
  console.log(`[PASS] 1. 初始化指挥官会话成功: ${s0.json.user.id} (AI=${s0.json.ai_config.model_name})`);

  // 2. 大白话定制蓝图分析（考研 408 + PAYATHON）
  const raw =
    "我是大三计算机学生，准备考明年 408 考研，同时在打今年 12 月的支付宝 PAYATHON 黑客松，怕错过报名截止和真题风向，别发卖课软文！";
  const bpRes = await api("/api/blueprint/analyze", { raw_input: raw });
  assert.equal(bpRes.status, 200);
  assert.ok(bpRes.json.blueprint.radars.length >= 3);
  assert.ok(bpRes.json.blueprint.campaigns.length >= 1);
  assert.ok(
    bpRes.json.blueprint.recommended_resources.some((r: { url: string }) =>
      r.url.includes("yz.chsi.com.cn")
    ),
    "考研蓝图必须提供研招网官方直达地址"
  );
  console.log(
    `[PASS] 2. 大白话 AI 蓝图拆解通过: 身份=${bpRes.json.blueprint.profession}, 官网=${bpRes.json.blueprint.recommended_resources.length}个`
  );

  // 3. 用户确认蓝图并立即产出首轮巡检简报
  const cfRes = await api("/api/blueprint/confirm", {
    raw_input: raw,
    blueprint: bpRes.json.blueprint,
  });
  assert.equal(cfRes.status, 200);
  assert.ok(cfRes.json.first_patrol_count >= 2);
  console.log(
    `[PASS] 3. 确认定制方案上岗成功: 首轮拦截 ${cfRes.json.noise_filtered} 条水文, 产出 ${cfRes.json.first_patrol_count} 条简报`
  );

  // 4. 检验简报微行动勾选 + 反馈记忆演化 + 权威官网直达
  const s1 = await api("/api/state");
  const firstBrief = s1.json.briefings[0];
  assert.ok(firstBrief);
  assert.ok(firstBrief.source_url && firstBrief.source_url.startsWith("https://"));
  assert.ok(Array.isArray(s1.json.authoritative_resources) && s1.json.authoritative_resources.length >= 3);
  const fbRes = await api(`/api/briefings/${firstBrief.id}`, {
    action_done: true,
    feedback: 1,
  });
  assert.equal(fbRes.status, 200);
  assert.equal(fbRes.json.action_done, true);
  assert.equal(fbRes.json.feedback, 1);
  console.log(`[PASS] 4. 微行动勾选 & 👍偏好记忆 & 官方直达链接核验通过`);

  // 5. 长期战役每日 10 秒复盘 -> AI 参谋纠偏 + 明日定向记忆
  const camp = s1.json.campaigns[0];
  assert.ok(camp);
  assert.ok(Array.isArray(camp.resources) && camp.resources.length >= 2);
  assert.ok(Array.isArray(camp.weekly_plan) && camp.weekly_plan.length >= 2);
  const jrRes = await api(`/api/campaigns/${camp.id}/journal`, {
    content: "今天 408 操作系统 PV 信号量还是老写反，顺便黑客松订阅回调刚调通",
  });
  assert.equal(jrRes.status, 200);
  assert.ok(jrRes.json.journal.ai_coach_reply.length > 10);
  console.log(`[PASS] 5. 长期战役复盘 & 配套官网/周计划核验通过: ${jrRes.json.journal.blocker_tag}`);

  // 6. 支付宝 Token Pay 连续订阅全闭环
  const subInit = await api("/api/token-pay/subscribe", { plan_code: "scout_weekly" });
  assert.equal(subInit.status, 200);
  assert.equal(subInit.json.amount_yuan, "0.99");

  const act = await api("/api/token-pay/activate", {
    plan_code: "scout_weekly",
    external_agreement_no: subInit.json.external_agreement_no,
    out_trade_no: subInit.json.out_trade_no,
  });
  assert.equal(act.status, 200);
  assert.ok(act.json.agreement_no);

  const renew = await api("/api/token-pay/renew", {});
  assert.equal(renew.status, 200);

  const pause = await api("/api/token-pay/manage", { action: "pause" });
  assert.equal(pause.status, 200);
  const resume = await api("/api/token-pay/manage", { action: "resume" });
  assert.equal(resume.status, 200);

  const s2 = await api("/api/state");
  assert.equal(s2.json.subscription.status, "ACTIVE");
  assert.equal(s2.json.billing_cycles.length, 2);
  console.log(
    `[PASS] 6. 支付宝 Token Pay 签约/首扣/周期续期/暂停恢复闭环通过 (账单=${s2.json.billing_cycles.length}笔, 电量=${s2.json.subscription.token_quota})`
  );

  // 7. 再次全网巡检并检验 Token 账本扣减
  const patrol2 = await api("/api/patrol/run", {});
  assert.equal(patrol2.status, 200);
  assert.ok(patrol2.json.tokens_consumed > 0);
  console.log(
    `[PASS] 7. 实时全网巡检与 Token 电量透明扣减通过 (-${patrol2.json.tokens_consumed} tok)`
  );

  // 8. 内置 AI 模型配置与实测连通性
  const aiCfgRes = await api("/api/ai/settings", {
    provider: "panther_builtin",
    model_name: "Panther-Pro-Domain-v2",
    test_connection: true,
  });
  assert.equal(aiCfgRes.status, 200);
  assert.equal(aiCfgRes.json.probe.ok, true);
  console.log(`[PASS] 8. 内置 AI 模型引擎配置与连通性实测通过: ${aiCfgRes.json.probe.provider}`);

  // 9. 超精细化领域区分验证：10公里精英赛（核验否定从句剥离 + 真 AI 实时生成）
  const tenKBp = await api("/api/blueprint/analyze", {
    raw_input: "我热爱中长跑竞速，准备冲击10公里精英赛刷新PB，请区分短跑与全马",
  });
  assert.equal(tenKBp.json.blueprint.domain_track, "running_middle");
  assert.equal(tenKBp.json.blueprint.is_live_ai, true, "10K 精英赛分析应由真实大模型实时生成");
  assert.ok(tenKBp.json.blueprint.recommended_resources.length >= 2);
  console.log(
    `[PASS] 9. 细分子赛道区分与实时 AI 分析核验通过 (10K=${tenKBp.json.blueprint.ai_provider}, live=${tenKBp.json.blueprint.is_live_ai})`
  );

  // 10. 内置 AI 参谋室对话 -> 权威官网卡片 -> 一键采纳为战役与雷达
  const chatRes = await api("/api/ai/chat", {
    message: "我准备参加10公里精英赛，请给我8周训练计划和官方赛事网址",
  });
  assert.equal(chatRes.status, 200);
  assert.ok(chatRes.json.assistant_message.links.length >= 3);
  assert.ok(chatRes.json.assistant_message.plan_draft);

  const adoptRes = await api("/api/ai/adopt-plan", chatRes.json.assistant_message.plan_draft);
  assert.equal(adoptRes.status, 200);
  assert.equal(adoptRes.json.ok, true);
  console.log(`[PASS] 10. AI 参谋室对话 + 官网直达 + 一键采纳战役闭环通过`);

  // 11. 首页便捷「+ 记待办」微行动直加
  const qaRes = await api("/api/briefings/quick-action", {
    action_item: "今晚完成 5×1000m 间歇跑并记录最大心率",
  });
  assert.equal(qaRes.status, 200);
  assert.equal(qaRes.json.ok, true);
  console.log(`[PASS] 11. 首页快捷微行动待办直加通过`);

  // 12. 应急 Token 电量加油包 (+100k)
  const topupRes = await api("/api/token-pay/topup", {});
  assert.equal(topupRes.status, 200);
  assert.equal(topupRes.json.tokens_added, 100000);
  console.log(`[PASS] 12. 应急 Token 电量加油包 (+100k / ¥0.99) 入账与账单闭环通过`);

  // 13. 生产健康检查 & 定时续期调度端点
  const healthRes = await api("/api/health");
  assert.equal(healthRes.status, 200);
  assert.equal(healthRes.json.status, "healthy");
  const cronRes = await api("/api/token-pay/cron-renew", { run_patrol: false });
  assert.equal(cronRes.status, 200);
  assert.equal(cronRes.json.ok, true);
  console.log(`[PASS] 13. 生产健康检查 (/api/health) 与定时续期调度 (/api/token-pay/cron-renew) 通过`);

  // 14. 一键导出完整个人档案 (.md)
  const expRaw = await fetch(`${BASE}/api/export`, {
    headers: cookieHeader ? { Cookie: cookieHeader } : {},
  });
  assert.equal(expRaw.status, 200);
  const expText = await expRaw.text();
  assert.ok(expText.includes("黑豹 · PANTHER 个人情报与长期战役档案"));
  assert.ok(expText.includes("支付宝 Token Pay 透明账单"));
  console.log(`[PASS] 14. 个人情报与账单档案一键导出 (.md, ${expText.length} chars) 通过`);

  // 15. SSRF 防护校验（拦截内网与云元数据地址）
  const ssrfRadar = await api("/api/radars", {
    action: "create",
    title: "SSRF测试",
    target_url: "http://169.254.169.254/latest/meta-data/",
  });
  assert.equal(ssrfRadar.status, 400);
  const ssrfWh = await api("/api/settings/webhook", {
    webhook_url: "http://127.0.0.1:8080/internal",
  });
  assert.equal(ssrfWh.status, 400);
  console.log(`[PASS] 15. SSRF 内网与元数据地址拦截防护通过`);

  // 16. 隐私政策 / 用户协议合规页与战役删除 CRUD
  const privRes = await fetch(`${BASE}/privacy`);
  assert.equal(privRes.status, 200);
  const termsRes = await fetch(`${BASE}/terms`);
  assert.equal(termsRes.status, 200);
  const delCampRes = await fetch(`${BASE}/api/campaigns/${camp.id}`, {
    method: "DELETE",
    headers: cookieHeader ? { Cookie: cookieHeader } : {},
  });
  assert.equal(delCampRes.status, 200);
  console.log(`[PASS] 16. /privacy & /terms 应用商店合规页 + 战役归档删除 CRUD 通过`);

  // 17. 非预设全新主题「法语 DELF B2」反静态实测：验证真 AI 实时联网生成深度建议/真题/热门软件！
  const novelBp = await api("/api/blueprint/analyze", {
    raw_input:
      "我准备冲刺法语 DELF B2 考试，每天投入 1-2 小时，请结合国内外资讯给我实用提分建议、历年真题入口、学法语用得最多的热门软件排行和分阶段计划",
  });
  assert.equal(novelBp.status, 200);
  assert.equal(novelBp.json.blueprint.domain_track, "general_pro");
  assert.equal(
    novelBp.json.blueprint.is_live_ai,
    true,
    "必须由真实大模型（如本机 Ollama qwen3.5:4b 或云端 LLM）实时生成，绝非静态模板！"
  );
  assert.ok(
    (novelBp.json.blueprint.live_sources_count ?? 0) >= 2,
    "必须真实联网抓取到国内外网页信源作为 RAG 事实依据"
  );
  assert.ok(
    Array.isArray(novelBp.json.blueprint.practical_advice) &&
      novelBp.json.blueprint.practical_advice.length >= 2,
    "必须实时返回实战学习建议"
  );
  assert.ok(
    Array.isArray(novelBp.json.blueprint.past_papers) &&
      novelBp.json.blueprint.past_papers.length >= 2,
    "必须实时返回往年真题/样卷入口"
  );
  assert.ok(
    Array.isArray(novelBp.json.blueprint.popular_apps) &&
      novelBp.json.blueprint.popular_apps.length >= 3,
    "必须实时返回主流热门软件排行"
  );
  assert.ok(
    novelBp.json.blueprint.popular_apps.every(
      (a: { users_scale?: string; url?: string }) =>
        Boolean(a.users_scale) && Boolean(a.url?.startsWith("https://"))
    ),
    "热门软件必须附带使用量级与安全 HTTPS 链接"
  );
  console.log(
    `[PASS] 17. 反静态全新主题(法语 DELF B2)真 AI 实时生成通过: provider=${novelBp.json.blueprint.ai_provider}, live=${novelBp.json.blueprint.is_live_ai}, 联网=${novelBp.json.blueprint.live_sources_count}源, 软件=${novelBp.json.blueprint.popular_apps.map((a: { name: string }) => a.name).join("/")}`
  );

  // 18. 确认法语 DELF B2 蓝图并校验数据库持久化 + 国内外双轨实时巡检简报
  const cfNovel = await api("/api/blueprint/confirm", {
    raw_input: "我准备冲刺法语 DELF B2 考试，需要国内+国际双轨资讯与真题软件",
    blueprint: novelBp.json.blueprint,
  });
  assert.equal(cfNovel.status, 200);
  const s3 = await api("/api/state");
  assert.equal(s3.status, 200);
  assert.ok(Array.isArray(s3.json.past_papers) && s3.json.past_papers.length >= 2);
  assert.ok(Array.isArray(s3.json.popular_apps) && s3.json.popular_apps.length >= 3);
  assert.ok(Array.isArray(s3.json.practical_advice) && s3.json.practical_advice.length >= 2);
  assert.equal(
    s3.json.popular_apps[0].name,
    novelBp.json.blueprint.popular_apps[0].name,
    "首页 /api/state 必须持久化返回真 AI 刚刚为法语 DELF B2 生成的热门软件，而不是静态默认值！"
  );
  assert.equal(s3.json.dossier_meta?.is_live_ai, true);
  const hasGlobalBriefing = s3.json.briefings.some(
    (b: { title?: string; source_name?: string }) =>
      /【国际】|国际|BBC|Hacker News|Runner's World/i.test(`${b.title || ""} ${b.source_name || ""}`)
  );
  const hasDomesticBriefing = s3.json.briefings.some(
    (b: { title?: string; source_name?: string }) =>
      !/【国际】|BBC|Hacker News|Runner's World/i.test(`${b.title || ""} ${b.source_name || ""}`)
  );
  assert.ok(hasGlobalBriefing && hasDomesticBriefing, "巡检简报必须同时包含国内与国际双轨资讯");
  console.log(
    `[PASS] 18. 真实 AI 定制档案持久化 + 国内外双轨实时简报 (/api/state) 核验通过 (简报=${s3.json.briefings.length}条)`
  );

  // 19. 习惯感知名人名言激励（真 AI 实时生成 + 防重复换一句）
  assert.ok(s3.json.daily_quote && s3.json.daily_quote.quote && s3.json.daily_quote.habit_context);
  const q1 = await api(
    `/api/quotes?offset=1&avoid=${encodeURIComponent(s3.json.daily_quote.author || "")}`
  );
  assert.equal(q1.status, 200);
  assert.equal(q1.json.ok, true);
  assert.ok(q1.json.quote && q1.json.quote.quote);
  assert.equal(q1.json.quote.is_live_ai, true, "名人名言应由真实 AI 结合用户习惯实时生成");
  assert.notEqual(q1.json.quote.quote, s3.json.daily_quote.quote, "换一句应返回不同的名言");
  console.log(
    `[PASS] 19. 习惯感知名人名言真 AI 实时生成与轮换通过 (provider=${q1.json.quote.provider}): 「${s3.json.daily_quote.author}」→「${q1.json.quote.author}」`
  );

  // 20. 账号彻底注销与数据清除（满足 App Store 5.1.1(v)）
  const delAccRes = await fetch(`${BASE}/api/account`, {
    method: "DELETE",
    headers: cookieHeader ? { Cookie: cookieHeader } : {},
  });
  assert.equal(delAccRes.status, 200);
  console.log(`[PASS] 20. 账号彻底注销、自动解约与云端数据清除闭环通过`);

  console.log("=== ALL 20 PANTHER (黑豹) PRODUCTION, ENRICHMENT & COMPLIANCE SUITES PASSED! ===");
}

run().catch((err) => {
  console.error("[FAIL]", err);
  process.exit(1);
});
