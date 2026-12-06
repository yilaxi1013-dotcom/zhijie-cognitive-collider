import crypto from "node:crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { computeEvidenceIntegrity } from "./collision-engine";
import type { ArgumentGraphNode, DomainResourceLink, FactCheckClaim } from "./types";
import { prisma } from "./db";

export const SESSION_COOKIE_NAME = "zhijie_uid";

export async function getOrCreateSessionUser() {
  const cookieStore = await cookies();
  let uid = cookieStore.get(SESSION_COOKIE_NAME)?.value?.trim();
  let isNew = false;

  if (uid) {
    const existing = await prisma.user.findUnique({ where: { id: uid } });
    if (existing) {
      return { user: existing, isNew: false };
    }
  }

  uid = `zj_${crypto.randomBytes(6).toString("hex")}`;
  isNew = true;

  const created = await prisma.user.create({
    data: {
      id: uid,
      nickname: "知界探索者",
      profession: "",
      coachTone: "calm_strategist",
      pushSchedule: "08:00",
      aiProvider: "panther_builtin",
      aiModelName: "auto-live-ai",
    },
  });

  // 为首次访问者预置 1 张「开箱即看」的示范圆桌对撞卡（零冷启动，随时可对任意新话题实时发起真 AI 对撞）
  const starterRadar = {
    hype_bubble: 74,
    actionability: 86,
    long_term_value: 89,
    info_gap: 72,
    risk_level: 64,
  };
  const starterSources: DomainResourceLink[] = [
    {
      title: "知乎热议：普通人如何用 AI 工具真正提效，而不是囤一堆吃灰收藏？",
      url: "https://www.zhihu.com/search?type=content&q=AI%E5%B7%A5%E5%85%B7%E6%8F%90%E6%95%88%E9%81%BF%E5%9D%91",
      badge: "知乎专题",
      desc: "知乎高赞讨论普遍指出：工具本身不是壁垒，把重复工作流拆成稳定步骤才是提效关键。",
      region: "domestic",
      source_kind: "zhihu",
    },
    {
      title: "Anthropic / OpenAI Engineering: Building Effective Agents",
      url: "https://www.anthropic.com/engineering/building-effective-agents",
      badge: "国际一手",
      desc: "海外一线工程团队实测结论：80% 真实生产力来自清晰工作流与事实检索校验，而非过度复杂的盲目套壳。",
      region: "global",
      source_kind: "global",
    },
  ];
  const starterRoundtable = [
    {
      role: "mainstream",
      name: "产业主流派 AI",
      stance: "主流共识 · 看效率红利",
      speech:
        "从趋势看，AI 编程、写作和资料检索已经把个人产能拉高了一个量级 [1]。越早把日常查资料、写初稿和做表格交给 AI，越能腾出时间做高价值决策。",
      citation_idx: 1,
    },
    {
      role: "contrarian",
      name: "知乎十年亲历者 AI",
      stance: "反共识拆坑 · 戳破工具焦虑",
      speech:
        "主流派光晒提效截图，却没告诉你 90% 的人都在做无效囤课 [1]！推演提醒：每天追新模型却不改自己的具体工作流，反而因为核查 AI 瞎编内容花掉更多时间。",
      citation_idx: 1,
    },
    {
      role: "global",
      name: "国际前沿观察员 AI",
      stance: "国际对照 · 揭示信息差",
      speech:
        "看海外工程团队公开复盘 [2]：大家早已不比谁装了多少神器，而是比「可核验信源 + 最小闭环自动化」。能把 AI 输出锚定在真实证据上，才算真正用明白。",
      citation_idx: 2,
    },
  ];
  const starterQuote = "真正拉开差距的不是换了几个新模型，而是你有没有把 AI 钉在真实信源与固定工作流上。";
  const starterAnalysis = {
    argument_graph: [
      {
        id: "root",
        kind: "claim",
        label: "追新模型 vs 磨工作流",
        detail: "普通人用 AI 提效，究竟应该追逐最新大模型，还是打磨固定工作流？",
      },
      {
        id: "sup1",
        kind: "support",
        label: "新模型能力跃迁",
        detail: "新一代模型在代码、检索和长文综合上直接拉高个人产能上限，早用早吃红利。",
        source_idx: 1,
      },
      {
        id: "atk1",
        kind: "attack",
        label: "囤工具反增核查成本",
        detail: "知乎亲历者普遍指出：不改业务步骤只换模型，90% 的时间都花在清理 AI 幻觉与重复切换工具上。",
        source_idx: 1,
      },
      {
        id: "glb1",
        kind: "global",
        label: "海外推崇可核验工作流",
        detail: "Anthropic 工程复盘明确强调：简单、可观测的固定工作流在生产中远胜复杂的花哨套壳。",
        source_idx: 2,
      },
    ] as ArgumentGraphNode[],
    fact_checks: [
      {
        claim: "只换更强模型就能自动实现 10 倍效率提升",
        status: "disputed",
        evidence: "知乎一线反馈显示：未拆解工作流直接提问往往导致返工与核查耗时抵消提效。",
        source_idx: 1,
      },
      {
        claim: "海外主流工程团队更强调「检索锚定 + 固定闭环」",
        status: "verified",
        evidence: "Anthropic《Building Effective Agents》明确推荐优先使用可组合的简单工作流而非过度自治。",
        source_idx: 2,
      },
      {
        claim: "普通个人学习者订阅多个付费模型的长期 ROI 量化数据",
        status: "unverified",
        evidence: "当前实搜信源中缺乏大样本个人 ROI 跟踪数据，建议先用免费/单一流程实测 7 天再决定付费。",
      },
    ] as FactCheckClaim[],
    cross_lingual: {
      zh_concept_term: "AI 工具焦虑 / 赛博囤课",
      en_concept_term: "Tool Fatigue & Workflow Grounding",
      zh_community_focus:
        "知乎中文社区讨论集中在「怕被淘汰、不停收藏新工具/提示词、却落地不了」的焦虑感，高赞多在劝大家回归具体场景。",
      en_community_focus:
        "海外英文社区（HN / Anthropic 工程博客）较少讨论“怕落后”，而是聚焦评测集（Evals）、引用溯源与极简可复现工作流。",
      cultural_gap_reason:
        "国内自媒体偏爱贩卖“一键神器”情绪放大焦虑，而海外技术社区习惯用公开基准和失败案例反向约束预期——把两边放一起看，就能瞬间过滤掉 80% 伪需求。",
      zh_platforms_creators:
        "知乎（AI 工程与大模型一线答主）、B站（源码级实操 UP 主，如跟李沐学AI / 深度框架拆解）",
      en_platforms_creators:
        "YouTube（Andrej Karpathy / AI Engineer）、Hacker News、Anthropic & OpenAI 官方 Engineering Blog",
    },
  };

  // 示范卡同样走真实审计口径，避免「首屏数据是手写的、线上是算的」两套标准。
  const starterAudit = computeEvidenceIntegrity({
    sources: starterSources,
    argumentGraph: starterAnalysis.argument_graph,
    factChecks: starterAnalysis.fact_checks,
  });

  await prisma.collisionCard.create({
    data: {
      id: `col_demo_${crypto.randomBytes(4).toString("hex")}`,
      userId: created.id,
      topic: "AI 工具满天飞，普通人到底该追新模型还是打磨固定工作流？",
      sourceType: "custom_query",
      consensusPct: 44,
      contrarianPct: 56,
      splitLabel: "亲历者拆穿工具囤积焦虑",
      mainstreamView: starterRoundtable[0].speech,
      contrarianView: starterRoundtable[1].speech,
      globalGapView: starterRoundtable[2].speech,
      insightQuote: starterQuote,
      actionItem: "挑出你本周最耗时的 1 件重复事，用知界圆桌查清核心避坑点，再决定要不要上工具。",
      actionDone: false,
      blindspotTag: "示范洞察 · 防工具焦虑",
      sourcesJson: JSON.stringify(starterSources),
      radarJson: JSON.stringify(starterRadar),
      roundtableJson: JSON.stringify(starterRoundtable),
      analysisJson: JSON.stringify({ ...starterAnalysis, evidence_audit: starterAudit }),
      zhihuShareMd: `# 【知界 · AI 圆桌对撞】AI 工具满天飞，普通人到底该追新模型还是打磨固定工作流？\n\n> **裁决金句**：${starterQuote}\n> 共识分裂：主流 44% vs 反共识 56%（亲历者拆穿工具囤积焦虑）\n\n### 🔵 产业主流派\n${starterRoundtable[0].speech}\n\n### 🟠 知乎十年亲历者（反共识避坑）\n${starterRoundtable[1].speech}\n\n### 🟢 国际前沿观察员（信息差）\n${starterRoundtable[2].speech}\n\n*由「知界 · 认知对撞机」（知乎黑客松 S3）生成*`,
      provider: "zhijie:starter-demo",
      isLiveAi: false,
    },
  });

  // 为首次进入软件的用户预置清爽、零杂乱的「开箱即体验」初始状态：
  // 3 条核心信源雷达 + 2 条高信号每日微行动 + 1 项 7 天入门冲刺（带 3 颗点阵日历里程碑）
  const nowMs = Date.now();
  const dayMs = 24 * 60 * 60 * 1000;

  await prisma.radar.createMany({
    data: [
      {
        id: `rad_${crypto.randomBytes(4).toString("hex")}`,
        userId: created.id,
        title: "AI · OPC 全球前沿日报",
        category: "AI 前沿",
        keywordsJson: JSON.stringify(["Qwen", "Anthropic", "Mistral", "FLUX", "Agent"]),
        whyItMatters: "直击中美欧一线模型开源、推理基建与超级个体工具更新",
        targetUrl: "https://news.ycombinator.com/",
        enabled: true,
      },
      {
        id: `rad_${crypto.randomBytes(4).toString("hex")}`,
        userId: created.id,
        title: "知乎深度干货与高潜好问",
        category: "知乎干货",
        keywordsJson: JSON.stringify(["工作流", "开源模型", "学习方法", "行业复盘"]),
        whyItMatters: "自动滤除吃瓜水文，只保留有实操数据与亲历者复盘的高价值问题",
        targetUrl: "https://www.zhihu.com/hot",
        enabled: true,
      },
      {
        id: `rad_${crypto.randomBytes(4).toString("hex")}`,
        userId: created.id,
        title: "国际一手工程博客与研究",
        category: "国际信源",
        keywordsJson: JSON.stringify(["Engineering", "Benchmarks", "Evals", "Workflow"]),
        whyItMatters: "对照国内热议补齐海外一线团队的真实评测与避坑结论",
        targetUrl: "https://www.anthropic.com/engineering",
        enabled: true,
      },
    ],
  });

  await prisma.briefingItem.createMany({
    data: [
      {
        id: `brf_${crypto.randomBytes(4).toString("hex")}`,
        userId: created.id,
        urgency: "high",
        categoryLabel: "AI 前沿 · 杭州",
        title: "千问开放 Qwen4-35B-A3B 权重，原生图文视频与百万上下文落地",
        factSummary:
          "350 亿总参、38 亿激活的 MoE 架构，采用 Apache 2.0 协议并附带 GGUF 量化版，个人工作站即可体验高性价比多模态推理。",
        whyForYou: "相比追逐封闭 API，了解开源轻量激活架构能帮超级个体显著压低长期 Token 成本。",
        actionItem: "体验首页 3D 地球「全球日报」，点杭州/旧金山坐标查看事件并复制今日日报",
        actionDone: false,
        sourceName: "OPC 全球前沿 · 杭州",
        sourceUrl: "https://huggingface.co/Qwen",
        searchProvider: "zhijie_starter",
      },
      {
        id: `brf_${crypto.randomBytes(4).toString("hex")}`,
        userId: created.id,
        urgency: "trend",
        categoryLabel: "国际一手 · 旧金山",
        title: "海外一线团队实测：可核验的固定工作流远胜盲目囤积 AI 神器",
        factSummary:
          "Anthropic 与多家工程团队复盘显示，把 AI 嵌入明确步骤并配合事实信源校验，比频繁切换新模型更能稳定产出。",
        whyForYou: "避免陷入“收藏即学会”的工具焦虑，直接从本周最耗时的一件事切入最有效。",
        actionItem: "去「探索」页输入 1 个你最想搞懂的方向，调好投入强度生成专属行动计划",
        actionDone: false,
        sourceName: "Anthropic Engineering",
        sourceUrl: "https://www.anthropic.com/engineering/building-effective-agents",
        searchProvider: "zhijie_starter",
      },
    ],
  });

  await prisma.campaign.create({
    data: {
      id: `cmp_${crypto.randomBytes(4).toString("hex")}`,
      userId: created.id,
      title: "知界 7 日认知升级冲刺",
      category: "认知与效率",
      targetDate: new Date(nowMs + 7 * dayMs),
      goalSummary: "每天 15 分钟：用全球地理日报建立信息差，用三方圆桌拆解 1 个真实问题，并完成 1 次复盘。",
      currentFocus: "建立高信噪比情报流与个人工作流闭环",
      active: true,
      milestones: {
        create: [
          {
            id: `ms_${crypto.randomBytes(4).toString("hex")}`,
            title: "完成首次 3D 全球日报定制与三方圆桌对撞",
            dueDate: new Date(nowMs + 1 * dayMs),
            alertLevel: "high",
            note: "挑 1 条你最关心的行业或热点议题，对比主流、反共识与国际视角",
            completed: false,
          },
          {
            id: `ms_${crypto.randomBytes(4).toString("hex")}`,
            title: "在「探索」页生成个人专属国内外资源方案",
            dueDate: new Date(nowMs + 3 * dayMs),
            alertLevel: "normal",
            note: "设置好投入强度，一键固化国内外博主、工具清单与周计划",
            completed: false,
          },
          {
            id: `ms_${crypto.randomBytes(4).toString("hex")}`,
            title: "在「计划」页记录 10 秒复盘并导出认知护照",
            dueDate: new Date(nowMs + 6 * dayMs),
            alertLevel: "red_alert",
            note: "沉淀本周最高价值洞察，形成可复用的个人知识资产",
            completed: false,
          },
        ],
      },
    },
  });

  return { user: created, isNew };
}

export function attachSessionCookie(res: NextResponse, uid: string): NextResponse {
  res.cookies.set(SESSION_COOKIE_NAME, uid, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 60,
  });
  return res;
}
