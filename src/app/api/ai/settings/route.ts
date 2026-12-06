import { NextRequest, NextResponse } from "next/server";
import { attachSessionCookie, getOrCreateSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import {
  getProviderPreset,
  probeLlmConnection,
  toAiModelConfigDTOAsync,
} from "@/lib/llm-router";
import type { AiProviderId } from "@/lib/types";

export async function POST(req: NextRequest) {
  const { user, isNew } = await getOrCreateSessionUser();
  const body = (await req.json().catch(() => ({}))) as {
    provider?: AiProviderId;
    model_name?: string;
    base_url?: string;
    api_key?: string;
    clear_key?: boolean;
    test_connection?: boolean;
  };

  const preset = getProviderPreset(body.provider || user.aiProvider || "panther_builtin");
  const modelName = (body.model_name || preset.defaultModel).trim().slice(0, 80);
  const baseUrl = (body.base_url ?? preset.defaultBaseUrl).trim().slice(0, 200);

  let nextApiKey = user.aiApiKey || "";
  if (body.clear_key) {
    nextApiKey = "";
  } else if (typeof body.api_key === "string" && body.api_key.trim().length > 0) {
    nextApiKey = body.api_key.trim().slice(0, 240);
  }

  const updated = await prisma.user.update({
    where: { id: user.id },
    data: {
      aiProvider: preset.id,
      aiModelName: modelName,
      aiBaseUrl: baseUrl,
      aiApiKey: nextApiKey,
    },
  });

  let probeResult: {
    ok: boolean;
    provider: string;
    latencyMs: number;
    message: string;
  } | null = null;

  if (body.test_connection) {
    probeResult = await probeLlmConnection({
      provider: updated.aiProvider,
      modelName: updated.aiModelName,
      baseUrl: updated.aiBaseUrl,
      apiKey: updated.aiApiKey,
      zhihuToken: updated.zhihuApiToken,
    });
  }

  const res = NextResponse.json({
    ok: true,
    ai_config: await toAiModelConfigDTOAsync(updated),
    probe: probeResult,
    message:
      probeResult?.message ||
      `已切换至「${preset.name} · ${modelName}」`,
  });
  return isNew ? attachSessionCookie(res, user.id) : res;
}
