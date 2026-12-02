import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { attachSessionCookie, getOrCreateSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/db";

/**
 * 便捷快捷功能：在首页「今日行动」直接添加一条个人今日微行动，支持同步打卡闭环
 */
export async function POST(req: NextRequest) {
  const { user, isNew } = await getOrCreateSessionUser();
  const body = (await req.json().catch(() => ({}))) as {
    action_item?: string;
    category_label?: string;
    urgent?: boolean;
  };

  const text = (body.action_item || "").trim();
  if (text.length < 2) {
    return NextResponse.json({ ok: false, error: "请先输入一条具体的今日行动" }, { status: 400 });
  }

  const row = await prisma.briefingItem.create({
    data: {
      id: `br_${crypto.randomBytes(5).toString("hex")}`,
      userId: user.id,
      fingerprint: `self_${Date.now()}_${crypto.randomBytes(2).toString("hex")}`,
      urgency: body.urgent ? "red_alert" : "high",
      categoryLabel: (body.category_label || "个人待办").slice(0, 8),
      title: text.slice(0, 28),
      factSummary: `你于今日手动加入的核心微行动：${text}`,
      whyForYou: `与你当前「${user.subFocus || user.profession || "核心目标"}」节奏保持同步，完成后直接勾选累计今日执行力。`,
      actionItem: text.slice(0, 140),
      actionDone: false,
      sourceName: "黑豹行动清单",
      sourceUrl: "",
      searchProvider: "local_intel",
    },
  });

  const res = NextResponse.json({ ok: true, id: row.id });
  return isNew ? attachSessionCookie(res, user.id) : res;
}
