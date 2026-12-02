import { NextResponse } from "next/server";
import { attachSessionCookie, getOrCreateSessionUser } from "@/lib/auth";
import { computeCampaignStage } from "@/lib/ai-engine";
import { getAlipayMode } from "@/lib/alipay/token-pay";
import { prisma } from "@/lib/db";
import { getDomainEnrichment } from "@/lib/domain-enrichments";
import {
  resolveCampaignKnowledge,
  resolveUserAuthoritativeResources,
} from "@/lib/domain-knowledge";
import { AI_PROVIDER_PRESETS, toAiModelConfigDTOAsync } from "@/lib/llm-router";
import { SUBSCRIPTION_PLANS, getPlanDef } from "@/lib/plans";
import { selectHabitAwareQuote } from "@/lib/quotes-engine";
import type {
  DailyQuoteView,
  DomainAdviceItem,
  DomainResourceLink,
  PopularAppRec,
  StudyPlanPhase,
} from "@/lib/types";

interface PersistedBlueprintDossier {
  recommended_resources?: DomainResourceLink[];
  past_papers?: DomainResourceLink[];
  popular_apps?: PopularAppRec[];
  practical_advice?: DomainAdviceItem[];
  weekly_plan?: StudyPlanPhase[];
  ai_provider?: string;
  is_live_ai?: boolean;
  live_sources_count?: number;
  generated_at?: string;
}

