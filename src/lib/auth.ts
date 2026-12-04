import crypto from "node:crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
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
  const starterSources = [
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
      zhihuShareMd: `# 【知界 · AI 圆桌对撞】AI 工具满天飞，普通人到底该追新模型还是打磨固定工作流？\n\n> **裁决金句**：${starterQuote}\n> 共识分裂：主流 44% vs 反共识 56%（亲历者拆穿工具囤积焦虑）\n\n### 🔵 产业主流派\n${starterRoundtable[0].speech}\n\n### 🟠 知乎十年亲历者（反共识避坑）\n${starterRoundtable[1].speech}\n\n### 🟢 国际前沿观察员（信息差）\n${starterRoundtable[2].speech}\n\n*由「知界 · 认知对撞机」（知乎黑客松 S3）生成*`,
      provider: "zhijie:starter-demo",
      isLiveAi: false,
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
