import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { attachSessionCookie, getOrCreateSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { buildDomainPack } from "@/lib/domain-knowledge";
import { runPatrolForUser } from "@/lib/patrol-service";
import type { BlueprintCampaignDraft, BlueprintRadarDraft } from "@/lib/types";

export async function POST(req: NextRequest) {
  const { user, isNew } = await getOrCreateSessionUser();
  const body = (await req.json().catch(() => ({}))) as {
    domain_track?: string;
    sub_focus?: string;
    campaign?: BlueprintCampaignDraft;
    radars?: BlueprintRadarDraft[];
  };

  const trackId = (body.domain_track || "").trim();
  const pack = trackId ? buildDomainPack(trackId) : null;

  const campaign = body.campaign ?? pack?.campaign;
  const radars =
    Array.isArray(body.radars) && body.radars.length > 0
      ? body.radars
      : pack?.radars ?? [];

  if (!campaign) {
    return NextResponse.json({ ok: false, error: "缺少可采纳的方案内容" }, { status: 400 });
  }

  const parsedTarget = new Date(`${campaign.target_date}T23:59:59+08:00`);
  const safeTarget = Number.isNaN(parsedTarget.getTime())
    ? new Date(Date.now() + 45 * 86400_000)
    : parsedTarget;

  await prisma.$transaction(async (tx) => {
    await tx.user.update({
      where: { id: user.id },
      data: {
        domainTrack: trackId || user.domainTrack,
        subFocus: (body.sub_focus || pack?.subFocusLabel || user.subFocus).slice(0, 60),
        profession: user.profession || pack?.profession || "知界探索者",
        onboardingDone: true,
      },
    });

    // 创建或去重激活该战役
    const existingCamp = await tx.campaign.findFirst({
      where: { userId: user.id, title: campaign.title.slice(0, 60), active: true },
    });

    if (!existingCamp) {
      await tx.campaign.create({
        data: {
          id: `cp_${crypto.randomBytes(5).toString("hex")}`,
          userId: user.id,
          title: campaign.title.slice(0, 60),
          category: campaign.category || "exam",
          targetDate: safeTarget,
          goalSummary: (campaign.goal_summary || "").slice(0, 180),
          currentFocus: (campaign.current_focus || "").slice(0, 120),
          milestones: {
            create: (campaign.milestones || []).slice(0, 6).map((m) => {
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

    // 补充写入对应权威官网雷达（避免重复标题）
    const existingRadars = await tx.radar.findMany({
      where: { userId: user.id },
      select: { title: true },
    });
    const existingTitles = new Set(existingRadars.map((r) => r.title));

    for (const r of radars.slice(0, 3)) {
      const cleanTitle = r.title.slice(0, 48);
      if (existingTitles.has(cleanTitle)) continue;
      existingTitles.add(cleanTitle);
      await tx.radar.create({
        data: {
          id: `rd_${crypto.randomBytes(5).toString("hex")}`,
          userId: user.id,
          title: cleanTitle,
          category: r.category || "exam",
          keywordsJson: JSON.stringify(r.keywords || []),
          whyItMatters: r.why_it_matters || "",
          targetUrl: r.target_url || "",
          frequency: r.frequency === "hourly" ? "hourly" : "daily",
          enabled: true,
        },
      });
    }
  });

  // 立刻执行一轮定向巡检，把最新赛事/考试情报和权威网址推送至首页晨报！
  try {
    await runPatrolForUser(user.id, { triggerPush: false });
  } catch {
    // ignore quota error during adopt
  }

  const res = NextResponse.json({
    ok: true,
    message: `已采纳「${campaign.title}」，权威官网与专属雷达已同步上线！`,
  });
  return isNew ? attachSessionCookie(res, user.id) : res;
}
