import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { attachSessionCookie, getOrCreateSessionUser } from "@/lib/auth";
import { computeCampaignStage } from "@/lib/ai-engine";
import { computeEvidenceIntegrity } from "@/lib/collision-engine";
import { getLiveTodayGlobalDigest } from "@/lib/daily-digest";
import { prisma } from "@/lib/db";
import { getDomainEnrichment } from "@/lib/domain-enrichments";
import {
  resolveCampaignKnowledge,
  resolveUserAuthoritativeResources,
} from "@/lib/domain-knowledge";
import { AI_PROVIDER_PRESETS, maskApiKey, toAiModelConfigDTOAsync } from "@/lib/llm-router";
import { selectHabitAwareQuote } from "@/lib/quotes-engine";
import type {
  ArgumentGraphNode,
  CreatorPlatformRec,
  DailyQuoteView,
  DomainAdviceItem,
  DomainResourceLink,
  FactCheckClaim,
  PastExperienceItem,
  PolicyThresholdItem,
  PopularAppRec,
  SavedBlueprintRecord,
  StudyPlanPhase,
} from "@/lib/types";
import { fetchZhihuOfficialQuotas, getFilteredZhihuHotList } from "@/lib/zhihu-adapter";

interface PersistedBlueprintDossier {
  recommended_resources?: DomainResourceLink[];
  recommended_creators?: CreatorPlatformRec[];
  past_papers?: DomainResourceLink[];
  popular_apps?: PopularAppRec[];
  practical_advice?: DomainAdviceItem[];
  policy_rules?: PolicyThresholdItem[];
  past_experiences?: PastExperienceItem[];
  weekly_plan?: StudyPlanPhase[];
  viewpoint_collision?: {
    mainstream: string;
    contrarian: string;
    global_gap: string;
  };
  ai_provider?: string;
  is_live_ai?: boolean;
  live_sources_count?: number;
  generated_at?: string;
  history?: SavedBlueprintRecord[];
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
        orderBy: { createdAt: "desc" },
      },
      briefings: { orderBy: { createdAt: "desc" }, take: 30 },
      collisions: { orderBy: { createdAt: "desc" }, take: 15 },
      aiMessages: { orderBy: { createdAt: "desc" }, take: 16 },
      tokenLogs: { orderBy: { createdAt: "desc" }, take: 25 },
    },
  });

  if (!full) {
    return NextResponse.json({ ok: false, error: "USER_NOT_FOUND" }, { status: 404 });
  }

  const totalMinutesSaved = full.tokenLogs.reduce((s, l) => s + l.minutesSaved, 0);
  const totalNoiseFiltered = full.tokenLogs.reduce((s, l) => s + l.noiseFiltered, 0);
  const totalTokensUsed = full.tokenLogs.reduce((s, l) => s + l.inputTokens + l.outputTokens, 0);
  const actionsCompleted =
    full.briefings.filter((b) => b.actionDone).length +
    full.collisions.filter((c) => c.actionDone).length;

  const userKnowledge = resolveUserAuthoritativeResources({
    domainTrack: full.domainTrack,
    profession: full.profession,
    rawInput: full.rawInput,
    campaignTitles: full.campaigns.map((c) => c.title),
    radarTitles: full.radars.map((r) => r.title),
  });
  const userEnrichment = getDomainEnrichment(userKnowledge.primaryTrack, full.rawInput || full.profession);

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
            (/\.cn(?:\/|$)|chsi|neea|cskaoyan|icourse163|runchina|athletics|nowcoder|cifnews|gov\.cn|people\.com\.cn|zhihu|cnki|coros/i.test(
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

  const policyRules =
    persistedDossier?.policy_rules && persistedDossier.policy_rules.length > 0
      ? persistedDossier.policy_rules
      : userEnrichment.policyRules;

  const pastExperiences =
    persistedDossier?.past_experiences && persistedDossier.past_experiences.length > 0
      ? persistedDossier.past_experiences
      : userEnrichment.pastExperiences;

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

  const radarKeywords = full.radars.flatMap((r) => {
    try {
      return JSON.parse(r.keywordsJson || "[]") as string[];
    } catch {
      return [];
    }
  });

  // 并行加载：AI 模型探测 + 实时知乎热榜目标滤镜 + 免费官方额度查询 + 当天实时全球新闻日报！
  const [aiConfig, zhihuHot, zhihuQuotas, dailyDigest] = await Promise.all([
    toAiModelConfigDTOAsync(full),
    getFilteredZhihuHotList({
      profession: full.profession,
      subFocus: full.subFocus,
      rawInput: full.rawInput,
      radarKeywords,
      noiseFilters: JSON.parse(full.noiseFiltersJson || "[]"),
      likedTopics: JSON.parse(full.likedTopicsJson || "[]"),
      zhihuConfig: { token: full.zhihuApiToken, apiBase: full.zhihuApiBase },
    }),
    fetchZhihuOfficialQuotas({ token: full.zhihuApiToken, apiBase: full.zhihuApiBase }).catch(
      () => []
    ),
    getLiveTodayGlobalDigest({
      zhihuConfig: { token: full.zhihuApiToken, apiBase: full.zhihuApiBase },
    }).catch(() => ({
      date_key: new Date().toISOString().slice(0, 10),
      date_label: `${String(new Date().getMonth() + 1).padStart(2, "0")}.${String(
        new Date().getDate()
      ).padStart(2, "0")}`,
      fetched_at: new Date().toISOString(),
      live_count: 0,
      sources_active: [] as string[],
      items: [],
    })),
  ]);

  // 每天首次打开自动从当日实时新闻与高价值讨论中补齐 2 条「今日推荐了解」（按自然日去重，绝不重复轰炸）
  let briefingsList = [...full.briefings];
  const todayPickPrefix = `daily_pick:${dailyDigest.date_key}:`;
  const hasTodayPick = briefingsList.some((b) => (b.fingerprint || "").startsWith(todayPickPrefix));
  if (!hasTodayPick && dailyDigest.items.length > 0) {
    const domPick = dailyDigest.items.find((it) => it.region === "domestic");
    const glbPick = dailyDigest.items.find((it) => it.region === "global");
    const pickedNews = [domPick, glbPick].filter(
      (x): x is NonNullable<typeof x> => Boolean(x)
    );
    if (pickedNews.length > 0) {
      try {
        const createdRows = await Promise.all(
          pickedNews.map((item, idx) =>
            prisma.briefingItem.create({
              data: {
                id: `brf_${crypto.randomBytes(5).toString("hex")}`,
                userId: full.id,
                fingerprint: `${todayPickPrefix}${idx + 1}`,
                urgency: idx === 0 ? "high" : "trend",
                categoryLabel: `今日推荐 · ${item.city}`,
                title: item.title,
                factSummary: item.summary,
                whyForYou:
                  item.region === "global"
                    ? `今日国际一手前沿信号（${item.city} · ${item.country}），帮你同步海外最新动向拉开认知信息差。`
                    : `今日国内高关注产业/前沿动态（${item.city}），值得花 1 分钟了解背后趋势或发起圆桌深挖。`,
                actionItem: `了解今日热讯：${item.title.slice(0, 32)}${item.title.length > 32 ? "…" : ""}`,
                actionDone: false,
                sourceName: item.sourceTag,
                sourceUrl: item.url,
                searchProvider: "daily_live_pick",
              },
            })
          )
        );
        briefingsList = [...createdRows, ...briefingsList].slice(0, 30);
      } catch {
        // non-blocking if read-only or concurrent request already created today's pick
      }
    }
  }

  const effectiveZhihuToken = (
    full.zhihuApiToken ||
    process.env.ZHIHU_API_TOKEN ||
    process.env.ZHIHU_ACCESS_SECRET ||
    ""
  ).trim();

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
    zhihu_config: {
      mode: effectiveZhihuToken ? "zhihu_cli" : "live_public",
      has_token: Boolean(effectiveZhihuToken),
      masked_token: maskApiKey(effectiveZhihuToken),
      api_base: full.zhihuApiBase || process.env.ZHIHU_API_BASE || "https://developer.zhihu.com",
      hot_list_connected: zhihuHot.connected,
      quotas: zhihuQuotas,
    },
    zhihu_hot: zhihuHot,
    daily_digest: dailyDigest,
    collisions: full.collisions.map((c) => {
      let parsedRadar = undefined;
      if (c.radarJson) {
        try {
          parsedRadar = JSON.parse(c.radarJson);
        } catch {
          parsedRadar = undefined;
        }
      }
      let parsedRoundtable = undefined;
      if (c.roundtableJson) {
        try {
          const arr = JSON.parse(c.roundtableJson);
          if (Array.isArray(arr) && arr.length > 0) parsedRoundtable = arr;
        } catch {
          parsedRoundtable = undefined;
        }
      }
      let parsedAnalysis: {
        argument_graph?: unknown;
        fact_checks?: unknown;
        cross_lingual?: unknown;
        evidence_audit?: unknown;
      } | null = null;
      if (c.analysisJson) {
        try {
          parsedAnalysis = JSON.parse(c.analysisJson);
        } catch {
          parsedAnalysis = null;
        }
      }
      const parsedSources = JSON.parse(c.sourcesJson || "[]") as DomainResourceLink[];
      const computedAudit =
        parsedAnalysis?.evidence_audit ||
        computeEvidenceIntegrity({
          sources: parsedSources,
          argumentGraph: (parsedAnalysis?.argument_graph as ArgumentGraphNode[] | undefined) || [],
          factChecks: (parsedAnalysis?.fact_checks as FactCheckClaim[] | undefined) || [],
        });
      return {
        id: c.id,
        topic: c.topic,
        source_type: c.sourceType,
        consensus_pct: c.consensusPct,
        contrarian_pct: c.contrarianPct,
        split_label: c.splitLabel,
        mainstream_view: c.mainstreamView,
        contrarian_view: c.contrarianView,
        global_gap_view: c.globalGapView,
        insight_quote: c.insightQuote,
        action_item: c.actionItem,
        action_done: c.actionDone,
        blindspot_tag: c.blindspotTag,
        sources: parsedSources,
        radar_scores: parsedRadar,
        roundtable: parsedRoundtable,
        argument_graph: parsedAnalysis?.argument_graph,
        fact_checks: parsedAnalysis?.fact_checks,
        cross_lingual: parsedAnalysis?.cross_lingual,
        evidence_audit: computedAudit,
        zhihu_share_md: c.zhihuShareMd,
        provider: c.provider,
        is_live_ai: c.isLiveAi,
        created_at: c.createdAt.toISOString(),
      };
    }),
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
    saved_blueprints: Array.isArray(persistedDossier?.history) ? persistedDossier.history : [],
    authoritative_resources: authoritativeResources,
    recommended_creators: persistedDossier?.recommended_creators || [],
    past_papers: pastPapers,
    popular_apps: popularApps,
    practical_advice: practicalAdvice,
    policy_rules: policyRules,
    past_experiences: pastExperiences,
    viewpoint_collision: persistedDossier?.viewpoint_collision || null,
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
      const matchedBp = (persistedDossier?.history || []).find((item) => {
        const bp = item.blueprint;
        if (!bp) return false;
        const campTitles = (bp.campaigns || []).map((x) => x.title);
        return (
          campTitles.includes(c.title) ||
          (bp.sub_focus && c.title.includes(bp.sub_focus)) ||
          (bp.profession && c.title.includes(bp.profession))
        );
      })?.blueprint;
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
        sub_focus: matchedBp?.sub_focus || full.subFocus || knowledge.subFocusLabel,
        resources:
          matchedBp?.recommended_resources && matchedBp.recommended_resources.length > 0
            ? matchedBp.recommended_resources
            : knowledge.resources,
        weekly_plan:
          matchedBp?.weekly_plan && matchedBp.weekly_plan.length > 0
            ? matchedBp.weekly_plan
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
    briefings: briefingsList.map((b) => ({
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
      total_minutes_saved: totalMinutesSaved + zhihuHot.noise_filtered_count * 2,
      total_noise_filtered: totalNoiseFiltered + zhihuHot.noise_filtered_count,
      total_tokens_used: totalTokensUsed,
      collisions_count: full.collisions.length,
      actions_completed: actionsCompleted,
      bocha_configured: Boolean((process.env.BOCHA_API_KEY || "").trim()),
      cloud_llm_configured: Boolean(aiConfig.is_real_llm),
    },
  });

  return isNew ? attachSessionCookie(res, user.id) : res;
}
