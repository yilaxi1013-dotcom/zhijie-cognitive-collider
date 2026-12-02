import { NextRequest, NextResponse } from "next/server";
import { getOrCreateSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { user } = await getOrCreateSessionUser();
  const { id } = await context.params;
  const item = await prisma.briefingItem.findFirst({ where: { id, userId: user.id } });
  if (!item) return NextResponse.json({ ok: false, error: "未找到该条简报" }, { status: 404 });

  const body = (await req.json().catch(() => ({}))) as {
    action_done?: boolean;
    feedback?: -1 | 0 | 1;
  };

  const data: { actionDone?: boolean; feedback?: number } = {};
  if (typeof body.action_done === "boolean") data.actionDone = body.action_done;
  if (body.feedback === -1 || body.feedback === 0 || body.feedback === 1) {
    data.feedback = body.feedback;
    const liked = new Set<string>(JSON.parse(user.likedTopicsJson || "[]") as string[]);
    const muted = new Set<string>(JSON.parse(user.mutedTopicsJson || "[]") as string[]);
    const tag = item.categoryLabel || item.title.slice(0, 8);
    if (body.feedback === 1) {
      liked.add(tag);
      muted.delete(tag);
    } else if (body.feedback === -1) {
      muted.add(tag);
      liked.delete(tag);
    }
    await prisma.user.update({
      where: { id: user.id },
      data: {
        likedTopicsJson: JSON.stringify(Array.from(liked).slice(-12)),
        mutedTopicsJson: JSON.stringify(Array.from(muted).slice(-12)),
      },
    });
  }

  const updated = await prisma.briefingItem.update({ where: { id: item.id }, data });
  return NextResponse.json({
    ok: true,
    id: updated.id,
    action_done: updated.actionDone,
    feedback: updated.feedback,
  });
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { user } = await getOrCreateSessionUser();
  const { id } = await context.params;
  const deleted = await prisma.briefingItem.deleteMany({ where: { id, userId: user.id } });
  if (deleted.count === 0) {
    return NextResponse.json({ ok: false, error: "未找到该条简报" }, { status: 404 });
  }
  return NextResponse.json({ ok: true });
}
