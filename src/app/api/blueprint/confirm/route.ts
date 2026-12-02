import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { attachSessionCookie, getOrCreateSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { runPatrolForUser } from "@/lib/patrol-service";
import { generateHabitAwareQuoteWithAi } from "@/lib/quotes-engine";
import type { BlueprintDraft } from "@/lib/types";

export async function POST(req: NextRequest) {
  const { user, isNew } = await getOrCreateSessionUser();
  const body = (await req.json().catch(() => ({}))) as {
    raw_input?: string;
    blueprint?: BlueprintDraft;
  };
  const bp = body.blueprint;
  if (!bp || !Array.isArray(bp.radars)) {
    return NextResponse.json({ ok: false, error: "缺少已确认的蓝图数据" }, { status: 400 });
  }

  // 完整持久化真实 AI 实时生成的全维定制档案（确保任意新赛道在首页与宝典抽屉 100% 保留真 AI 分析结果！）
  const dossierPayload = {
    recommended_resources: (bp.recommended_resources || []).slice(0, 6),
    past_papers: (bp.past_papers || []).slice(0, 4),
    popular_apps: (bp.popular_apps || []).slice(0, 5),
    practical_advice: (bp.practical_advice || []).slice(0, 4),
    weekly_plan: (bp.weekly_plan || []).slice(0, 4),
    ai_provider: bp.ai_provider || "Panther-Offline-Fallback",
    is_live_ai: Boolean(bp.is_live_ai),
    live_sources_count: bp.live_sources_count ?? 0,
    generated_at: new Date().toISOString(),
  };

  await prisma.$transaction(async (tx) => {
    await tx.user.update({
      where: { id: user.id },
      data: {
        nickname: (bp.nickname || "指挥官").slice(0, 20),
        profession: (bp.profession || "专属情报官用户").slice(0, 40),
        domainTrack: (bp.domain_track || "").slice(0, 40),
        subFocus: (bp.sub_focus || "").slice(0, 60),
        rawInput: (body.raw_input || "").slice(0, 800),
        summaryBio: (bp.summary_bio || "").slice(0, 200),
        coachTone: bp.coach_tone || "calm_strategist",
        pushSchedule: bp.push_schedule || "08:00",
        noiseFiltersJson: JSON.stringify((bp.noise_filters || []).slice(0, 12)),
        blueprintDossierJson: JSON.stringify(dossierPayload),
        dailyQuoteJson: "",
        onboardingDone: true,
      },
    });

    await tx.radar.deleteMany({ where: { userId: user.id } });
    for (const r of bp.radars.slice(0, 8)) {
      await tx.radar.create({
        data: {
          id: `rd_${crypto.randomBytes(5).toString("hex")}`,
          userId: user.id,
          title: r.title.slice(0, 48),
          category: r.category || "industry",
          keywordsJson: JSON.stringify(r.keywords || []),
          whyItMatters: r.why_it_matters || "",
          targetUrl: r.target_url || "",
          frequency: r.frequency === "hourly" ? "hourly" : "daily",
          enabled: r.enabled !== false,
        },
      });
    }

    if (Array.isArray(bp.campaigns) && bp.campaigns.length > 0) {
      await tx.campaign.deleteMany({ where: { userId: user.id } });
      for (const c of bp.campaigns.slice(0, 3)) {
        const parsedTarget = new Date(`${c.target_date}T23:59:59+08:00`);
        const safeTarget = Number.isNaN(parsedTarget.getTime())
          ? new Date(Date.now() + 30 * 86400_000)
          : parsedTarget;
        const campId = `cp_${crypto.randomBytes(5).toString("hex")}`;
        await tx.campaign.create({
          data: {
            id: campId,
            userId: user.id,
            title: c.title.slice(0, 60),
            category: c.category || "exam",
            targetDate: safeTarget,
            goalSummary: c.goal_summary || "",
            currentFocus: c.current_focus || "",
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
  });

  // 确认蓝图后并行执行：第 1 轮实时联网+AI 巡检 + 首条 AI 习惯感知名人名言生成
  const [firstPatrol, freshQuote] = await Promise.all([
    runPatrolForUser(user.id, { triggerPush: false }).catch(() => null),
    generateHabitAwareQuoteWithAi({
      domainTrack: bp.domain_track || "",
      profession: bp.profession || "",
      subFocus: bp.sub_focus || "",
      nickname: bp.nickname || "指挥官",
      coachTone: bp.coach_tone || "calm_strategist",
      llmConfig: {
        provider: user.aiProvider,
        modelName: user.aiModelName,
        baseUrl: user.aiBaseUrl,
        apiKey: user.aiApiKey,
      },
    }).catch(() => null),
  ]);

  if (freshQuote) {
    await prisma.user.update({
      where: { id: user.id },
      data: {
        dailyQuoteJson: JSON.stringify({
          date: new Date().toISOString().slice(0, 10),
          quote: freshQuote,
        }),
      },
    });
  }

  const res = NextResponse.json({
    ok: true,
    first_patrol_count: firstPatrol?.items.length ?? 0,
    noise_filtered: firstPatrol?.noiseFiltered ?? 0,
  });
  return isNew ? attachSessionCookie(res, user.id) : res;
}
