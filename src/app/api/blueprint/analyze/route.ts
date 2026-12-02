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
      { ok: false, error: "请先用一句大白话交代你的探索目标、备考方向或想研究的话题！" },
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
    },
    {
      token: user.zhihuApiToken,
      apiBase: user.zhihuApiBase,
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
      noiseFiltered: blueprint.noise_filters.length + 10,
      minutesSaved: 18,
      note: `知界深度定制：融合知乎口碑与国际信源，生成 ${blueprint.radars.length} 条雷达与对撞方案`,
    },
  });

  const res = NextResponse.json({ ok: true, blueprint });
  return isNew ? attachSessionCookie(res, user.id) : res;
}
