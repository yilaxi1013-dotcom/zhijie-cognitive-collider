import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { executeAlipayCycleDeduct, getAlipayMode } from "@/lib/alipay/token-pay";
import { prisma } from "@/lib/db";
import { runPatrolForUser } from "@/lib/patrol-service";
import { getPlanDef } from "@/lib/plans";

/**
 * 生产级定时调度器入口（支持 Linux Cron / 阿里云函数计算 / Vercel Cron）
 * 1. 自动扫描到期 ACTIVE 连续订阅协议并触发支付宝 Token Pay 周期代扣 + 满电续期
 * 2. 可选同时为已开启每日推送的活跃用户执行定时巡检与飞书/企微/钉钉推送
 */
export async function POST(req: NextRequest) {
  const configuredSecret = (process.env.CRON_SECRET || "").trim();
  const reqSecret =
    req.headers.get("x-cron-secret") ||
    req.nextUrl.searchParams.get("secret") ||
    "";

  if (configuredSecret && reqSecret !== configuredSecret) {
    return NextResponse.json({ ok: false, error: "UNAUTHORIZED_CRON" }, { status: 401 });
  }

  const body = (await req.json().catch(() => ({}))) as {
    run_patrol?: boolean;
  };

  const now = new Date();
  const dueSubs = await prisma.subscription.findMany({
    where: {
      status: "ACTIVE",
      planCode: { not: "free" },
      nextDeductAt: { lte: now },
    },
    take: 50,
  });

  let renewedCount = 0;
  let failedCount = 0;

  for (const sub of dueSubs) {
    const plan = getPlanDef(sub.planCode);
    const nextCycleEnd = new Date(now.getTime() + plan.period_days * 86400_000);
    const outTradeNo = `PNCRON${Date.now()}${crypto.randomBytes(3).toString("hex").toUpperCase()}`;

    const deduct = await executeAlipayCycleDeduct({
      agreementNo: sub.agreementNo || "",
      outTradeNo,
      amountFen: plan.price_fen,
      subject: `黑豹 PANTHER · ${plan.name}定时自动续期`,
    });

    if (!deduct.ok) {
      failedCount += 1;
      continue;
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
          userId: sub.userId,
          outTradeNo,
          agreementNo: sub.agreementNo,
          planCode: sub.planCode,
          planName: `${plan.name}（定时自动续期）`,
          amountFen: plan.price_fen,
          status: "PAID",
          alipayTradeNo: deduct.tradeNo,
          alipayMode: getAlipayMode(),
          periodLabel: `${now.toISOString().slice(0, 10)} ~ ${nextCycleEnd.toISOString().slice(0, 10)}`,
          paidAt: now,
        },
      }),
    ]);
    renewedCount += 1;
  }

  let patrolledUsers = 0;
  if (body.run_patrol) {
    const activeUsers = await prisma.user.findMany({
      where: { onboardingDone: true },
      select: { id: true },
      take: 25,
    });
    for (const u of activeUsers) {
      try {
        await runPatrolForUser(u.id, { triggerPush: true });
        patrolledUsers += 1;
      } catch {
        // skip quota-exhausted user cleanly
      }
    }
  }

  return NextResponse.json({
    ok: true,
    checked_due_subscriptions: dueSubs.length,
    renewed_count: renewedCount,
    failed_count: failedCount,
    patrolled_users: patrolledUsers,
    executed_at: now.toISOString(),
  });
}
