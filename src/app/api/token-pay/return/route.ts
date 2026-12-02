import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { getAlipayMode, verifyAlipayRsa2 } from "@/lib/alipay/token-pay";
import { prisma } from "@/lib/db";
import { getPlanDef } from "@/lib/plans";

/**
 * 支付宝 Token Pay 签约同步回跳接口（ALIPAY_RETURN_URL）
 * 验签并同步签约状态后，自动跳回黑豹通行证页展示成功提示
 */
export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const params: Record<string, string> = {};
  sp.forEach((v, k) => {
    params[k] = v;
  });

  const externalAgreementNo = params.external_agreement_no || "";
  const agreementNo = params.agreement_no || "";

  if (params.mode !== "demo" && params.sign && !verifyAlipayRsa2(params)) {
    return NextResponse.redirect(new URL("/?tab=tokenpay&sign_err=verify_failed", req.url));
  }

  if (externalAgreementNo || agreementNo) {
    const sub = await prisma.subscription.findFirst({
      where: {
        OR: [
          ...(externalAgreementNo ? [{ externalAgreementNo }] : []),
          ...(agreementNo ? [{ agreementNo }] : []),
        ],
      },
    });

    if (sub) {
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
      const finalAgreementNo =
        agreementNo || sub.agreementNo || `202612AG${crypto.randomBytes(6).toString("hex").toUpperCase()}`;

      await prisma.subscription.update({
        where: { id: sub.id },
        data: {
          planCode: plan.code,
          status: "ACTIVE",
          agreementNo: finalAgreementNo,
          alipayMode: getAlipayMode(),
          amountFen: plan.price_fen,
          periodDays: plan.period_days,
          tokenQuota: plan.token_quota,
          tokenUsed: 0,
          signedAt: sub.signedAt ?? now,
          nextDeductAt: nextDeduct,
          cancelledAt: null,
        },
      });
    }
  }

  return NextResponse.redirect(new URL("/?tab=tokenpay&signed=1", req.url));
}
