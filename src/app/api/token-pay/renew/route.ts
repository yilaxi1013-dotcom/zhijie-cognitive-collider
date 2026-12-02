import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { executeAlipayCycleDeduct, getAlipayMode } from "@/lib/alipay/token-pay";
import { getOrCreateSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { getPlanDef } from "@/lib/plans";

// 周期自动续费扣款接口（live/sandbox 调真实 alipay.trade.pay 凭协议代扣，demo 走完整仿真闭环）
export async function POST() {
  const { user } = await getOrCreateSessionUser();
  const sub = user.subscription;
  if (!sub || sub.status !== "ACTIVE" || sub.planCode === "free") {
    return NextResponse.json(
      { ok: false, error: "当前无生效中的连续订阅协议，请先签约轻骑兵周卡或总参谋月卡。" },
      { status: 400 }
    );
  }

  const plan = getPlanDef(sub.planCode);
  const baseDate = sub.nextDeductAt && sub.nextDeductAt > new Date() ? sub.nextDeductAt : new Date();
  const nextCycleEnd = new Date(baseDate.getTime() + plan.period_days * 86400_000);
  const outTradeNo = `PNREN${Date.now()}${crypto.randomBytes(3).toString("hex").toUpperCase()}`;

  const deduct = await executeAlipayCycleDeduct({
    agreementNo: sub.agreementNo || "",
    outTradeNo,
    amountFen: plan.price_fen,
    subject: `黑豹 PANTHER · ${plan.name}周期自动续费`,
  });

  if (!deduct.ok) {
    return NextResponse.json(
      { ok: false, error: `支付宝续期扣款未成功：${deduct.message}` },
      { status: 502 }
    );
  }

  await prisma.$transaction([
    prisma.subscription.update({
      where: { id: sub.id },
      data: {
        tokenQuota: plan.token_quota,
        tokenUsed: 0,
        patrolCountCycle: 0,
        noiseFilteredCycle: 0,
        nextDeductAt: nextCycleEnd,
      },
    }),
    prisma.billingCycle.create({
      data: {
        id: `bc_${crypto.randomBytes(5).toString("hex")}`,
        userId: user.id,
        outTradeNo,
        agreementNo: sub.agreementNo,
        planCode: sub.planCode,
        planName: `${plan.name}（Token Pay 周期续期）`,
        amountFen: plan.price_fen,
        status: "PAID",
        alipayTradeNo: deduct.tradeNo,
        alipayMode: getAlipayMode(),
        periodLabel: `${baseDate.toISOString().slice(0, 10)} ~ ${nextCycleEnd.toISOString().slice(0, 10)}`,
        paidAt: new Date(),
      },
    }),
  ]);

  return NextResponse.json({
    ok: true,
    next_deduct_at: nextCycleEnd.toISOString(),
    trade_no: deduct.tradeNo,
    mode: deduct.mode,
    message: `已完成新一期 Token Pay 自动续期扣款（¥${(plan.price_fen / 100).toFixed(2)}），AI 巡检电量已回满至 ${plan.token_quota.toLocaleString()} Tokens！`,
  });
}
