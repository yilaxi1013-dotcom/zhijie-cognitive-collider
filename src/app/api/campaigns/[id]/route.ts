import { NextRequest, NextResponse } from "next/server";
import { getOrCreateSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { user } = await getOrCreateSessionUser();
  const { id } = await context.params;
  const camp = await prisma.campaign.findFirst({ where: { id, userId: user.id } });
  if (!camp) return NextResponse.json({ ok: false, error: "未找到该长期战役" }, { status: 404 });

  const body = (await req.json().catch(() => ({}))) as {
    title?: string;
    target_date?: string;
    current_focus?: string;
  };

  const data: { title?: string; targetDate?: Date; currentFocus?: string } = {};
  if (body.title?.trim()) data.title = body.title.trim().slice(0, 60);
  if (body.current_focus?.trim()) data.currentFocus = body.current_focus.trim().slice(0, 120);
  if (body.target_date) {
    const parsed = new Date(`${body.target_date}T23:59:59+08:00`);
    if (!Number.isNaN(parsed.getTime())) data.targetDate = parsed;
  }

  const updated = await prisma.campaign.update({ where: { id: camp.id }, data });
  return NextResponse.json({ ok: true, campaign: updated });
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { user } = await getOrCreateSessionUser();
  const { id } = await context.params;
  const deleted = await prisma.campaign.deleteMany({ where: { id, userId: user.id } });
  if (deleted.count === 0) {
    return NextResponse.json({ ok: false, error: "未找到该长期战役" }, { status: 404 });
  }
  return NextResponse.json({ ok: true, message: "战役已归档移除" });
}
