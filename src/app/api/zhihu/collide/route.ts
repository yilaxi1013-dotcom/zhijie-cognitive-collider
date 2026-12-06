import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { attachSessionCookie, getOrCreateSessionUser } from "@/lib/auth";
import { runCognitiveCollision } from "@/lib/collision-engine";
import { prisma } from "@/lib/db";

/**
 * 发起一次「三方认知对撞」：
 * 输入任意知乎热榜话题或自定义问题 -> 实时抓取知乎站内问答 + 国内外一手信源 -> 真大模型产出「主流共识 vs 反共识避坑 vs 国际信息差」并入库！
 */
export async function POST(req: NextRequest) {
  const { user, isNew } = await getOrCreateSessionUser();
  const body = (await req.json().catch(() => ({}))) as {
    topic?: string;
    source_type?: "zhihu_hot" | "custom_query" | "blueprint";
    hot_excerpt?: string;
    hot_url?: string;
  };

  const topic = (body.topic || "").trim();
  if (topic.length < 2) {
    return NextResponse.json({ ok: false, error: "请输入想要深度对撞的话题或知乎问题" }, { status: 400 });
  }

  const { collision, inputTokens, outputTokens } = await runCognitiveCollision({
    topic,
    sourceType: body.source_type || "custom_query",
    hotExcerpt: body.hot_excerpt,
    hotUrl: body.hot_url,
    userProfession: user.profession,
    userSubFocus: user.subFocus,
    llmConfig: {
      provider: user.aiProvider,
      modelName: user.aiModelName,
      baseUrl: user.aiBaseUrl,
      apiKey: user.aiApiKey,
      zhihuToken: user.zhihuApiToken,
    },
    zhihuConfig: {
      token: user.zhihuApiToken,
      apiBase: user.zhihuApiBase,
    },
  });

  await prisma.$transaction([
    prisma.collisionCard.create({
      data: {
        id: collision.id,
        userId: user.id,
        topic: collision.topic,
        sourceType: collision.source_type,
        consensusPct: collision.consensus_pct,
        contrarianPct: collision.contrarian_pct,
        splitLabel: collision.split_label,
        mainstreamView: collision.mainstream_view,
        contrarianView: collision.contrarian_view,
        globalGapView: collision.global_gap_view,
        insightQuote: collision.insight_quote,
        actionItem: collision.action_item,
        actionDone: false,
        blindspotTag: collision.blindspot_tag,
        sourcesJson: JSON.stringify(collision.sources),
        zhihuShareMd: collision.zhihu_share_md,
        provider: collision.provider,
        isLiveAi: collision.is_live_ai,
      },
    }),
    prisma.tokenUsageLog.create({
      data: {
        id: `tk_${crypto.randomBytes(5).toString("hex")}`,
        userId: user.id,
        actionType: "collision",
        provider: collision.provider,
        inputTokens,
        outputTokens,
        noiseFiltered: 12,
        minutesSaved: 18,
        note: `三方认知对撞：「${collision.topic.slice(0, 26)}」(${collision.split_label})`,
      },
    }),
  ]);

  const res = NextResponse.json({
    ok: true,
    collision,
    tokens_used: inputTokens + outputTokens,
  });
  return isNew ? attachSessionCookie(res, user.id) : res;
}

/**
 * 勾选/取消对撞卡的「今日 5 分钟微行动」
 */
export async function PATCH(req: NextRequest) {
  const { user } = await getOrCreateSessionUser();
  const body = (await req.json().catch(() => ({}))) as {
    id?: string;
    action_done?: boolean;
  };
  if (!body.id) {
    return NextResponse.json({ ok: false, error: "缺少对撞卡 ID" }, { status: 400 });
  }
  const existing = await prisma.collisionCard.findFirst({
    where: { id: body.id, userId: user.id },
  });
  if (!existing) {
    return NextResponse.json({ ok: false, error: "未找到该认知对撞卡" }, { status: 404 });
  }
  const updated = await prisma.collisionCard.update({
    where: { id: existing.id },
    data: { actionDone: Boolean(body.action_done) },
  });
  return NextResponse.json({ ok: true, id: updated.id, action_done: updated.actionDone });
}

/**
 * 删除单张历史认知对撞卡
 */
export async function DELETE(req: NextRequest) {
  const { user } = await getOrCreateSessionUser();
  const id = req.nextUrl.searchParams.get("id") || "";
  if (!id) {
    return NextResponse.json({ ok: false, error: "缺少 id 参数" }, { status: 400 });
  }
  await prisma.collisionCard.deleteMany({ where: { id, userId: user.id } });
  return NextResponse.json({ ok: true, deleted_id: id });
}
