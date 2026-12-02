import { NextRequest, NextResponse } from "next/server";
import { attachSessionCookie, getOrCreateSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { maskApiKey } from "@/lib/llm-router";
import { isSafeExternalUrl } from "@/lib/url-guard";
import { fetchZhihuOfficialQuotas, getFilteredZhihuHotList } from "@/lib/zhihu-adapter";

/**
 * 配置可选的官方 zhihu-cli / 知乎开放平台凭证（留空则自动使用实时公开热榜与站内问答直连）
 */
export async function POST(req: NextRequest) {
  const { user, isNew } = await getOrCreateSessionUser();
  const body = (await req.json().catch(() => ({}))) as {
    zhihu_api_token?: string;
    zhihu_api_base?: string;
    clear_token?: boolean;
  };

  let nextBase = (body.zhihu_api_base ?? user.zhihuApiBase ?? "").trim().slice(0, 200);
  if (nextBase) {
    const safe = isSafeExternalUrl(nextBase);
    if (!safe.ok) {
      return NextResponse.json({ ok: false, error: safe.reason || "知乎接口地址不合法" }, { status: 400 });
    }
    nextBase = safe.normalized || nextBase;
  }

  let nextToken = user.zhihuApiToken || "";
  if (body.clear_token) {
    nextToken = "";
  } else if (typeof body.zhihu_api_token === "string" && body.zhihu_api_token.trim().length > 0) {
    nextToken = body.zhihu_api_token.trim().slice(0, 240);
  }

  const updated = await prisma.user.update({
    where: { id: user.id },
    data: {
      zhihuApiToken: nextToken,
      zhihuApiBase: nextBase,
    },
  });

  const [probe, quotas] = await Promise.all([
    getFilteredZhihuHotList({
      zhihuConfig: { token: updated.zhihuApiToken, apiBase: updated.zhihuApiBase },
      forceRefresh: true,
    }),
    fetchZhihuOfficialQuotas({ token: updated.zhihuApiToken, apiBase: updated.zhihuApiBase }, true),
  ]);

  const effectiveToken = (updated.zhihuApiToken || process.env.ZHIHU_API_TOKEN || "").trim();
  const res = NextResponse.json({
    ok: true,
    zhihu_config: {
      mode: effectiveToken ? "zhihu_cli" : "live_public",
      has_token: Boolean(effectiveToken),
      masked_token: maskApiKey(effectiveToken),
      api_base: updated.zhihuApiBase || process.env.ZHIHU_API_BASE || "",
      hot_list_connected: probe.connected,
      quotas,
    },
    message:
      quotas.length > 0
        ? `知乎官方开放平台已连通（免费配额接口校验通过，热榜已同步 ${probe.total_fetched} 条）`
        : probe.connected
        ? `知乎实时信源已连通（当前热榜已同步 ${probe.total_fetched} 条）`
        : "配置已保存，等待知乎接口响应",
  });

  return isNew ? attachSessionCookie(res, user.id) : res;
}
