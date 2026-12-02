import { NextRequest, NextResponse } from "next/server";
import { attachSessionCookie, getOrCreateSessionUser } from "@/lib/auth";
import { runPatrolForUser } from "@/lib/patrol-service";

export async function POST(req: NextRequest) {
  const { user, isNew } = await getOrCreateSessionUser();
  const body = (await req.json().catch(() => ({}))) as { trigger_push?: boolean };

  try {
    const result = await runPatrolForUser(user.id, {
      triggerPush: Boolean(body.trigger_push),
    });
    const res = NextResponse.json({
      ok: true,
      generated_count: result.items.length,
      tokens_consumed: result.tokensConsumed,
      noise_filtered: result.noiseFiltered,
      minutes_saved: result.minutesSaved,
      push_result: result.pushResult,
    });
    return isNew ? attachSessionCookie(res, user.id) : res;
  } catch (err) {
    const code = err instanceof Error ? err.message : "PATROL_FAILED";
    if (code === "TOKEN_QUOTA_EXCEEDED") {
      return NextResponse.json(
        {
          ok: false,
          code,
          error: "本期 AI 巡检 Token 电量已耗尽，开通支付宝 Token Pay 连续周卡（¥0.99/周）即可立刻满电扩容！",
        },
        { status: 402 }
      );
    }
    return NextResponse.json({ ok: false, error: "巡检执行失败，请稍后重试" }, { status: 500 });
  }
}
