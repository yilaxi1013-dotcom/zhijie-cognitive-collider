import { NextRequest, NextResponse } from "next/server";
import { unsignAlipayAgreement } from "@/lib/alipay/token-pay";
import { getOrCreateSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { SUBSCRIPTION_PLANS } from "@/lib/plans";

// 透明可信的订阅管理：一键暂停 / 恢复 / 随时解约（生产环境同步调用支付宝协议解约，且断订永久保留档案！）
export async function POST(req: NextRequest) {
  const { user } = await getOrCreateSessionUser();
  const sub = user.subscription;
  if (!sub) return NextResponse.json({ ok: false, error: "未找到订阅记录" }, { status: 404 });

  const body = (await req.json().catch(() => ({}))) as {
    action?: "pause" | "resume" | "cancel";
  };

  if (body.action === "pause") {
    await prisma.subscription.update({
      where: { id: sub.id },
      data: { status: "PAUSED" },
    });
    return NextResponse.json({
      ok: true,
      message: "已暂停自动续期与高频巡检，所有历史简报与战役笔记完整保留。",
    });
  }

  if (body.action === "resume") {
    await prisma.subscription.update({
      where: { id: sub.id },
      data: { status: "ACTIVE" },
    });
    return NextResponse.json({ ok: true, message: "已恢复连续订阅与每日自动巡检！" });
  }

  if (body.action === "cancel") {
    const unsignRes = await unsignAlipayAgreement({
      agreementNo: sub.agreementNo,
      externalAgreementNo: sub.externalAgreementNo,
    });

    await prisma.subscription.update({
      where: { id: sub.id },
      data: {
        status: "CANCELLED",
        planCode: "free",
        tokenQuota: SUBSCRIPTION_PLANS.free.token_quota,
        cancelledAt: new Date(),
        nextDeductAt: null,
      },
    });
    return NextResponse.json({
      ok: true,
      alipay_unsign: unsignRes.ok,
      message: `已解除支付宝 Token Pay 自动扣款协议（${unsignRes.message}），你的历史简报、战役计划与复盘档案永久保留且支持随时导出。`,
    });
  }

  return NextResponse.json({ ok: false, error: "未知操作" }, { status: 400 });
}
