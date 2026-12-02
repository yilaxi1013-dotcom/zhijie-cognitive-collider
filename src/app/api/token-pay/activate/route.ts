import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { getAlipayMode, isAlipayConfigured } from "@/lib/alipay/token-pay";
import { attachSessionCookie, getOrCreateSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { getPlanDef } from "@/lib/plans";
import type { PlanCode } from "@/lib/types";

// 支付宝 Token Pay 签约完成确认（仅 Demo 仿真模式允许前端直调；Live/Sandbox 生产模式严格走 RSA2 验签的 /notify & /return）
export async function POST(req: NextRequest) {
  if (isAlipayConfigured()) {
    return NextResponse.json(
      {
        ok: false,
        code: "PRODUCTION_MUST_USE_ALIPAY_CALLBACK",
        error: "生产/沙箱模式已启用支付宝 RSA2 验签保护，请通过支付宝官方收银台完成签约回跳。",
      },
      { status: 403 }
    );
  }

  const { user, isNew } = await getOrCreateSessionUser();
  const body = (await req.json().catch(() => ({}))) as {
    plan_code?: PlanCode;
    external_agreement_no?: string;
    out_trade_no?: string;
  };

  const planCode: PlanCode =
    body.plan_code === "chief_monthly" ? "chief_monthly" : "scout_weekly";
  const plan = getPlanDef(planCode);
  const mode = getAlipayMode();
  const now = new Date();
  const nextDeduct = new Date(now.getTime() + plan.period_days * 86400_000);
  const agreementNo = `2026TP${crypto.randomBytes(6).toString("hex").toUpperCase()}`;
  const outTradeNo =
    body.out_trade_no || `WOTRD${Date.now()}${crypto.randomBytes(2).toString("hex").toUpperCase()}`;

  await prisma.$transaction(async (tx) => {
    const existingCycle = await tx.billingCycle.findUnique({ where: { outTradeNo } });
    if (existingCycle) return;

    await tx.subscription.upsert({
      where: { userId: user.id },
      create: {
        id: `sub_${crypto.randomBytes(6).toString("hex")}`,
        userId: user.id,
        planCode,
        status: "ACTIVE",
        agreementNo,
        externalAgreementNo: body.external_agreement_no || `WOAGR_${Date.now()}`,
        alipayMode: mode,
        amountFen: plan.price_fen,
        periodDays: plan.period_days,
        tokenQuota: plan.token_quota,
        tokenUsed: 0,
        patrolCountCycle: 0,
        noiseFilteredCycle: 0,
        signedAt: now,
        nextDeductAt: nextDeduct,
        cancelledAt: null,
      },
      update: {
        planCode,
        status: "ACTIVE",
        agreementNo,
        externalAgreementNo: body.external_agreement_no || undefined,
        alipayMode: mode,
        amountFen: plan.price_fen,
        periodDays: plan.period_days,
        tokenQuota: plan.token_quota,
        tokenUsed: 0,
        patrolCountCycle: 0,
        noiseFilteredCycle: 0,
        signedAt: now,
        nextDeductAt: nextDeduct,
        cancelledAt: null,
      },
    });

    await tx.billingCycle.create({
      data: {
        id: `bc_${crypto.randomBytes(5).toString("hex")}`,
        userId: user.id,
        outTradeNo,
        agreementNo,
        planCode,
        planName: `${plan.name}（首期签约扣款）`,
        amountFen: plan.price_fen,
        status: "PAID",
        alipayTradeNo: `20261201ALIPAY${crypto.randomBytes(5).toString("hex").toUpperCase()}`,
        alipayMode: mode,
        periodLabel: `${now.toISOString().slice(0, 10)} ~ ${nextDeduct.toISOString().slice(0, 10)}`,
        paidAt: now,
      },
    });
  });

  const res = NextResponse.json({
    ok: true,
    agreement_no: agreementNo,
    plan_code: planCode,
    next_deduct_at: nextDeduct.toISOString(),
    message: `支付宝 Token Pay 签约成功！「${plan.name}」已满电激活（${plan.token_quota.toLocaleString()} Token 电量）`,
  });
  return isNew ? attachSessionCookie(res, user.id) : res;
}
