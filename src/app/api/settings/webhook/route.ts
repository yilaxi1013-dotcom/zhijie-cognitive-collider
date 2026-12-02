import { NextRequest, NextResponse } from "next/server";
import { attachSessionCookie, getOrCreateSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { dispatchWebhookDigest } from "@/lib/patrol-service";
import { isSafeExternalUrl } from "@/lib/url-guard";

export async function POST(req: NextRequest) {
  const { user, isNew } = await getOrCreateSessionUser();
  const body = (await req.json().catch(() => ({}))) as {
    webhook_url?: string;
    webhook_type?: "feishu" | "wecom" | "dingtalk" | "custom";
    push_schedule?: string;
    test_send?: boolean;
  };

  const url = (body.webhook_url ?? user.webhookUrl ?? "").trim();
  if (url) {
    const check = isSafeExternalUrl(url);
    if (!check.ok) {
      return NextResponse.json({ ok: false, error: check.reason || "无效的 Webhook 地址" }, { status: 400 });
    }
  }
  const wType = body.webhook_type || (user.webhookType as "feishu") || "feishu";
  const schedule = body.push_schedule || user.pushSchedule || "08:00";

  await prisma.user.update({
    where: { id: user.id },
    data: {
      webhookUrl: url.slice(0, 400),
      webhookType: wType,
      pushSchedule: schedule.slice(0, 16),
    },
  });

  if (body.test_send) {
    const latest = await prisma.briefingItem.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      take: 3,
    });
    const res = await dispatchWebhookDigest({
      webhookUrl: url,
      webhookType: wType,
      nickname: user.nickname,
      profession: user.profession || "知界探索者",
      items:
        latest.length > 0
          ? latest
          : [
              {
                urgency: "high",
                title: "《知界 · 认知对撞机》推送通道测试成功！",
                factSummary: "你的飞书/企微/钉钉机器人已与《知界 ZHIJIE》成功对接。",
                whyForYou: `每日 ${schedule} 知界会自动推送为你去水精炼的知乎热榜降噪与认知对撞简报。`,
                actionItem: "无需回复，静待明天早报准点送达。",
              },
            ],
    });
    return NextResponse.json({ ok: res.sent, message: res.message });
  }

  const res = NextResponse.json({ ok: true, message: "推送通道与时间配置已保存！" });
  return isNew ? attachSessionCookie(res, user.id) : res;
}
