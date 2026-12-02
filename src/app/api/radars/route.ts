import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { attachSessionCookie, getOrCreateSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { getPlanDef } from "@/lib/plans";
import { isSafeExternalUrl } from "@/lib/url-guard";

export async function POST(req: NextRequest) {
  const { user, isNew } = await getOrCreateSessionUser();
  const body = (await req.json().catch(() => ({}))) as {
    action?: "create" | "toggle" | "delete";
    radar_id?: string;
    enabled?: boolean;
    title?: string;
    keywords?: string[];
    why_it_matters?: string;
    target_url?: string;
  };

  const plan = getPlanDef(user.subscription?.status === "ACTIVE" ? user.subscription.planCode : "free");

  if (body.action === "toggle" && body.radar_id) {
    const r = await prisma.radar.findFirst({ where: { id: body.radar_id, userId: user.id } });
    if (!r) return NextResponse.json({ ok: false, error: "雷达不存在" }, { status: 404 });
    const nextEnabled = body.enabled ?? !r.enabled;
    if (nextEnabled && !r.enabled) {
      const activeCount = await prisma.radar.count({ where: { userId: user.id, enabled: true } });
      if (activeCount >= plan.max_radars) {
        return NextResponse.json(
          {
            ok: false,
            code: "RADAR_LIMIT_REACHED",
            error: `当前「${plan.name}」最多开启 ${plan.max_radars} 条活跃雷达，升级黑豹通行证即可扩容！`,
          },
          { status: 402 }
        );
      }
    }
    const updated = await prisma.radar.update({
      where: { id: r.id },
      data: { enabled: nextEnabled },
    });
    const res = NextResponse.json({ ok: true, radar: updated });
    return isNew ? attachSessionCookie(res, user.id) : res;
  }

  if (body.action === "delete" && body.radar_id) {
    await prisma.radar.deleteMany({ where: { id: body.radar_id, userId: user.id } });
    const res = NextResponse.json({ ok: true });
    return isNew ? attachSessionCookie(res, user.id) : res;
  }

  const title = (body.title || "").trim();
  if (!title) return NextResponse.json({ ok: false, error: "请输入雷达名称" }, { status: 400 });

  let safeUrl = "";
  if (body.target_url && body.target_url.trim()) {
    const check = isSafeExternalUrl(body.target_url);
    if (!check.ok) {
      return NextResponse.json({ ok: false, error: check.reason || "无效的目标网址" }, { status: 400 });
    }
    safeUrl = check.normalized || body.target_url.trim();
  }

  const existing = await prisma.radar.count({ where: { userId: user.id, enabled: true } });
  if (existing >= plan.max_radars) {
    return NextResponse.json(
      {
        ok: false,
        code: "RADAR_LIMIT_REACHED",
        error: `当前「${plan.name}」最多开启 ${plan.max_radars} 条活跃雷达，升级支付宝 Token Pay 连续订阅即可扩容！`,
      },
      { status: 402 }
    );
  }

  const created = await prisma.radar.create({
    data: {
      id: `rd_${crypto.randomBytes(5).toString("hex")}`,
      userId: user.id,
      title: title.slice(0, 48),
      category: "custom",
      keywordsJson: JSON.stringify(body.keywords?.length ? body.keywords.slice(0, 5) : [title]),
      whyItMatters: (body.why_it_matters || "用户自定义精准追踪雷达").slice(0, 120),
      targetUrl: safeUrl.slice(0, 400),
      frequency: "daily",
      enabled: true,
    },
  });
  const res = NextResponse.json({ ok: true, radar: created });
  return isNew ? attachSessionCookie(res, user.id) : res;
}
