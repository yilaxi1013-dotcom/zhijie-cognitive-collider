import { NextRequest, NextResponse } from "next/server";
import { unsignAlipayAgreement } from "@/lib/alipay/token-pay";
import { clearSessionCookie, getOrCreateSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/db";

/**
 * 账号与数据主权管理接口（满足 Apple App Store Guideline 5.1.1(v) 与国内应用商店隐私合规要求）
 * - PATCH：修改呼号与偏好设置
 * - DELETE：一键注销当前账号、解除生效中的支付宝周期扣款协议，并彻底删除云端所有关联数据
 */
export async function PATCH(req: NextRequest) {
  const { user } = await getOrCreateSessionUser();
  const body = (await req.json().catch(() => ({}))) as {
    nickname?: string;
    profession?: string;
  };

  const updated = await prisma.user.update({
    where: { id: user.id },
    data: {
      ...(body.nickname?.trim() ? { nickname: body.nickname.trim().slice(0, 20) } : {}),
      ...(body.profession?.trim() ? { profession: body.profession.trim().slice(0, 40) } : {}),
    },
  });

  return NextResponse.json({
    ok: true,
    nickname: updated.nickname,
    profession: updated.profession,
  });
}

export async function DELETE() {
  const { user } = await getOrCreateSessionUser();

  if (user.subscription && user.subscription.status === "ACTIVE") {
    await unsignAlipayAgreement({
      agreementNo: user.subscription.agreementNo,
      externalAgreementNo: user.subscription.externalAgreementNo,
    });
  }

  await prisma.user.delete({ where: { id: user.id } });

  const res = NextResponse.json({
    ok: true,
    message: "你的《黑豹 PANTHER》账号、订阅协议及所有云端数据已彻底清除。",
  });
  return clearSessionCookie(res);
}
