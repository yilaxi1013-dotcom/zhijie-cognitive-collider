import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { buildTokenPaySignSession } from "@/lib/alipay/token-pay";
import { attachSessionCookie, getOrCreateSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { getPlanDef } from "@/lib/plans";
import type { PlanCode } from "@/lib/types";

export async function POST(req: NextRequest) {
  const { user, isNew } = await getOrCreateSessionUser();
  const body = (await req.json().catch(() => ({}))) as { plan_code?: PlanCode };
  const planCode: PlanCode =
    body.plan_code === "chief_monthly" ? "chief_monthly" : "scout_weekly";
  const plan = getPlanDef(planCode);

  // 在 externalAgreementNo 中明确编码方案前缀（PN_M_ 月卡 / PN_W_ 周卡），确保异步回调与同步回跳 100% 精准识别升级档位
  const planPrefix = planCode === "chief_monthly" ? "PN_M_" : "PN_W_";
  const externalAgreementNo = `${planPrefix}${Date.now()}${crypto.randomBytes(3).toString("hex").toUpperCase()}`;
  const outTradeNo = `PNTRD${Date.now()}${crypto.randomBytes(3).toString("hex").toUpperCase()}`;

  const session = buildTokenPaySignSession({
    userId: user.id,
    planCode,
    externalAgreementNo,
    outTradeNo,
  });

  if (user.subscription) {
    await prisma.subscription.update({
      where: { id: user.subscription.id },
      data: {
        externalAgreementNo,
        alipayMode: session.mode,
      },
    });
  }

  const res = NextResponse.json({
    ok: true,
    plan,
    mode: session.mode,
    sign_url: session.signUrl,
    external_agreement_no: externalAgreementNo,
    out_trade_no: outTradeNo,
    amount_yuan: session.amountYuan,
    period_rule: session.bizContent.period_rule_params,
  });
  return isNew ? attachSessionCookie(res, user.id) : res;
}
