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
  } catch {
    return NextResponse.json({ ok: false, error: "实时洞察巡检失败，请稍后重试" }, { status: 500 });
  }
}
