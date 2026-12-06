import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { analyzePlainLanguageBlueprint } from "@/lib/ai-engine";
import { attachSessionCookie, getOrCreateSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import type { BlueprintCampaignDraft, BlueprintDraft, SavedBlueprintRecord } from "@/lib/types";

interface StoredDossierWithHistory {
  recommended_resources?: unknown[];
  recommended_creators?: unknown[];
  past_papers?: unknown[];
  popular_apps?: unknown[];
  practical_advice?: unknown[];
  policy_rules?: unknown[];
  past_experiences?: unknown[];
  weekly_plan?: unknown[];
  viewpoint_collision?: unknown;
  ai_provider?: string;
  is_live_ai?: boolean;
  live_sources_count?: number;
  generated_at?: string;
  history?: SavedBlueprintRecord[];
}

function parseDossierHistory(rawJson?: string | null): SavedBlueprintRecord[] {
  if (!rawJson) return [];
  try {
    const parsed = JSON.parse(rawJson) as StoredDossierWithHistory;
    if (Array.isArray(parsed.history)) {
      return parsed.history.filter(
        (item): item is SavedBlueprintRecord =>
          Boolean(item && item.id && item.blueprint && item.blueprint.profession)
      );
    }
  } catch {
    // ignore malformed json
  }
  return [];
}

function buildFallbackCampaignFromBlueprint(bp: BlueprintDraft): BlueprintCampaignDraft {
  const targetDate = new Date(Date.now() + 30 * 86400_000).toISOString().slice(0, 10);
  const title = (bp.sub_focus || bp.profession || "专属探索计划").slice(0, 56);
  const milestones =
    bp.weekly_plan && bp.weekly_plan.length > 0
      ? bp.weekly_plan.slice(0, 4).map((wp, idx, arr) => {
          const offsetDays = Math.max(5, Math.round(((idx + 1) / arr.length) * 30));
          return {
            title: `${wp.phase}：${wp.focus}`.slice(0, 60),
            due_date: new Date(Date.now() + offsetDays * 86400_000).toISOString().slice(0, 10),
            alert_level: idx === 0 || idx === arr.length - 1 ? ("critical" as const) : ("high" as const),
            note: `${wp.weekly_cadence}｜验收：${wp.deliverable}`.slice(0, 140),
          };
        })
      : [
          {
            title: "筛选核心国内外博主并建立资料库",
            due_date: new Date(Date.now() + 7 * 86400_000).toISOString().slice(0, 10),
            alert_level: "critical" as const,
            note: "收藏方案内推荐的国内外平台博主与口碑工具",
          },
          {
            title: "完成首轮实战练习与避坑复盘",
            due_date: new Date(Date.now() + 18 * 86400_000).toISOString().slice(0, 10),
            alert_level: "high" as const,
            note: "对照反共识避坑清单检验执行效果",
          },
          {
            title: `${title} 阶段验收`,
            due_date: targetDate,
            alert_level: "critical" as const,
            note: "复盘成果并沉淀下一阶段升级路线",
          },
        ];

  return {
    title,
    category: "project",
    target_date: targetDate,
    goal_summary: (bp.summary_bio || bp.ai_rationale || `围绕「${title}」持续推进`).slice(0, 160),
    current_focus: (bp.weekly_plan?.[0]?.focus || "启动首周核心动作").slice(0, 100),
    milestones,
  };
}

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
      zhihuToken: user.zhihuApiToken,
    },
    {
      token: user.zhihuApiToken,
      apiBase: user.zhihuApiBase,
    }
  );

  // 自动永久保存本次生成的方案到历史方案库 + 行动计划表（切页或刷新绝不丢失，且绝不清空旧计划！）
  const nowIso = new Date().toISOString();
  const cleanUserPrompt = rawInput.split("\n（定制偏好：")[0].trim();
  const existingHistory = parseDossierHistory(user.blueprintDossierJson);
  const savedRecord: SavedBlueprintRecord = {
    id: `bp_${crypto.randomBytes(5).toString("hex")}`,
    raw_input: cleanUserPrompt.slice(0, 400),
    created_at: nowIso,
    blueprint,
  };

  // 去重：避免 60 秒内重复点击生成两条完全相同的记录，最多保留最近 15 份历史方案
  const dedupedHistory = existingHistory.filter((item) => {
    const sameInput = item.raw_input.trim() === savedRecord.raw_input.trim();
    const ageMs = Date.now() - new Date(item.created_at).getTime();
    return !(sameInput && ageMs < 60_000);
  });
  const nextHistory = [savedRecord, ...dedupedHistory].slice(0, 15);

  const dossierPayload: StoredDossierWithHistory = {
    recommended_resources: (blueprint.recommended_resources || []).slice(0, 6),
    recommended_creators: (blueprint.recommended_creators || []).slice(0, 6),
    past_papers: (blueprint.past_papers || []).slice(0, 4),
    popular_apps: (blueprint.popular_apps || []).slice(0, 5),
    practical_advice: (blueprint.practical_advice || []).slice(0, 5),
    policy_rules: (blueprint.policy_rules || []).slice(0, 5),
    past_experiences: (blueprint.past_experiences || []).slice(0, 4),
    weekly_plan: (blueprint.weekly_plan || []).slice(0, 4),
    viewpoint_collision: blueprint.viewpoint_collision || null,
    ai_provider: blueprint.ai_provider || "ZhiJie-Cloud-Fallback",
    is_live_ai: Boolean(blueprint.is_live_ai),
    live_sources_count: blueprint.live_sources_count ?? 0,
    generated_at: nowIso,
    history: nextHistory,
  };

  const campaignsToEnsure =
    Array.isArray(blueprint.campaigns) && blueprint.campaigns.length > 0
      ? blueprint.campaigns.slice(0, 2)
      : [buildFallbackCampaignFromBlueprint(blueprint)];

  let savedCampaignId: string | null = null;

  await prisma.$transaction(async (tx) => {
    await tx.user.update({
      where: { id: user.id },
      data: {
        profession: (blueprint.profession || user.profession || "知识探索者").slice(0, 40),
        domainTrack: (blueprint.domain_track || user.domainTrack || "").slice(0, 40),
        subFocus: (blueprint.sub_focus || user.subFocus || "").slice(0, 60),
        rawInput: cleanUserPrompt.slice(0, 800),
        blueprintDossierJson: JSON.stringify(dossierPayload),
      },
    });

    // 自动把新方案的行动计划追加写入 Campaign 表（同名去重更新，绝不删除历史计划）
    for (const c of campaignsToEnsure) {
      const cleanTitle = (c.title || blueprint.sub_focus || blueprint.profession || "专属探索计划").slice(
        0,
        60
      );
      const parsedTarget = new Date(`${c.target_date}T23:59:59+08:00`);
      const safeTarget = Number.isNaN(parsedTarget.getTime())
        ? new Date(Date.now() + 30 * 86400_000)
        : parsedTarget;

      const existingCamp = await tx.campaign.findFirst({
        where: { userId: user.id, title: cleanTitle, active: true },
      });

      if (existingCamp) {
        savedCampaignId = savedCampaignId || existingCamp.id;
        await tx.campaign.update({
          where: { id: existingCamp.id },
          data: {
            targetDate: safeTarget,
            goalSummary: (c.goal_summary || existingCamp.goalSummary).slice(0, 180),
            currentFocus: (c.current_focus || existingCamp.currentFocus).slice(0, 120),
          },
        });
      } else {
        const campId = `cp_${crypto.randomBytes(5).toString("hex")}`;
        savedCampaignId = savedCampaignId || campId;
        await tx.campaign.create({
          data: {
            id: campId,
            userId: user.id,
            title: cleanTitle,
            category: c.category || "project",
            targetDate: safeTarget,
            goalSummary: (c.goal_summary || "").slice(0, 180),
            currentFocus: (c.current_focus || "").slice(0, 120),
            milestones: {
              create: (c.milestones || []).slice(0, 6).map((m) => {
                const md = new Date(`${m.due_date}T23:59:59+08:00`);
                return {
                  id: `ms_${crypto.randomBytes(5).toString("hex")}`,
                  title: m.title.slice(0, 60),
                  dueDate: Number.isNaN(md.getTime()) ? safeTarget : md,
                  alertLevel: m.alert_level || "high",
                  note: m.note || "",
                };
              }),
            },
          },
        });
      }
    }

    await tx.tokenUsageLog.create({
      data: {
        id: `tk_${crypto.randomBytes(5).toString("hex")}`,
        userId: user.id,
        actionType: "blueprint",
        provider: blueprint.ai_provider,
        inputTokens,
        outputTokens,
        noiseFiltered: blueprint.noise_filters.length + 10,
        minutesSaved: 18,
        note: `知界深度定制：已自动保存「${(blueprint.sub_focus || blueprint.profession).slice(0, 22)}」方案与行动计划`,
      },
    });
  });

  const res = NextResponse.json({
    ok: true,
    blueprint,
    saved_blueprint: savedRecord,
    saved_campaign_id: savedCampaignId,
  });
  return isNew ? attachSessionCookie(res, user.id) : res;
}

export async function DELETE(req: NextRequest) {
  const { user, isNew } = await getOrCreateSessionUser();
  const id = (req.nextUrl.searchParams.get("id") || "").trim();
  if (!id) {
    return NextResponse.json({ ok: false, error: "缺少方案 ID" }, { status: 400 });
  }

  let parsed: StoredDossierWithHistory = {};
  if (user.blueprintDossierJson) {
    try {
      parsed = JSON.parse(user.blueprintDossierJson) as StoredDossierWithHistory;
    } catch {
      parsed = {};
    }
  }
  const nextHistory = (parsed.history || []).filter((item) => item.id !== id);
  parsed.history = nextHistory;

  await prisma.user.update({
    where: { id: user.id },
    data: { blueprintDossierJson: JSON.stringify(parsed) },
  });

  const res = NextResponse.json({ ok: true, remaining: nextHistory.length });
  return isNew ? attachSessionCookie(res, user.id) : res;
}
