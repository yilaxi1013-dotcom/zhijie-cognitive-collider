import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { getOrCreateSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { buildDomainPack, detectDomainTrack } from "@/lib/domain-knowledge";
import { getPlanDef } from "@/lib/plans";

export async function POST(req: NextRequest) {
  const { user } = await getOrCreateSessionUser();
  const body = (await req.json().catch(() => ({}))) as {
    title?: string;
    category?: "exam" | "competition" | "job" | "project";
    target_date?: string;
    goal_summary?: string;
    current_focus?: string;
  };

  const title = (body.title || "").trim();
  if (title.length < 2) {
    return NextResponse.json(
      { ok: false, error: "请输入战役名称（如：雅思 7.5 / 10公里精英赛 / 短跑 100m / 考研 408）" },
      { status: 400 }
    );
  }

  const sub = user.subscription;
  const plan = getPlanDef(sub?.status === "ACTIVE" ? sub.planCode : "free");
  const currentCount = await prisma.campaign.count({ where: { userId: user.id, active: true } });
  if (currentCount >= plan.max_campaigns) {
    return NextResponse.json(
      {
        ok: false,
        code: "CAMPAIGN_LIMIT_REACHED",
        error: `当前「${plan.name}」最多并行 ${plan.max_campaigns} 个长期战役，升级支付宝 Token Pay 连续周卡/月卡即可并行多场战役！`,
      },
      { status: 402 }
    );
  }

  const targetDate = body.target_date
    ? new Date(`${body.target_date}T23:59:59+08:00`)
    : new Date(Date.now() + 45 * 86400_000);
  const safeTarget = Number.isNaN(targetDate.getTime())
    ? new Date(Date.now() + 45 * 86400_000)
    : targetDate;

  const spanMs = Math.max(3 * 86400_000, safeTarget.getTime() - Date.now());
  const atRatio = (r: number) => new Date(Date.now() + spanMs * r);

  // 智能匹配细分领域里程碑（例如创建「10公里精英赛」或「短跑100米」或「雅思7.5」，直接生成对应专业时间轴！）
  const detectedTrack = detectDomainTrack(title, "");
  const domainPack = detectedTrack && detectedTrack !== "general_pro"
    ? buildDomainPack(detectedTrack, title)
    : null;

  const milestoneData = domainPack
    ? domainPack.campaign.milestones.slice(0, 4).map((m, idx, arr) => ({
        id: `ms_${crypto.randomBytes(5).toString("hex")}`,
        title: m.title.slice(0, 60),
        dueDate: idx === arr.length - 1 ? safeTarget : atRatio((idx + 1) / (arr.length + 0.3)),
        alertLevel: m.alert_level,
        note: m.note,
      }))
    : [
        {
          id: `ms_${crypto.randomBytes(5).toString("hex")}`,
          title: "官方报名与规则细则锁定",
          dueDate: atRatio(0.2),
          alertLevel: "critical",
          note: "确认资格条件、截止日期与官方材料清单",
        },
        {
          id: `ms_${crypto.randomBytes(5).toString("hex")}`,
          title: "核心能力/阶段中检复盘",
          dueDate: atRatio(0.55),
          alertLevel: "high",
          note: "复盘薄弱项并把卡点写入每日复盘本",
        },
        {
          id: `ms_${crypto.randomBytes(5).toString("hex")}`,
          title: "全真模拟与终极避坑清单核对",
          dueDate: atRatio(0.85),
          alertLevel: "high",
          note: "提前演练节奏分配与赛前/考前状态调整",
        },
        {
          id: `ms_${crypto.randomBytes(5).toString("hex")}`,
          title: `${title} 终极截止日`,
          dueDate: safeTarget,
          alertLevel: "critical",
          note: "最后冲刺，开启静音防焦虑模式",
        },
      ];

  const created = await prisma.campaign.create({
    data: {
      id: `cp_${crypto.randomBytes(5).toString("hex")}`,
      userId: user.id,
      title: title.slice(0, 60),
      category: body.category || domainPack?.campaign.category || "exam",
      targetDate: safeTarget,
      goalSummary: (
        body.goal_summary ||
        domainPack?.campaign.goal_summary ||
        `围绕「${title}」全程死盯节点并每日推进微行动`
      ).slice(0, 180),
      currentFocus: (
        body.current_focus ||
        domainPack?.campaign.current_focus ||
        "拆解核心考点/评分标准，稳扎稳打每日复盘"
      ).slice(0, 120),
      milestones: {
        create: milestoneData,
      },
    },
    include: { milestones: true },
  });

  return NextResponse.json({ ok: true, campaign: created });
}
