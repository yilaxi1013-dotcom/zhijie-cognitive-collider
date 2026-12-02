import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { verifyAlipayRsa2 } from "@/lib/alipay/token-pay";
import { prisma } from "@/lib/db";
import { getPlanDef } from "@/lib/plans";

// 支付宝 Token Pay 生产异步通知回调（协议签约 + 周期扣款成功 + 解约通知，带 RSA2 验签与幂等保护）
export async function POST(req: NextRequest) {
  const text = await req.text();
  const params: Record<string, string> = {};
  const sp = new URLSearchParams(text);
  sp.forEach((v, k) => {
    params[k] = v;
  });

  if (!verifyAlipayRsa2(params)) {
    return new NextResponse("failure", { status: 400 });
  }

  const externalAgreementNo = params.external_agreement_no || "";
  const agreementNo = params.agreement_no || "";
  const status = params.status || params.trade_status || "";

  if (!externalAgreementNo && !agreementNo) {
    return new NextResponse("success");
  }

  const sub = await prisma.subscription.findFirst({
    where: {
      OR: [
        ...(externalAgreementNo ? [{ externalAgreementNo }] : []),
        ...(agreementNo ? [{ agreementNo }] : []),
      ],
    },
  });

  if (sub) {
    if (status === "UNSIGN") {
      await prisma.subscription.update({
        where: { id: sub.id },
        data: { status: "CANCELLED", cancelledAt: new Date(), nextDeductAt: null },
      });
    } else if (status === "NORMAL" || status === "TRADE_SUCCESS") {
      const resolvedCode = externalAgreementNo.startsWith("PN_M_")
        ? "chief_monthly"
        : externalAgreementNo.startsWith("PN_W_")
        ? "scout_weekly"
        : sub.planCode === "free"
        ? "scout_weekly"
        : sub.planCode;
      const plan = getPlanDef(resolvedCode);
      const now = new Date();
      const nextDeduct = new Date(now.getTime() + plan.period_days * 86400_000);
      await prisma.subscription.update({
        where: { id: sub.id },
        data: {
          planCode: plan.code,
          status: "ACTIVE",
          agreementNo: agreementNo || sub.agreementNo,
          amountFen: plan.price_fen,
          periodDays: plan.period_days,
          tokenQuota: plan.token_quota,
          tokenUsed: 0,
          signedAt: sub.signedAt ?? now,
          nextDeductAt: nextDeduct,
          cancelledAt: null,
        },
      });
      if (params.out_trade_no) {
        const exists = await prisma.billingCycle.findUnique({
          where: { outTradeNo: params.out_trade_no },
        });
        if (!exists) {
          await prisma.billingCycle.create({
            data: {
              id: `bc_${crypto.randomBytes(5).toString("hex")}`,
              userId: sub.userId,
              outTradeNo: params.out_trade_no,
              agreementNo: agreementNo || sub.agreementNo,
              planCode: plan.code,
              planName: `${plan.name}（支付宝回调入账）`,
              amountFen: plan.price_fen,
              status: "PAID",
              alipayTradeNo: params.trade_no || null,
              alipayMode: sub.alipayMode,
              periodLabel: `${now.toISOString().slice(0, 10)} ~ ${nextDeduct.toISOString().slice(0, 10)}`,
              paidAt: now,
            },
          });
        }
      }
    }
  }

  return new NextResponse("success");
}
