import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { attachSessionCookie, getOrCreateSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { runPatrolForUser } from "@/lib/patrol-service";
import { generateHabitAwareQuoteWithAi } from "@/lib/quotes-engine";
import type { BlueprintDraft, SavedBlueprintRecord } from "@/lib/types";

export async function POST(req: NextRequest) {
  const { user, isNew } = await getOrCreateSessionUser();
  const body = (await req.json().catch(() => ({}))) as {
    raw_input?: string;
    blueprint?: BlueprintDraft;
  };
  const bp = body.blueprint;
  if (!bp || !Array.isArray(bp.radars)) {
    return NextResponse.json({ ok: false, error: "缺少已确认的定制方案数据" }, { status: 400 });
  }

  // 保留历史已保存方案列表（确认新方案时绝不丢失以往方案）
  let existingHistory: SavedBlueprintRecord[] = [];
  if (user.blueprintDossierJson) {
    try {
      const parsed = JSON.parse(user.blueprintDossierJson) as {
        history?: SavedBlueprintRecord[];
      };
      if (Array.isArray(parsed.history)) {
        existingHistory = parsed.history;
      }
    } catch {
      existingHistory = [];
    }
  }
  const nowIso = new Date().toISOString();
  const cleanRaw = (body.raw_input || user.rawInput || bp.sub_focus || bp.profession || "").trim();
  const alreadySaved = existingHistory.some(
    (item) =>
      item.blueprint?.profession === bp.profession &&
      (item.blueprint?.sub_focus || "") === (bp.sub_focus || "")
  );
  const nextHistory = alreadySaved
    ? existingHistory.map((item) =>
        item.blueprint?.profession === bp.profession &&
        (item.blueprint?.sub_focus || "") === (bp.sub_focus || "")
          ? { ...item, blueprint: bp }
          : item
      )
    : [
        {
          id: `bp_${crypto.randomBytes(5).toString("hex")}`,
          raw_input: cleanRaw.slice(0, 400),
          created_at: nowIso,
          blueprint: bp,
        },
        ...existingHistory,
      ].slice(0, 15);

  const dossierPayload = {
    recommended_resources: (bp.recommended_resources || []).slice(0, 6),
    recommended_creators: (bp.recommended_creators || []).slice(0, 6),
    past_papers: (bp.past_papers || []).slice(0, 4),
    popular_apps: (bp.popular_apps || []).slice(0, 5),
    practical_advice: (bp.practical_advice || []).slice(0, 5),
    policy_rules: (bp.policy_rules || []).slice(0, 5),
    past_experiences: (bp.past_experiences || []).slice(0, 4),
    weekly_plan: (bp.weekly_plan || []).slice(0, 4),
    viewpoint_collision: bp.viewpoint_collision || null,
    ai_provider: bp.ai_provider || "ZhiJie-Cloud-Fallback",
    is_live_ai: Boolean(bp.is_live_ai),
    live_sources_count: bp.live_sources_count ?? 0,
    generated_at: nowIso,
    history: nextHistory,
  };

  await prisma.$transaction(async (tx) => {
    await tx.user.update({
      where: { id: user.id },
      data: {
        nickname: (bp.nickname || "知界探索者").slice(0, 20),
        profession: (bp.profession || "知识探索者").slice(0, 40),
        domainTrack: (bp.domain_track || "").slice(0, 40),
        subFocus: (bp.sub_focus || "").slice(0, 60),
        rawInput: cleanRaw.slice(0, 800),
        summaryBio: (bp.summary_bio || "").slice(0, 200),
        coachTone: bp.coach_tone || "calm_strategist",
        pushSchedule: bp.push_schedule || "08:00",
        noiseFiltersJson: JSON.stringify((bp.noise_filters || []).slice(0, 12)),
        blueprintDossierJson: JSON.stringify(dossierPayload),
        dailyQuoteJson: "",
        onboardingDone: true,
      },
    });

    // 合并写入雷达（按标题去重，绝不误删用户自己添加的直连追踪雷达）
    const existingRadars = await tx.radar.findMany({
      where: { userId: user.id },
      select: { id: true, title: true },
    });
    const radarByTitle = new Map(existingRadars.map((r) => [r.title, r.id]));
    for (const r of bp.radars.slice(0, 8)) {
      const cleanTitle = r.title.slice(0, 48);
      const existId = radarByTitle.get(cleanTitle);
      if (existId) {
        await tx.radar.update({
          where: { id: existId },
          data: {
            enabled: r.enabled !== false,
            keywordsJson: JSON.stringify(r.keywords || []),
            whyItMatters: r.why_it_matters || "",
            targetUrl: r.target_url || "",
          },
        });
      } else {
        radarByTitle.set(cleanTitle, "new");
        await tx.radar.create({
          data: {
            id: `rd_${crypto.randomBytes(5).toString("hex")}`,
            userId: user.id,
            title: cleanTitle,
            category: r.category || "industry",
            keywordsJson: JSON.stringify(r.keywords || []),
            whyItMatters: r.why_it_matters || "",
            targetUrl: r.target_url || "",
            frequency: r.frequency === "hourly" ? "hourly" : "daily",
            enabled: r.enabled !== false,
          },
        });
      }
    }

    // 追加保存计划（同名去重更新，绝不清空历史计划！）
    if (Array.isArray(bp.campaigns) && bp.campaigns.length > 0) {
      for (const c of bp.campaigns.slice(0, 3)) {
        const cleanTitle = c.title.slice(0, 60);
        const parsedTarget = new Date(`${c.target_date}T23:59:59+08:00`);
        const safeTarget = Number.isNaN(parsedTarget.getTime())
          ? new Date(Date.now() + 30 * 86400_000)
          : parsedTarget;
        const existingCamp = await tx.campaign.findFirst({
          where: { userId: user.id, title: cleanTitle, active: true },
        });
        if (existingCamp) {
          await tx.campaign.update({
            where: { id: existingCamp.id },
            data: {
              targetDate: safeTarget,
              goalSummary: c.goal_summary || existingCamp.goalSummary,
              currentFocus: c.current_focus || existingCamp.currentFocus,
            },
          });
        } else {
          const campId = `cp_${crypto.randomBytes(5).toString("hex")}`;
          await tx.campaign.create({
            data: {
              id: campId,
              userId: user.id,
              title: cleanTitle,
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
    }

    // 若定制方案自带观点对撞预览，去重后沉淀为「认知对撞卡」
    if (bp.viewpoint_collision?.mainstream && bp.viewpoint_collision?.contrarian) {
      const topic = `${bp.sub_focus || bp.profession}：主流方法 vs 知乎亲历者反共识避坑`.slice(0, 80);
      const existingCol = await tx.collisionCard.findFirst({
        where: { userId: user.id, topic },
      });
      if (!existingCol) {
        const shareMd = [
          `# 【知界 · 认知对撞】${topic}`,
          ``,
          `- **主流共识**：${bp.viewpoint_collision.mainstream}`,
          `- **知乎反共识避坑**：${bp.viewpoint_collision.contrarian}`,
          `- **国际一手对照**：${bp.viewpoint_collision.global_gap}`,
          ``,
          `*由「知界 · 认知对撞机」（知乎黑客松 S3）实时生成*`,
        ].join("\n");

        await tx.collisionCard.create({
          data: {
            id: `col_${crypto.randomBytes(5).toString("hex")}`,
            userId: user.id,
            topic,
            sourceType: "blueprint",
            consensusPct: 54,
            contrarianPct: 46,
            splitLabel: "实操避坑 · 拆穿盲区",
            mainstreamView: bp.viewpoint_collision.mainstream,
            contrarianView: bp.viewpoint_collision.contrarian,
            globalGapView: bp.viewpoint_collision.global_gap,
            insightQuote:
              bp.practical_advice?.[0]?.title || "把主流方案与一线踩坑记录对照看，少走半年弯路。",
            actionItem:
              bp.weekly_plan?.[0]?.deliverable || "打开宝典核对首周核心动作并完成今日 1 次打卡。",
            blindspotTag: bp.practical_advice?.[0]?.tag || "认知破局",
            sourcesJson: JSON.stringify((bp.recommended_resources || []).slice(0, 4)),
            zhihuShareMd: shareMd,
            provider: bp.ai_provider || "zhihu:zhida-fast-1p5",
            isLiveAi: Boolean(bp.is_live_ai),
          },
        });
      }
    }
  });

  const [firstPatrol, freshQuote] = await Promise.all([
    runPatrolForUser(user.id, { triggerPush: false }).catch(() => null),
    generateHabitAwareQuoteWithAi({
      domainTrack: bp.domain_track || "",
      profession: bp.profession || "",
      subFocus: bp.sub_focus || "",
      nickname: bp.nickname || "知界探索者",
      coachTone: bp.coach_tone || "calm_strategist",
      llmConfig: {
        provider: user.aiProvider,
        modelName: user.aiModelName,
        baseUrl: user.aiBaseUrl,
        apiKey: user.aiApiKey,
        zhihuToken: user.zhihuApiToken,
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
