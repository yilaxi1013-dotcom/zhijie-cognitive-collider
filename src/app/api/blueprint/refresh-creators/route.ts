import { NextRequest, NextResponse } from "next/server";
import { attachSessionCookie, getOrCreateSessionUser } from "@/lib/auth";
import { findFreshCreators } from "@/lib/creator-refresh";
import { prisma } from "@/lib/db";
import type { CreatorPlatformRec, SavedBlueprintRecord } from "@/lib/types";

interface PersistedDossierShape {
  recommended_creators?: CreatorPlatformRec[];
  history?: SavedBlueprintRecord[];
  [key: string]: unknown;
}

export async function POST(req: NextRequest) {
  const { user, isNew } = await getOrCreateSessionUser();
  const body = (await req.json().catch(() => ({}))) as {
    topic?: string;
    domain_track?: string;
    scope?: "dual" | "domestic" | "global";
    exclude_names?: string[];
    replace_index?: number;
    preferred_region?: "domestic" | "global";
    saved_blueprint_id?: string;
    current_creators?: CreatorPlatformRec[];
  };

  const topic = (body.topic || user.rawInput || user.subFocus || user.profession || "知识探索").trim();
  const isSingleSwap =
    typeof body.replace_index === "number" &&
    body.replace_index >= 0 &&
    Array.isArray(body.current_creators) &&
    body.replace_index < body.current_creators.length;

  const { creators, isLiveAi, provider } = await findFreshCreators({
    topic,
    domainTrack: body.domain_track || user.domainTrack,
    scope: body.scope || "dual",
    excludeNames: Array.isArray(body.exclude_names) ? body.exclude_names : [],
    count: isSingleSwap ? 1 : 4,
    preferredRegion: isSingleSwap
      ? body.preferred_region || body.current_creators?.[body.replace_index!]?.region
      : body.scope === "domestic"
      ? "domestic"
      : body.scope === "global"
      ? "global"
      : undefined,
    llmConfig: {
      provider: user.aiProvider,
      modelName: user.aiModelName,
      baseUrl: user.aiBaseUrl,
      apiKey: user.aiApiKey,
      zhihuToken: user.zhihuApiToken,
    },
  });

  if (creators.length === 0) {
    return NextResponse.json(
      { ok: false, error: "暂未检索到更多新博主，请稍后重试" },
      { status: 500 }
    );
  }

  let nextCreators: CreatorPlatformRec[] = creators;
  if (isSingleSwap && body.current_creators) {
    nextCreators = [...body.current_creators];
    nextCreators[body.replace_index!] = creators[0];
  }

  // 同步持久化最新更换的博主列表（刷新页面/切页不丢失）
  if (user.blueprintDossierJson) {
    try {
      const parsed = JSON.parse(user.blueprintDossierJson) as PersistedDossierShape;
      parsed.recommended_creators = nextCreators;
      if (Array.isArray(parsed.history) && parsed.history.length > 0) {
        const targetId = body.saved_blueprint_id;
        parsed.history = parsed.history.map((item, idx) => {
          const match = targetId ? item.id === targetId : idx === 0;
          if (!match) return item;
          return {
            ...item,
            blueprint: {
              ...item.blueprint,
              recommended_creators: nextCreators,
            },
          };
        });
      }
      await prisma.user.update({
        where: { id: user.id },
        data: { blueprintDossierJson: JSON.stringify(parsed) },
      });
    } catch {
      // ignore malformed persisted dossier
    }
  }

  const res = NextResponse.json({
    ok: true,
    creators: nextCreators,
    replaced_creator: isSingleSwap ? creators[0] : null,
    is_live_ai: isLiveAi,
    provider,
  });
  return isNew ? attachSessionCookie(res, user.id) : res;
}
