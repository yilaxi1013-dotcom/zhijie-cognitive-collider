import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { getOrCreateSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { searchLiveWebForTopic } from "@/lib/live-search";
import { callConfiguredLlmJson } from "@/lib/llm-router";
import type { DebateTurn } from "@/lib/types";
import { searchZhihuDiscussions } from "@/lib/zhihu-adapter";

const CHALLENGE_SCHEMA: Record<string, unknown> = {
  type: "object",
  required: ["reply_speech", "new_angle_tag"],
  properties: {
    reply_speech: { type: "string" },
    new_angle_tag: { type: "string" },
  },
};

/**
 * 用户亲自下场「质问/追问 AI 圆桌」：
 * 选中任意一位 AI 专家（产业主流派 / 知乎十年亲历者 / 国际前沿观察员），
 * 触发二次实时检索 + 角色内强回应，真正实现“人与多智能体共创认知”！
 */
export async function POST(req: NextRequest) {
  const { user } = await getOrCreateSessionUser();
  const body = (await req.json().catch(() => ({}))) as {
    collision_id?: string;
    topic?: string;
    target_role?: "mainstream" | "contrarian" | "global";
    challenge?: string;
    history?: DebateTurn[];
  };

  const collisionId = (body.collision_id || "").trim();
  const topic = (body.topic || "").trim();
  const challenge = (body.challenge || "").trim();
  const targetRole = body.target_role || "contrarian";

  if (!topic || challenge.length < 2) {
    return NextResponse.json({ ok: false, error: "请输入你想质问圆桌的问题" }, { status: 400 });
  }

  const personaMap = {
    mainstream: {
      name: "产业主流派 AI",
      stance: "正面回应质疑 · 摆数据与趋势",
      prompt: "你是【产业主流派 AI】，面对用户的尖锐质问，不要虚张声势，用趋势事实、成本结构或可落地的路径直面回应。",
    },
    contrarian: {
      name: "知乎十年亲历者 AI",
      stance: "深挖踩坑案例 · 毒舌实话",
      prompt: "你是【知乎十年亲历者 AI】，面对用户追问，给出极其具体的一线踩坑案例、避坑数字或反直觉判断，绝不说空话。",
    },
    global: {
      name: "国际前沿观察员 AI",
      stance: "海外对照 · 跨界实证",
      prompt: "你是【国际前沿观察员 AI】，结合海外同行、国际标准或英文一手资料，直接回答用户的追问并点出信息差。",
    },
  }[targetRole];

  // 针对用户的新追问顺手补一次轻量实时联网检索（RAG 增强！）
  const [zhHit, webHit] = await Promise.all([
    searchZhihuDiscussions(`${topic.slice(0, 18)} ${challenge.slice(0, 18)}`, {
      token: user.zhihuApiToken,
      apiBase: user.zhihuApiBase,
    }, 2).catch(() => ({ items: [] })),
    searchLiveWebForTopic(`${topic.slice(0, 18)} ${challenge.slice(0, 18)}`, {
      scope: targetRole === "global" ? "global" : "dual",
    }).catch(() => ({ results: [] })),
  ]);

  const freshRefs = [
    ...zhHit.items.slice(0, 2).map((z) => `[知乎] ${z.title} — ${z.desc.slice(0, 75)}`),
    ...webHit.results.slice(0, 2).map((w) => `[${w.region === "global" ? "国际" : "国内"}] ${w.title} — ${w.snippet.slice(0, 75)}`),
  ].join("\n");

  const historyText = (body.history || [])
    .slice(-4)
    .map((h) => `${h.name}：${h.speech.slice(0, 120)}`)
    .join("\n");

  const llm = await callConfiguredLlmJson<{ reply_speech: string; new_angle_tag: string }>(
    `${personaMap.prompt}
【严格反幻觉与大白话铁律】
1. 只能引用下方「补充检索到的实时参考」中真实出现的信息，并标注 [补1]/[补2]；
2. 严禁虚构不存在的公司名（如“杭州某公司”）、虚构具体损失金额或杜撰新闻！如果没有现成公开案例，必须诚实写明「推演提醒：…」并给出用户自己 5 分钟就能验证的红线排查法。
3. 全程说人话，直白有力，不端架子。
请严格输出简体中文 JSON：
- reply_speech: 第一人称犀利回复（65-120字，直接回答用户追问，给出可验证的事实依据或排查红线）
- new_angle_tag: 4-8字新补充视角标签`,
    `【原辩论议题】${topic}
【此前圆桌交锋】
${historyText}

【刚刚补充检索到的实时参考】
${freshRefs || "无新增外部片段（请勿编造具体新闻事件，改为输出可验证的逻辑拆解与自检红线）"}

【用户向你发起质问】${challenge}`,
    {
      provider: user.aiProvider,
      modelName: user.aiModelName,
      baseUrl: user.aiBaseUrl,
      apiKey: user.aiApiKey,
      zhihuToken: user.zhihuApiToken,
    },
    {
      jsonSchema: CHALLENGE_SCHEMA,
      timeoutMs: 32_000,
      temperature: 0.4,
      maxTokens: 520,
    }
  );

  const userTurn: DebateTurn = {
    role: "user",
    name: "你（现场质问）",
    stance:
      targetRole === "contrarian"
        ? "追问知乎反方"
        : targetRole === "mainstream"
        ? "质问主流派"
        : "追问国际派",
    speech: challenge,
  };

  const rawSpeech = (llm.data?.reply_speech || "").trim();
  const safeSpeech =
    rawSpeech.length >= 24
      ? rawSpeech.slice(0, 260)
      : `${rawSpeech ? `${rawSpeech} ` : ""}推演提醒：针对「${challenge.slice(0, 24)}」，最靠谱的自检红线是拿 1 个最小真实场景亲自跑通实测，同时对照知乎一线亲历者的踩坑复盘与原始数据，不要只看表面宣传就下结论。`;

  const turn: DebateTurn = {
    role: targetRole,
    name: personaMap.name,
    stance: llm.data?.new_angle_tag
      ? `${personaMap.stance.split(" · ")[0]} · ${llm.data.new_angle_tag}`
      : personaMap.stance,
    speech: safeSpeech,
  };

  const extraSources = [
    ...zhHit.items.slice(0, 1),
    ...webHit.results.slice(0, 1).map((w) => ({
      title: w.title.slice(0, 44),
      url: w.url,
      badge: w.region === "global" ? "国际追查" : "实时追查",
      desc: w.snippet.slice(0, 90),
      region: w.region,
      source_kind: w.region === "global" ? ("global" as const) : ("official" as const),
    })),
  ];

  // 将本轮用户追问与专家反驳持久化写回 CollisionCard，下次打开永久留存！
  let persisted = false;
  if (collisionId) {
    const existingCard = await prisma.collisionCard.findFirst({
      where: { id: collisionId, userId: user.id },
    });
    if (existingCard) {
      let existingTurns: DebateTurn[] = [];
      try {
        existingTurns = JSON.parse(existingCard.roundtableJson || "[]") as DebateTurn[];
      } catch {
        existingTurns = [];
      }
      if (existingTurns.length === 0) {
        existingTurns = [
          { role: "mainstream", name: "产业主流派 AI", stance: "主流共识", speech: existingCard.mainstreamView },
          { role: "contrarian", name: "知乎十年亲历者 AI", stance: "反共识拆坑", speech: existingCard.contrarianView },
          { role: "global", name: "国际前沿观察员 AI", stance: "国际信息差", speech: existingCard.globalGapView },
        ];
      }
      let existingSources: Array<{ url: string }> = [];
      try {
        existingSources = JSON.parse(existingCard.sourcesJson || "[]") as Array<{ url: string }>;
      } catch {
        existingSources = [];
      }
      const seenUrls = new Set(existingSources.map((s) => s.url));
      const mergedSources = [
        ...existingSources,
        ...extraSources.filter((s) => s.url && !seenUrls.has(s.url)),
      ].slice(0, 10);

      await prisma.collisionCard.update({
        where: { id: existingCard.id },
        data: {
          roundtableJson: JSON.stringify([...existingTurns, userTurn, turn].slice(-14)),
          sourcesJson: JSON.stringify(mergedSources),
        },
      });
      persisted = true;
    }
  }

  await prisma.tokenUsageLog.create({
    data: {
      id: `tk_${crypto.randomBytes(5).toString("hex")}`,
      userId: user.id,
      actionType: "collision",
      provider: llm.provider,
      inputTokens: llm.inputTokens,
      outputTokens: llm.outputTokens,
      noiseFiltered: 4,
      minutesSaved: 8,
      note: `圆桌现场追问 ${personaMap.name}：「${challenge.slice(0, 20)}」`,
    },
  });

  return NextResponse.json({
    ok: true,
    turn,
    user_turn: userTurn,
    persisted,
    provider: llm.provider,
    is_live_ai: llm.isRealLlm,
    extra_sources: extraSources,
  });
}
