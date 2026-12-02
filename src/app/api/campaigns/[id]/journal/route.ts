import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { computeCampaignStage, generateJournalCoachReply } from "@/lib/ai-engine";
import { getOrCreateSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import type { CoachTone } from "@/lib/types";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { user } = await getOrCreateSessionUser();
  const { id } = await context.params;
  const campaign = await prisma.campaign.findFirst({ where: { id, userId: user.id } });
  if (!campaign) return NextResponse.json({ ok: false, error: "未找到该长期战役" }, { status: 404 });

  const body = (await req.json().catch(() => ({}))) as { content?: string };
  const content = (body.content || "").trim();
  if (content.length < 2) {
    return NextResponse.json({ ok: false, error: "请简单写一句今天推进了什么或卡在哪里~" }, { status: 400 });
  }

  const stageInfo = computeCampaignStage(campaign.targetDate);
  const reply = await generateJournalCoachReply({
    profession: user.profession || "高成长用户",
    campaignTitle: campaign.title,
    stageLabel: stageInfo.label,
    daysLeft: stageInfo.daysLeft,
    tone: (user.coachTone as CoachTone) || "calm_strategist",
    journalText: content,
    llmConfig: {
      provider: user.aiProvider,
      modelName: user.aiModelName,
      baseUrl: user.aiBaseUrl,
      apiKey: user.aiApiKey,
    },
  });

  const journal = await prisma.campaignJournal.create({
    data: {
      id: `jr_${crypto.randomBytes(5).toString("hex")}`,
      campaignId: campaign.id,
      content: content.slice(0, 500),
      blockerTag: reply.blockerTag,
      aiCoachReply: reply.aiCoachReply,
      nextDayAdjust: reply.nextDayAdjust,
    },
  });

  await prisma.$transaction([
    prisma.campaign.update({
      where: { id: campaign.id },
      data: { currentFocus: reply.blockerTag },
    }),
    prisma.tokenUsageLog.create({
      data: {
        id: `tk_${crypto.randomBytes(5).toString("hex")}`,
        userId: user.id,
        actionType: "journal_coach",
        provider: reply.provider,
        inputTokens: reply.inputTokens,
        outputTokens: reply.outputTokens,
        noiseFiltered: 0,
        minutesSaved: 10,
        note: `战役「${campaign.title}」每日复盘纠偏与明日定向记忆更新`,
      },
    }),
    ...(user.subscription
      ? [
          prisma.subscription.update({
            where: { id: user.subscription.id },
            data: { tokenUsed: { increment: reply.inputTokens + reply.outputTokens } },
          }),
        ]
      : []),
  ]);

  return NextResponse.json({
    ok: true,
    journal: {
      id: journal.id,
      content: journal.content,
      blocker_tag: journal.blockerTag,
      ai_coach_reply: journal.aiCoachReply,
      next_day_adjust: journal.nextDayAdjust,
      created_at: journal.createdAt.toISOString(),
    },
  });
}
