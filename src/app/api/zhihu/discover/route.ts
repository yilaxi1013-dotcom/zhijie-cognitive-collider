import { NextRequest, NextResponse } from "next/server";
import { getOrCreateSessionUser } from "@/lib/auth";
import { discoverZhihuBlueOceanQuestions } from "@/lib/zhihu-adapter";

/**
 * 知乎「蓝海好问题」发现接口：
 * 结合用户探索方向与知乎官方 question_discovery（及实时热榜深度挖掘兜底），
 * 帮用户找到高关注、值得深度拆解或去知乎写高赞回答的好问题！
 */
export async function GET(req: NextRequest) {
  const { user } = await getOrCreateSessionUser();
  const refresh = req.nextUrl.searchParams.get("refresh") === "1";
  const customQuery = (req.nextUrl.searchParams.get("q") || "").trim();

  const keyword =
    customQuery ||
    user.subFocus ||
    user.profession ||
    "AI 工具 学习 效率 职场";

  const result = await discoverZhihuBlueOceanQuestions({
    keyword,
    zhihuConfig: { token: user.zhihuApiToken, apiBase: user.zhihuApiBase },
    forceRefresh: refresh,
  });

  return NextResponse.json({
    ok: true,
    via: result.via,
    keyword,
    items: result.items,
  });
}
