import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { buildTokenTopupSession, getAlipayMode } from "@/lib/alipay/token-pay";
import { attachSessionCookie, getOrCreateSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/db";

const TOPUP_AMOUNT_FEN = 99; // ¥0.99
const TOPUP_TOKENS = 100000; // +100,000 Token 应急电量包

/**
 * 应急 Token 电量加油包（¥0.99 = +100k Tokens）
 * - demo 模式直接秒充入账并生成透明账单
 * - live/sandbox 模式返回真实 RSA2 签名的支付宝 WAP 支付链接
 */
export async function POST() {
  const { user, isNew } = await getOrCreateSessionUser();
  const outTradeNo = `PNTOP${Date.now()}${crypto.randomBytes(3).toString("hex").toUpperCase()}`;

  const session = buildTokenTopupSession({
    outTradeNo,
    amountFen: TOPUP_AMOUNT_FEN,
    tokensAdded: TOPUP_TOKENS,
  });

  if (session.mode !== "demo" && session.payUrl) {
    const res = NextResponse.json({
      ok: true,
      mode: session.mode,
      pay_url: session.payUrl,
      out_trade_no: outTradeNo,
      amount_yuan: session.amountYuan,
      tokens_added: TOPUP_TOKENS,
      message: "已生成支付宝电量加油包收银台链接",
    });
    return isNew ? attachSessionCookie(res, user.id) : res;
  }

  const now = new Date();
  await prisma.$transaction([
    prisma.subscription.upsert({
      where: { userId: user.id },
      update: {
        tokenQuota: { increment: TOPUP_TOKENS },
      },
      create: {
        id: `sub_${crypto.randomBytes(5).toString("hex")}`,
        userId: user.id,
        planCode: "free",
        status: "INACTIVE",
        tokenQuota: 18000 + TOPUP_TOKENS,
      },
    }),
    prisma.billingCycle.create({
      data: {
        id: `bc_${crypto.randomBytes(5).toString("hex")}`,
        userId: user.id,
        outTradeNo,
        agreementNo: user.subscription?.agreementNo ?? null,
        planCode: "token_topup_100k",
        planName: "应急电量加油包 (+100k Token)",
        amountFen: TOPUP_AMOUNT_FEN,
        status: "PAID",
        alipayTradeNo: `202612TOP${crypto.randomBytes(5).toString("hex").toUpperCase()}`,
        alipayMode: getAlipayMode(),
        periodLabel: `单次扩容 · ${now.toISOString().slice(0, 10)}`,
        paidAt: now,
      },
    }),
  ]);

  const res = NextResponse.json({
    ok: true,
    mode: "demo",
    tokens_added: TOPUP_TOKENS,
    amount_yuan: "0.99",
    message: `已充入 +${TOPUP_TOKENS.toLocaleString()} Token 应急电量（¥0.99），账单已同步落库！`,
  });
  return isNew ? attachSessionCookie(res, user.id) : res;
}
