import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { getOrCreateSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { user } = await getOrCreateSessionUser();
  const { id } = await context.params;
  const campaign = await prisma.campaign.findFirst({ where: { id, userId: user.id } });
  if (!campaign) return NextResponse.json({ ok: false, error: "未找到该长期战役" }, { status: 404 });

  const body = (await req.json().catch(() => ({}))) as {
    milestone_id?: string;
    completed?: boolean;
    new_title?: string;
    new_due_date?: string;
    new_alert_level?: "critical" | "high" | "normal";
    new_note?: string;
  };

  if (body.milestone_id && typeof body.completed === "boolean") {
    const ms = await prisma.campaignMilestone.findFirst({
      where: { id: body.milestone_id, campaignId: campaign.id },
    });
    if (!ms) return NextResponse.json({ ok: false, error: "未找到该里程碑" }, { status: 404 });
    const updated = await prisma.campaignMilestone.update({
      where: { id: ms.id },
      data: { completed: body.completed },
    });
    return NextResponse.json({ ok: true, milestone: updated });
  }

  if (body.new_title?.trim()) {
    const due = body.new_due_date
      ? new Date(`${body.new_due_date}T23:59:59+08:00`)
      : campaign.targetDate;
    const created = await prisma.campaignMilestone.create({
      data: {
        id: `ms_${crypto.randomBytes(5).toString("hex")}`,
        campaignId: campaign.id,
        title: body.new_title.trim().slice(0, 60),
        dueDate: Number.isNaN(due.getTime()) ? campaign.targetDate : due,
        alertLevel: body.new_alert_level || "high",
        note: (body.new_note || "").slice(0, 120),
      },
    });
    return NextResponse.json({ ok: true, milestone: created });
  }

  return NextResponse.json({ ok: false, error: "无效的节点操作参数" }, { status: 400 });
}