export async function GET() {
  const { user, isNew } = await getOrCreateSessionUser();

  const full = await prisma.user.findUnique({
    where: { id: user.id },
    include: {
      radars: { orderBy: { createdAt: "asc" } },
      campaigns: {
        where: { active: true },
        include: {
          milestones: { orderBy: { dueDate: "asc" } },
          journals: { orderBy: { createdAt: "desc" }, take: 8 },
        },
        orderBy: { targetDate: "asc" },
      },
      briefings: { orderBy: { createdAt: "desc" }, take: 30 },
      aiMessages: { orderBy: { createdAt: "desc" }, take: 16 },
      subscription: true,
      billingCycles: { orderBy: { createdAt: "desc" }, take: 20 },
      tokenLogs: { orderBy: { createdAt: "desc" }, take: 25 },
    },
  });

  if (!full) {
    return NextResponse.json({ ok: false, error: "USER_NOT_FOUND" }, { status: 404 });
  }

  const sub = full.subscription;
  const effectivePlan = getPlanDef(sub?.status === "ACTIVE" ? sub.planCode : "free");
  const totalMinutesSaved = full.tokenLogs.reduce((s, l) => s + l.minutesSaved, 0);
  const totalNoiseFiltered = full.tokenLogs.reduce((s, l) => s + l.noiseFiltered, 0);
  const actionsCompleted = full.briefings.filter((b) => b.actionDone).length;

  const userKnowledge = resolveUserAuthoritativeResources({
    domainTrack: full.domainTrack,
    profession: full.profession,
    rawInput: full.rawInput,
    campaignTitles: full.campaigns.map((c) => c.title),
    radarTitles: full.radars.map((r) => r.title),
  });

  const userEnrichment = getDomainEnrichment(userKnowledge.primaryTrack);

  // 优先读取持久化在 SQLite 中的「真实 AI 实时生成的全维定制档案」，仅当为空时回退内置领域库
  let persistedDossier: PersistedBlueprintDossier | null = null;
  if (full.blueprintDossierJson) {
    try {
      persistedDossier = JSON.parse(full.blueprintDossierJson) as PersistedBlueprintDossier;
    } catch {
      persistedDossier = null;
    }
  }

  const authoritativeResources =
    persistedDossier?.recommended_resources && persistedDossier.recommended_resources.length > 0
      ? persistedDossier.recommended_resources
      : userKnowledge.resources.map((r) => ({
          ...r,
          region:
            r.region ||
            (/\.cn(?:\/|$)|chsi|neea|cskaoyan|icourse163|runchina|athletics|nowcoder|cifnews|gov\.cn|people\.com\.cn|alipay|cnki|coros/i.test(
              r.url
            )
              ? ("domestic" as const)
              : ("global" as const)),
        }));

  const pastPapers =
    persistedDossier?.past_papers && persistedDossier.past_papers.length > 0
      ? persistedDossier.past_papers
      : userEnrichment.pastPapers;

  const popularApps =
    persistedDossier?.popular_apps && persistedDossier.popular_apps.length > 0
      ? persistedDossier.popular_apps
      : userEnrichment.popularApps;

  const practicalAdvice =
    persistedDossier?.practical_advice && persistedDossier.practical_advice.length > 0
      ? persistedDossier.practical_advice
      : userEnrichment.practicalAdvice;

  const weeklyPlan =
    persistedDossier?.weekly_plan && persistedDossier.weekly_plan.length > 0
      ? persistedDossier.weekly_plan
      : userKnowledge.weeklyPlan;

  const minDaysLeft =
    full.campaigns.length > 0
      ? Math.max(
          0,
          Math.ceil((full.campaigns[0].targetDate.getTime() - Date.now()) / (24 * 3600 * 1000))
        )
      : null;
  const hasRecentBlocker = full.campaigns.some((c) =>
    (c.journals[0]?.blockerTag || "").startsWith("攻坚")
  );

  // 优先读取当日实时 AI 生成并缓存的名人名言，保证首页秒开且展示真实 AI 激励
  let dailyQuote: DailyQuoteView | null = null;
  if (full.dailyQuoteJson) {
    try {
      const parsed = JSON.parse(full.dailyQuoteJson) as { date?: string; quote?: DailyQuoteView };
      if (parsed.quote?.quote && parsed.date === new Date().toISOString().slice(0, 10)) {
        dailyQuote = parsed.quote;
      }
    } catch {
      dailyQuote = null;
    }
  }
  if (!dailyQuote) {
    dailyQuote = selectHabitAwareQuote({
      domainTrack: userKnowledge.primaryTrack,
      subFocus: full.subFocus || userKnowledge.subFocusLabel,
      nickname: full.nickname,
      coachTone: full.coachTone,
      actionsCompleted,
      daysLeftMin: minDaysLeft,
      hasRecentBlocker,
    });
  }

  const aiConfig = await toAiModelConfigDTOAsync(full);

  const res = NextResponse.json({
    ok: true,
    user: {
      id: full.id,
      nickname: full.nickname,
      profession: full.profession,
      domain_track: full.domainTrack || userKnowledge.primaryTrack,
      sub_focus: full.subFocus || userKnowledge.subFocusLabel,
      raw_input: full.rawInput,
      summary_bio: full.summaryBio,
      coach_tone: full.coachTone,
      push_schedule: full.pushSchedule,
      noise_filters: JSON.parse(full.noiseFiltersJson || "[]"),
      liked_topics: JSON.parse(full.likedTopicsJson || "[]"),
      muted_topics: JSON.parse(full.mutedTopicsJson || "[]"),
      webhook_url: full.webhookUrl,
      webhook_type: full.webhookType,
      onboarding_done: full.onboardingDone,
    },
    ai_config: aiConfig,
    ai_presets: AI_PROVIDER_PRESETS,
    ai_messages: full.aiMessages.reverse().map((m) => ({
      id: m.id,
      role: m.role as "user" | "assistant",
      content: m.content,
      links: JSON.parse(m.linksJson || "[]"),
      plan_draft: m.planDraftJson ? JSON.parse(m.planDraftJson) : null,
      provider: m.provider,
      tokens_used: m.tokensUsed,
      created_at: m.createdAt.toISOString(),
    })),
    authoritative_resources: authoritativeResources,
    past_papers: pastPapers,
    popular_apps: popularApps,
    practical_advice: practicalAdvice,
    dossier_meta: persistedDossier
      ? {
          ai_provider: persistedDossier.ai_provider || aiConfig.effective_provider || "",
          is_live_ai: Boolean(persistedDossier.is_live_ai),
          live_sources_count: persistedDossier.live_sources_count ?? 0,
          generated_at: persistedDossier.generated_at || null,
        }
      : null,
    daily_quote: dailyQuote,
    weekly_plan: weeklyPlan,
    radars: full.radars.map((r) => ({
      id: r.id,
      title: r.title,
      category: r.category,
      keywords: JSON.parse(r.keywordsJson || "[]"),
      why_it_matters: r.whyItMatters,
      target_url: r.targetUrl,
      frequency: r.frequency,
      enabled: r.enabled,
      last_patrol_at: r.lastPatrolAt?.toISOString() ?? null,
    })),
    campaigns: full.campaigns.map((c) => {
      const stageInfo = computeCampaignStage(c.targetDate);
      const knowledge = resolveCampaignKnowledge(c.title, full.domainTrack);
      return {
        id: c.id,
        title: c.title,
        category: c.category,
        target_date: c.targetDate.toISOString().slice(0, 10),
        goal_summary: c.goalSummary,
        current_focus: c.currentFocus,
        stage: stageInfo.stage,
        days_left: stageInfo.daysLeft,
        stage_label: stageInfo.label,
        strategy_hint: stageInfo.strategyHint,
        sub_focus: full.subFocus || knowledge.subFocusLabel,
        resources:
          persistedDossier?.recommended_resources && persistedDossier.recommended_resources.length > 0
            ? persistedDossier.recommended_resources
            : knowledge.resources,
        weekly_plan:
          persistedDossier?.weekly_plan && persistedDossier.weekly_plan.length > 0
            ? persistedDossier.weekly_plan
            : knowledge.weeklyPlan,
        milestones: c.milestones.map((m) => ({
          id: m.id,
          title: m.title,
          due_date: m.dueDate.toISOString().slice(0, 10),
          alert_level: m.alertLevel,
          completed: m.completed,
          note: m.note,
        })),
        journals: c.journals.map((j) => ({
          id: j.id,
          content: j.content,
          blocker_tag: j.blockerTag,
          ai_coach_reply: j.aiCoachReply,
          next_day_adjust: j.nextDayAdjust,
          created_at: j.createdAt.toISOString(),
        })),
      };
    }),
    briefings: full.briefings.map((b) => ({
      id: b.id,
      radar_id: b.radarId,
      campaign_id: b.campaignId,
      urgency: b.urgency,
      category_label: b.categoryLabel,
      title: b.title,
      fact_summary: b.factSummary,
      why_for_you: b.whyForYou,
      action_item: b.actionItem,
      action_done: b.actionDone,
      source_name: b.sourceName,
      source_url: b.sourceUrl,
      search_provider: b.searchProvider,
      feedback: b.feedback,
      created_at: b.createdAt.toISOString(),
    })),
    subscription: sub
      ? {
          id: sub.id,
          plan_code: sub.planCode,
          plan_name: getPlanDef(sub.planCode).name,
          effective_plan: effectivePlan,
          status: sub.status,
          agreement_no: sub.agreementNo,
          external_agreement_no: sub.externalAgreementNo,
          alipay_mode: getAlipayMode(),
          amount_fen: sub.amountFen,
          period_days: sub.periodDays,
          token_quota: sub.tokenQuota,
          token_used: sub.tokenUsed,
          patrol_count_cycle: sub.patrolCountCycle,
          noise_filtered_cycle: sub.noiseFilteredCycle,
          signed_at: sub.signedAt?.toISOString() ?? null,
          next_deduct_at: sub.nextDeductAt?.toISOString() ?? null,
          cancelled_at: sub.cancelledAt?.toISOString() ?? null,
        }
      : null,
    billing_cycles: full.billingCycles.map((bc) => ({
      id: bc.id,
      out_trade_no: bc.outTradeNo,
      plan_code: bc.planCode,
      plan_name: bc.planName,
      amount_fen: bc.amountFen,
      status: bc.status,
      alipay_trade_no: bc.alipayTradeNo,
      alipay_mode: bc.alipayMode,
      period_label: bc.periodLabel,
      paid_at: bc.paidAt?.toISOString() ?? null,
      created_at: bc.createdAt.toISOString(),
    })),
    token_logs: full.tokenLogs.map((l) => ({
      id: l.id,
      action_type: l.actionType,
      provider: l.provider,
      input_tokens: l.inputTokens,
      output_tokens: l.outputTokens,
      noise_filtered: l.noiseFiltered,
      minutes_saved: l.minutesSaved,
      note: l.note,
      created_at: l.createdAt.toISOString(),
    })),
    stats: {
      total_minutes_saved: totalMinutesSaved,
      total_noise_filtered: totalNoiseFiltered,
      actions_completed: actionsCompleted,
      bocha_configured: Boolean((process.env.BOCHA_API_KEY || "").trim()),
      cloud_llm_configured: Boolean(aiConfig.is_real_llm),
      alipay_mode: getAlipayMode(),
    },
    plans: Object.values(SUBSCRIPTION_PLANS),
  });

  return isNew ? attachSessionCookie(res, user.id) : res;
}
