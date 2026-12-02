import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { analyzePlainLanguageBlueprint } from "@/lib/ai-engine";
import { attachSessionCookie, getOrCreateSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function POST(req: NextRequest) {
  const { user, isNew } = await getOrCreateSessionUser();
  const body = (await req.json().catch(() => ({}))) as { raw_input?: string };
  const rawInput = (body.raw_input || "").trim();

  if (rawInput.length < 4) {
    return NextResponse.json(
      { ok: false, error: "请至少用一句大白话介绍一下你的职业、关注方向或正在准备的考试/比赛！" },
      { status: 400 }
    );
  }

  const { blueprint, inputTokens, outputTokens } = await analyzePlainLanguageBlueprint(
    rawInput,
    {
      provider: user.aiProvider,
      modelName: user.aiModelName,
      baseUrl: user.aiBaseUrl,
      apiKey: user.aiApiKey,
    }
  );

  await prisma.tokenUsageLog.create({
    data: {
      id: `tk_${crypto.randomBytes(5).toString("hex")}`,
      userId: user.id,
      actionType: "blueprint",
      provider: blueprint.ai_provider,
      inputTokens,
      outputTokens,
      noiseFiltered: blueprint.noise_filters.length,
      minutesSaved: 15,
      note: `大白话定制蓝图解析：生成 ${blueprint.radars.length} 条雷达与 ${blueprint.campaigns.length} 个长期战役`,
    },
  });

  if (user.subscription) {
    await prisma.subscription.update({
      where: { id: user.subscription.id },
      data: { tokenUsed: { increment: inputTokens + outputTokens } },
    });
  }

  const res = NextResponse.json({ ok: true, blueprint });
  return isNew ? attachSessionCookie(res, user.id) : res;
}
