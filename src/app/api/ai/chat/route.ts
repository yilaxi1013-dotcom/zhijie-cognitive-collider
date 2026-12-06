import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { generateAiAdvisorReply } from "@/lib/ai-engine";
import { attachSessionCookie, getOrCreateSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function POST(req: NextRequest) {
  const { user, isNew } = await getOrCreateSessionUser();
  const body = (await req.json().catch(() => ({}))) as { message?: string };
  const text = (body.message || "").trim();

  if (text.length < 2) {
    return NextResponse.json(
      { ok: false, error: "请输入你想咨询的问题、考试目标或跑步/赛事计划" },
      { status: 400 }
    );
  }

  const [campaigns, recentMessages] = await Promise.all([
    prisma.campaign.findMany({
      where: { userId: user.id, active: true },
      select: { title: true },
      take: 4,
    }),
    prisma.aiMessage.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      take: 6,
      select: { role: true, content: true },
    }),
  ]);

  const userMsg = await prisma.aiMessage.create({
    data: {
      id: `am_${crypto.randomBytes(5).toString("hex")}`,
      userId: user.id,
      role: "user",
      content: text.slice(0, 800),
      provider: "user",
      tokensUsed: 0,
    },
  });

  const reply = await generateAiAdvisorReply({
    message: text,
    userProfession: user.profession || "高成长用户",
    userDomainTrack: user.domainTrack || "",
    activeCampaignTitles: campaigns.map((c) => c.title),
    recentHistory: recentMessages.reverse(),
    llmConfig: {
      provider: user.aiProvider,
      modelName: user.aiModelName,
      baseUrl: user.aiBaseUrl,
      apiKey: user.aiApiKey,
      zhihuToken: user.zhihuApiToken,
    },
  });

  const totalTokens = reply.inputTokens + reply.outputTokens;

  const assistantMsg = await prisma.aiMessage.create({
    data: {
      id: `am_${crypto.randomBytes(5).toString("hex")}`,
      userId: user.id,
      role: "assistant",
      content: reply.content,
      linksJson: JSON.stringify(reply.links),
      planDraftJson: reply.planDraft ? JSON.stringify(reply.planDraft) : "",
      provider: reply.provider,
      tokensUsed: totalTokens,
    },
  });

  await prisma.tokenUsageLog.create({
    data: {
      id: `tk_${crypto.randomBytes(5).toString("hex")}`,
      userId: user.id,
      actionType: "ai_advisor",
      provider: reply.provider,
      inputTokens: reply.inputTokens,
      outputTokens: reply.outputTokens,
      noiseFiltered: 4,
      minutesSaved: 12,
      note: `知界 AI 参谋：${text.slice(0, 22)}${text.length > 22 ? "…" : ""}`,
    },
  });

  const res = NextResponse.json({
    ok: true,
    user_message: {
      id: userMsg.id,
      role: "user",
      content: userMsg.content,
      links: [],
      plan_draft: null,
      provider: "user",
      tokens_used: 0,
      created_at: userMsg.createdAt.toISOString(),
    },
    assistant_message: {
      id: assistantMsg.id,
      role: "assistant",
      content: assistantMsg.content,
      links: reply.links,
      plan_draft: reply.planDraft,
      provider: reply.provider,
      tokens_used: totalTokens,
      created_at: assistantMsg.createdAt.toISOString(),
    },
  });
  return isNew ? attachSessionCookie(res, user.id) : res;
}

export async function DELETE() {
  const { user, isNew } = await getOrCreateSessionUser();
  await prisma.aiMessage.deleteMany({ where: { userId: user.id } });
  const res = NextResponse.json({ ok: true });
  return isNew ? attachSessionCookie(res, user.id) : res;
}
