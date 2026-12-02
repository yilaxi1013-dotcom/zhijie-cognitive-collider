import { NextResponse } from "next/server";
import { getAlipayMode, isAlipayConfigured } from "@/lib/alipay/token-pay";
import { prisma } from "@/lib/db";

/**
 * 生产就绪健康检查与 PAYATHON 2026 赛事能力自检端点
 */
export async function GET() {
  try {
    const [userCount, activeSubCount, billingCount, briefingCount] = await Promise.all([
      prisma.user.count(),
      prisma.subscription.count({ where: { status: "ACTIVE" } }),
      prisma.billingCycle.count({ where: { status: "PAID" } }),
      prisma.briefingItem.count(),
    ]);

    return NextResponse.json({
      ok: true,
      service: "黑豹 · PANTHER (PAYATHON 2026 Token Pay Track 4)",
      status: "healthy",
      timestamp: new Date().toISOString(),
      payment: {
        alipay_mode: getAlipayMode(),
        rsa2_keys_configured: isAlipayConfigured(),
        notify_url_configured: Boolean((process.env.ALIPAY_NOTIFY_URL || "").trim()),
        endpoints: [
          "/api/token-pay/subscribe",
          "/api/token-pay/activate",
          "/api/token-pay/return",
          "/api/token-pay/notify",
          "/api/token-pay/renew",
          "/api/token-pay/topup",
          "/api/token-pay/manage",
          "/api/token-pay/cron-renew",
        ],
      },
      ai: {
        builtin_engine: "Panther-Pro-Domain-v2",
        cloud_llm_env_configured: Boolean((process.env.CLOUD_LLM_API_KEY || "").trim()),
        bocha_search_configured: Boolean((process.env.BOCHA_API_KEY || "").trim()),
      },
      metrics: {
        users: userCount,
        active_subscriptions: activeSubCount,
        paid_billing_cycles: billingCount,
        briefings_delivered: briefingCount,
      },
    });
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        status: "degraded",
        error: err instanceof Error ? err.message : "DB_CHECK_FAILED",
      },
      { status: 500 }
    );
  }
}
