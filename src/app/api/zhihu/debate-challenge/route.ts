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
    topic?: string;
    target_role?: "mainstream" | "contrarian" | "global";
    challenge?: string;
    history?: DebateTurn[];
  };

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
请严格输出简体中文 JSON：
- reply_speech: 第一人称犀利回复（65-120字，直接回答用户追问，必须带具体例子或可验证判断）
- new_angle_tag: 4-8字新补充视角标签`,
    `【原辩论议题】${topic}
【此前圆桌交锋】
${historyText}

【刚刚补充检索到的实时参考】
${freshRefs || "无新增外部片段"}

【用户向你发起质问】${challenge}`,
    {
      provider: user.aiProvider,
      modelName: user.aiModelName,
      baseUrl: user.aiBaseUrl,
      apiKey: user.aiApiKey,
    },
    {
      jsonSchema: CHALLENGE_SCHEMA,
      timeoutMs: 28_000,
      temperature: 0.4,
      maxTokens: 380,
    }
  );

  const turn: DebateTurn = {
    role: targetRole,
    name: personaMap.name,
    stance: llm.data?.new_angle_tag
      ? `${personaMap.stance.split(" · ")[0]} · ${llm.data.new_angle_tag}`
      : personaMap.stance,
    speech: (
      llm.data?.reply_speech ||
      `你问到了最核心的点：针对「${challenge.slice(0, 20)}」，我的实操判断是先做小成本对照验证，拿一手数据说话而不是听二手转述。`
    )
      .trim()
      .slice(0, 240),
  };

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
    provider: llm.provider,
    is_live_ai: llm.isRealLlm,
    extra_sources: [
      ...zhHit.items.slice(0, 1),
      ...webHit.results.slice(0, 1).map((w) => ({
        title: w.title.slice(0, 44),
        url: w.url,
        badge: w.region === "global" ? "国际追查" : "实时追查",
        desc: w.snippet.slice(0, 90),
        region: w.region,
      })),
    ],
  });
}
