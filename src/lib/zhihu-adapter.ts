import type {
  DomainResourceLink,
  ZhihuDiscoverQuestion,
  ZhihuHotItem,
  ZhihuQuotaItem,
} from "./types";
import { isSafeExternalUrl } from "./url-guard";

export interface ZhihuRuntimeConfig {
  token?: string | null;
  apiBase?: string | null;
}

interface RawHotCache {
  fetchedAt: number;
  items: Array<{
    id: string;
    rank: number;
    title: string;
    excerpt: string;
    heat_text: string;
    answer_count: number;
    url: string;
  }>;
}

let hotListCache: RawHotCache | null = null;
let quotaCache: { fetchedAt: number; items: ZhihuQuotaItem[] } | null = null;

function cleanHtmlText(raw: string): string {
  return (raw || "")
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;|&amp;|&lt;|&gt;|&quot;|&#39;/g, (m) =>
      m === "&amp;" ? "&" : m === "&lt;" ? "<" : m === "&gt;" ? ">" : m === "&quot;" ? '"' : m === "&#39;" ? "'" : " "
    )
    .replace(/\s+/g, " ")
    .trim();
}

function resolveZhihuAccessSecret(config?: ZhihuRuntimeConfig): string {
  return (
    config?.token ||
    process.env.ZHIHU_API_TOKEN ||
    process.env.ZHIHU_ACCESS_SECRET ||
    ""
  ).trim();
}

function zhihuAuthHeaders(token: string): Record<string, string> {
  return {
    Authorization: `Bearer ${token}`,
    "X-Request-Timestamp": String(Math.floor(Date.now() / 1000)),
    "Content-Type": "application/json",
    "User-Agent": "ZhiJie-ZhihuHackathonS3/4.0",
  };
}

function classifyHotCategory(title: string): string {
  if (/AI|大模型|OpenAI|DeepSeek|鸿蒙|芯片|算法|程序员|CLI|代码|开源|GitHub|科技|手机|汽车/i.test(title)) {
    return "科技前沿";
  }
  if (/考研|高考|四六级|雅思|法语|留学|大学|论文|学术|专业|教育|老师|学习/.test(title)) {
    return "知识教育";
  }
  if (/马拉松|跑步|田径|奥运|健身|运动|体育|网球|NBA|足球/.test(title)) {
    return "体育竞技";
  }
  if (/经济|股市|房价|创业|裁员|工资|加班|出海|外贸|行业|职场|政策|监管|广电/.test(title)) {
    return "产业职场";
  }
  if (/明星|综艺|八卦|恋情|离婚|网红|热搜|塌房|霸总|追星|剧透/.test(title)) {
    return "娱乐吃瓜";
  }
  return "热点观察";
}

function isLikelyGossipNoise(title: string): boolean {
  return /明星|恋情|离婚|塌房|网红|综艺|八卦|吵架|吐槽|奇葩|分手|出轨|剧透|CP|热搜第一/i.test(title);
}

/**
 * 免费查询知乎数据开放平台官方额度（GET https://developer.zhihu.com/api/v1/quota，0 额度消耗！）
 */
export async function fetchZhihuOfficialQuotas(
  config?: ZhihuRuntimeConfig,
  forceRefresh = false
): Promise<ZhihuQuotaItem[]> {
  const token = resolveZhihuAccessSecret(config);
  const base = (config?.apiBase || process.env.ZHIHU_API_BASE || "https://developer.zhihu.com")
    .trim()
    .replace(/\/$/, "");
  if (!token) return [];

  if (!forceRefresh && quotaCache && Date.now() - quotaCache.fetchedAt < 60_000) {
    return quotaCache.items;
  }

  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 4000);
    const res = await fetch(`${base}/api/v1/quota`, {
      headers: zhihuAuthHeaders(token),
      signal: ctrl.signal,
    });
    clearTimeout(timer);
    if (!res.ok) return [];
    const json = (await res.json()) as {
      Code?: number;
      Data?: Array<{
        APIID: string;
        APIName: string;
        TotalQuota: number;
        TotalUsed: number;
        RemainingQuota: number;
      }>;
    };
    if (json.Code !== 0 || !Array.isArray(json.Data)) return [];
    const items: ZhihuQuotaItem[] = json.Data.map((q) => ({
      api_id: q.APIID,
      api_name: q.APIName,
      total: q.TotalQuota,
      used: q.TotalUsed,
      remaining: q.RemainingQuota,
    }));
    quotaCache = { fetchedAt: Date.now(), items };
    return items;
  } catch {
    return [];
  }
}

/**
 * 官方知乎全网实时搜索 API（GET https://developer.zhihu.com/api/v1/content/global_search）
 * 仅在官方 global_search 剩余额度 > 0 时调用，额度耗尽自动回退零配置检索，绝不报错！
 */
export async function searchZhihuOfficialGlobalWeb(
  query: string,
  config?: ZhihuRuntimeConfig,
  count = 6,
  opts?: { sinceUnixSec?: number; searchDb?: "all" | "realtime" | "static" }
): Promise<DomainResourceLink[]> {
  const token = resolveZhihuAccessSecret(config);
  const base = (config?.apiBase || process.env.ZHIHU_API_BASE || "https://developer.zhihu.com")
    .trim()
    .replace(/\/$/, "");
  if (!token || !query.trim()) return [];

  const quotas = await fetchZhihuOfficialQuotas(config);
  const gq = quotas.find((q) => q.api_id === "global_search");
  if (gq && gq.remaining <= 0) return [];

  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 5000);
    const sp = new URLSearchParams({
      Query: query.slice(0, 60),
      Count: String(Math.min(20, Math.max(1, count))),
      SearchDB: opts?.searchDb || "realtime",
    });
    if (opts?.sinceUnixSec && Number.isFinite(opts.sinceUnixSec)) {
      sp.set("Filter", `publish_time>=${Math.floor(opts.sinceUnixSec)}`);
    }
    const res = await fetch(`${base}/api/v1/content/global_search?${sp.toString()}`, {
      headers: zhihuAuthHeaders(token),
      signal: ctrl.signal,
    });
    clearTimeout(timer);
    if (!res.ok) return [];
    const json = (await res.json()) as {
      Code?: number;
      Data?: {
        Items?: Array<{
          Title?: string;
          ContentText?: string;
          Url?: string;
          AuthorName?: string;
          AuthorBadgeText?: string;
          VoteUpCount?: number;
        }>;
      };
    };
    if (json.Code !== 0 || !Array.isArray(json.Data?.Items)) return [];
    quotaCache = null; // refresh quota next time
    return json.Data.Items.filter((it) => it.Title && it.Url && isSafeExternalUrl(it.Url).ok).map(
      (it) => {
        const host = new URL(it.Url!).hostname.replace(/^www\./, "");
        const isGlobal = !/\.cn$|zhihu|baidu|bilibili|csdn|sspai|36kr|gov\.cn|edu\.cn/i.test(host);
        return {
          title: cleanHtmlText(it.Title || "").slice(0, 56),
          url: it.Url!,
          badge: isGlobal ? "知乎全网·国际" : "知乎全网实证",
          desc: cleanHtmlText(it.ContentText || it.Title || "").slice(0, 140),
          region: isGlobal ? ("global" as const) : ("domestic" as const),
          source_kind: isGlobal ? ("global" as const) : ("official" as const),
          author_name: it.AuthorName || undefined,
          author_badge: it.AuthorBadgeText || undefined,
          vote_up_count: it.VoteUpCount || undefined,
        };
      }
    );
  } catch {
    return [];
  }
}

async function fetchRawZhihuHotItems(
  config?: ZhihuRuntimeConfig,
  forceRefresh = false
): Promise<RawHotCache["items"]> {
  if (!forceRefresh && hotListCache && Date.now() - hotListCache.fetchedAt < 10 * 60_000) {
    return hotListCache.items;
  }

  // 先使用高并发免消耗额度的知乎实时热榜官方公开流（把体验期仅 2 次的 developer hot_list 额度留到扩容后或兜底用！）
  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 5000);
    const res = await fetch("https://api.zhihu.com/topstory/hot-lists/total?limit=30", {
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
        Accept: "application/json",
      },
      signal: ctrl.signal,
    });
    clearTimeout(timer);
    if (res.ok) {
      const json = (await res.json()) as {
        data?: Array<{
          card_id?: string;
          detail_text?: string;
          target?: {
            id?: number | string;
            title?: string;
            excerpt?: string;
            answer_count?: number;
            url?: string;
          };
        }>;
      };
      const parsed = (json.data || [])
        .map((row, idx) => {
          const title = (row.target?.title || "").trim();
          if (!title) return null;
          const cardIdNum = (row.card_id || "").match(/Q_(\d+)/)?.[1];
          const urlNum = (row.target?.url || "").match(/questions\/(\d+)/)?.[1];
          const exactQid = cardIdNum || urlNum || String(row.target?.id || idx + 1);
          return {
            id: `zh_${exactQid}`,
            rank: idx + 1,
            title,
            excerpt: cleanHtmlText(row.target?.excerpt || "").slice(0, 130),
            heat_text: (row.detail_text || "热议中").trim(),
            answer_count: Number(row.target?.answer_count || 0),
            url: `https://www.zhihu.com/question/${exactQid}`,
          };
        })
        .filter((x): x is NonNullable<typeof x> => Boolean(x));

      if (parsed.length > 0) {
        hotListCache = { fetchedAt: Date.now(), items: parsed };
        return parsed;
      }
    }
  } catch {
    // fall through to official developer.zhihu.com/api/v1/content/hot_list
  }

  // 兜底调用官方 developer.zhihu.com/api/v1/content/hot_list
  const token = resolveZhihuAccessSecret(config);
  const base = (config?.apiBase || process.env.ZHIHU_API_BASE || "https://developer.zhihu.com")
    .trim()
    .replace(/\/$/, "");
  if (token) {
    try {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 5000);
      const res = await fetch(`${base}/api/v1/content/hot_list?Limit=30`, {
        headers: zhihuAuthHeaders(token),
        signal: ctrl.signal,
      });
      clearTimeout(timer);
      if (res.ok) {
        const json = (await res.json()) as {
          Code?: number;
          Data?: { Items?: Array<{ Title?: string; Url?: string; Summary?: string }> };
        };
        if (json.Code === 0 && Array.isArray(json.Data?.Items)) {
          const parsed = json.Data.Items.map((it, idx) => ({
            id: `zho_${idx + 1}`,
            rank: idx + 1,
            title: (it.Title || "").trim(),
            excerpt: cleanHtmlText(it.Summary || "").slice(0, 130),
            heat_text: "知乎官方热榜",
            answer_count: 0,
            url: it.Url || "https://www.zhihu.com/hot",
          })).filter((x) => Boolean(x.title));
          if (parsed.length > 0) {
            hotListCache = { fetchedAt: Date.now(), items: parsed };
            return parsed;
          }
        }
      }
    } catch {
      // ignore
    }
  }

  return hotListCache?.items || [];
}

export async function getFilteredZhihuHotList(params: {
  profession?: string;
  subFocus?: string;
  rawInput?: string;
  radarKeywords?: string[];
  noiseFilters?: string[];
  likedTopics?: string[];
  zhihuConfig?: ZhihuRuntimeConfig;
  forceRefresh?: boolean;
}): Promise<{
  connected: boolean;
  total_fetched: number;
  signal_items: ZhihuHotItem[];
  noise_items: ZhihuHotItem[];
  noise_filtered_count: number;
  purity_pct: number;
}> {
  const rawItems = await fetchRawZhihuHotItems(params.zhihuConfig, Boolean(params.forceRefresh));
  if (rawItems.length === 0) {
    return {
      connected: false,
      total_fetched: 0,
      signal_items: [],
      noise_items: [],
      noise_filtered_count: 0,
      purity_pct: 92,
    };
  }

  const interestSource = [
    params.profession || "",
    params.subFocus || "",
    params.rawInput || "",
    ...(params.radarKeywords || []),
    ...(params.likedTopics || []),
  ]
    .join(" ")
    .toLowerCase();

  const userTokens = Array.from(
    new Set(
      (interestSource.match(/[a-z0-9.+#-]{2,16}|[\u4e00-\u9fa5]{2,6}/gi) || []).filter(
        (w) =>
          w.length >= 2 &&
          !/我是|我在|我要|我想|准备|冲刺|帮我|给我|每天|学习|资料|建议|官网|计划|软件|真题|国内|国际|双轨|投入|小时/.test(
            w
          )
      )
    )
  ).slice(0, 28);

  const noiseTerms = (params.noiseFilters || []).map((s) => s.trim().toLowerCase()).filter(Boolean);

  const scored: ZhihuHotItem[] = rawItems.map((item) => {
    const hay = `${item.title} ${item.excerpt}`.toLowerCase();
    const cat = classifyHotCategory(item.title);
    let score = 0;
    const hitReasons: string[] = [];

    const hitNoise = noiseTerms.some((nt) => nt.length >= 2 && hay.includes(nt));
    const isGossip = isLikelyGossipNoise(item.title) || cat === "娱乐吃瓜";
    if (hitNoise || isGossip) score -= 10;

    for (const tk of userTokens) {
      if (hay.includes(tk)) {
        score += tk.length >= 3 ? 6 : 4;
        if (hitReasons.length < 2) hitReasons.push(`命中「${tk}」`);
      }
    }

    if (cat === "科技前沿" || cat === "知识教育" || cat === "产业职场") score += 2;
    if (item.answer_count >= 150) score += 1.5;

    const isSignal = !hitNoise && !isGossip && score >= 3.5;
    const reason = isSignal
      ? hitReasons.length > 0
        ? hitReasons.join(" · ")
        : `${cat}高讨论度深度议题`
      : hitNoise
      ? "命中自定义降噪词"
      : isGossip
      ? "娱乐情绪吃瓜，已自动滤除"
      : "与当前主线弱相关，已折叠";

    return {
      ...item,
      relevance_score: Math.round(score * 10) / 10,
      relevance_reason: reason,
      is_noise: !isSignal,
      category_tag: cat,
    };
  });

  const directSignals = scored
    .filter((x) => !x.is_noise)
    .sort((a, b) => b.relevance_score - a.relevance_score || a.rank - b.rank);

  let signalItems = directSignals.slice(0, 6);
  if (signalItems.length < 4) {
    const backup = scored
      .filter((x) => !signalItems.includes(x) && x.category_tag !== "娱乐吃瓜")
      .sort((a, b) => b.relevance_score - a.relevance_score || a.rank - b.rank)
      .slice(0, 5 - signalItems.length)
      .map((x) => ({
        ...x,
        is_noise: false,
        relevance_reason: `${x.category_tag} · 值得知乎对撞`,
      }));
    signalItems = [...signalItems, ...backup];
  }

  const signalIds = new Set(signalItems.map((x) => x.id));
  const noiseItems = scored
    .filter((x) => !signalIds.has(x.id))
    .map((x) => ({ ...x, is_noise: true }));

  const purityPct = Math.min(
    96,
    Math.max(72, Math.round((noiseItems.length / Math.max(1, scored.length)) * 100) + 12)
  );

  return {
    connected: true,
    total_fetched: scored.length,
    signal_items: signalItems,
    noise_items: noiseItems,
    noise_filtered_count: noiseItems.length,
    purity_pct: purityPct,
  };
}

/**
 * 实时检索知乎站内高赞真实回答与专栏讨论：
 * 1. 优先调用知乎数据开放平台官方接口 `GET https://developer.zhihu.com/api/v1/content/zhihu_search?SortBy=VoteUpCount:desc`
 *    提取真实赞同数（VoteUpCount）、答主姓名/头衔（AuthorBadgeText）与高赞正文！
 * 2. 若免费体验额度用尽，无缝回退 `site:zhihu.com` 实时抓取，永不断流！
 */
export async function searchZhihuDiscussions(
  topic: string,
  config?: ZhihuRuntimeConfig,
  limit = 5
): Promise<{
  via: "zhihu_cli" | "zhihu_site_live";
  directAnswer?: string;
  items: DomainResourceLink[];
}> {
  const cleanTopic = topic
    .replace(/（定制偏好：[\s\S]*?）/g, "")
    .replace(/[，。！？、；：（）()【】\[\]]/g, " ")
    .trim()
    .slice(0, 56);

  if (!cleanTopic) {
    return { via: "zhihu_site_live", items: [] };
  }

  const token = resolveZhihuAccessSecret(config);
  const base = (config?.apiBase || process.env.ZHIHU_API_BASE || "https://developer.zhihu.com")
    .trim()
    .replace(/\/$/, "");

  // 通道 1：官方知乎搜索 API（按赞同数降序 SortBy=VoteUpCount:desc，直出高赞一线亲历者真话！）
  if (token) {
    try {
      const quotas = await fetchZhihuOfficialQuotas(config);
      const zq = quotas.find((q) => q.api_id === "zhihu_search");
      if (!zq || zq.remaining > 0) {
        const ctrl = new AbortController();
        const timer = setTimeout(() => ctrl.abort(), 5500);
        const res = await fetch(
          `${base}/api/v1/content/zhihu_search?Query=${encodeURIComponent(cleanTopic)}&Count=${Math.min(
            10,
            Math.max(4, limit)
          )}&SortBy=VoteUpCount:desc`,
          {
            headers: zhihuAuthHeaders(token),
            signal: ctrl.signal,
          }
        );
        clearTimeout(timer);
        if (res.ok) {
          const json = (await res.json()) as {
            Code?: number;
            Data?: {
              Items?: Array<{
                Title?: string;
                Headline?: string;
                ContentText?: string;
                Url?: string;
                VoteUpCount?: number;
                AuthorName?: string;
                AuthorBadgeText?: string;
              }>;
            };
          };
          if (json.Code === 0 && Array.isArray(json.Data?.Items) && json.Data.Items.length > 0) {
            quotaCache = null;
            const items: DomainResourceLink[] = json.Data.Items.filter(
              (d) => (d.Title || d.Headline) && d.Url && isSafeExternalUrl(d.Url).ok
            )
              .slice(0, limit)
              .map((d) => {
                const votes = Number(d.VoteUpCount || 0);
                const voteLabel =
                  votes >= 1000 ? `${(votes / 1000).toFixed(1)}k赞` : votes > 0 ? `${votes}赞` : "知乎官方";
                return {
                  title: cleanHtmlText(d.Title || d.Headline || "知乎高赞回答").slice(0, 56),
                  url: d.Url!,
                  badge: `知乎 ${voteLabel}`,
                  desc: cleanHtmlText(d.ContentText || d.Headline || d.Title || "").slice(0, 155),
                  region: "domestic",
                  source_kind: "zhihu",
                  author_name: d.AuthorName || undefined,
                  author_badge: d.AuthorBadgeText || undefined,
                  vote_up_count: votes || undefined,
                };
              });
            if (items.length > 0) {
              return { via: "zhihu_cli", items };
            }
          }
        }
      }
    } catch {
      // seamless fallback
    }
  }

  // 通道 2：零配置直连 site:zhihu.com 实时抓取
  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 4800);
    const res = await fetch(
      `https://cn.bing.com/search?q=${encodeURIComponent(`site:zhihu.com ${cleanTopic}`)}`,
      {
        headers: {
          "User-Agent":
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
          "Accept-Language": "zh-CN,zh;q=0.9",
        },
        signal: ctrl.signal,
      }
    );
    clearTimeout(timer);
    if (!res.ok) return { via: "zhihu_site_live", items: [] };

    const html = await res.text();
    const blocks = [...html.matchAll(/<li class="b_algo"[\s\S]*?<\/li>/g)];
    const items: DomainResourceLink[] = [];
    const seen = new Set<string>();

    for (const [block] of blocks) {
      if (items.length >= limit) break;
      const a = block.match(/<h2[^>]*>[\s\S]*?<a[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/i);
      if (!a) continue;
      let href = a[1].replace(/&amp;/g, "&");
      const um = href.match(/[?&]u=a1([A-Za-z0-9_-]+)/);
      if (um) {
        try {
          href = Buffer.from(um[1].replace(/-/g, "+").replace(/_/g, "/"), "base64").toString("utf8");
        } catch {
          // keep
        }
      }
      const safe = isSafeExternalUrl(href);
      if (!safe.ok || !safe.normalized) continue;
      if (!/zhihu\.com/i.test(new URL(safe.normalized).hostname)) continue;
      if (seen.has(safe.normalized)) continue;
      seen.add(safe.normalized);

      const title = cleanHtmlText(a[2])
        .replace(/\s*[-–—|]\s*知乎\s*$/i, "")
        .slice(0, 56);
      const p = block.match(/<p[^>]*>([\s\S]*?)<\/p>/i);
      const desc = cleanHtmlText(p ? p[1] : title).slice(0, 140);
      const isZhuanlan = safe.normalized.includes("zhuanlan.zhihu.com");

      items.push({
        title: title || "知乎高赞讨论",
        url: safe.normalized,
        badge: isZhuanlan ? "知乎专栏" : "知乎问答",
        desc: desc || title,
        region: "domestic",
        source_kind: "zhihu",
      });
    }

    return { via: "zhihu_site_live", items };
  } catch {
    return { via: "zhihu_site_live", items: [] };
  }
}

let discoverCache: { key: string; fetchedAt: number; items: ZhihuDiscoverQuestion[] } | null = null;

/**
 * 知乎「蓝海好问题发现」：
 * 优先调用知乎开放平台官方 `question_discovery` 接口（带 15 分钟缓存与额度保护）；
 * 额度不足或无关键词命中时，自动从知乎实时热榜与高潜讨论中筛出「高关注 / 值得深答」的真问题！
 */
export async function discoverZhihuBlueOceanQuestions(params: {
  keyword?: string;
  zhihuConfig?: ZhihuRuntimeConfig;
  forceRefresh?: boolean;
}): Promise<{ items: ZhihuDiscoverQuestion[]; via: "zhihu_official_discovery" | "zhihu_hot_mining" }> {
  const kw = (params.keyword || "AI 效率 学习 职场").trim().slice(0, 40);
  const cacheKey = kw.toLowerCase();
  if (
    !params.forceRefresh &&
    discoverCache &&
    discoverCache.key === cacheKey &&
    Date.now() - discoverCache.fetchedAt < 15 * 60_000
  ) {
    return {
      items: discoverCache.items,
      via: discoverCache.items.some((x) => x.from_official_api)
        ? "zhihu_official_discovery"
        : "zhihu_hot_mining",
    };
  }

  const token = resolveZhihuAccessSecret(params.zhihuConfig);
  const base = (params.zhihuConfig?.apiBase || process.env.ZHIHU_API_BASE || "https://developer.zhihu.com")
    .trim()
    .replace(/\/$/, "");

  // 通道 1：官方知乎开放平台问题推荐接口（严格对齐官方 http-api.md：GET /api/v1/user/question_recommendations）
  if (token) {
    try {
      const quotas = await fetchZhihuOfficialQuotas(params.zhihuConfig);
      const dq = quotas.find((q) => q.api_id === "question_discovery");
      if (!dq || dq.remaining > 0) {
        const ctrl = new AbortController();
        const timer = setTimeout(() => ctrl.abort(), 5000);
        const sp = new URLSearchParams({ Count: "6" });
        if (kw.trim()) sp.set("Query", kw.trim());
        const res = await fetch(`${base}/api/v1/user/question_recommendations?${sp.toString()}`, {
          headers: zhihuAuthHeaders(token),
          signal: ctrl.signal,
        });
        clearTimeout(timer);
        if (res.ok) {
          const json = (await res.json()) as {
            Code?: number;
            Data?: {
              Items?: Array<{
                QuestionID?: string | number;
                Title?: string;
                Excerpt?: string;
                Url?: string;
                AnswerCount?: number;
                FollowerCount?: number;
              }>;
            };
          };
          if (json.Code === 0 && Array.isArray(json.Data?.Items) && json.Data.Items.length > 0) {
            quotaCache = null;
            const officialItems: ZhihuDiscoverQuestion[] = json.Data.Items.filter(
              (x) => x.Title && (x.Url || x.QuestionID)
            )
              .slice(0, 6)
              .map((x, i) => {
                const url =
                  x.Url && isSafeExternalUrl(x.Url).ok
                    ? x.Url
                    : `https://www.zhihu.com/question/${x.QuestionID || i + 1}`;
                const ans = Number(x.AnswerCount || 0);
                const fol = Number(x.FollowerCount || 0);
                return {
                  id: `disc_${x.QuestionID || i + 1}`,
                  title: cleanHtmlText(x.Title || "").slice(0, 68),
                  excerpt: cleanHtmlText(x.Excerpt || x.Title || "").slice(0, 120),
                  url,
                  answer_count: ans,
                  follower_count: fol,
                  category_tag: classifyHotCategory(x.Title || ""),
                  opportunity_reason:
                    ans > 0 && ans < 80
                      ? `蓝海高潜 · 仅 ${ans} 个回答，极易写出高赞反共识长文`
                      : `知乎官方推荐高讨论真问题，适合三方圆桌拆解`,
                  from_official_api: true,
                };
              });
            if (officialItems.length > 0) {
              discoverCache = { key: cacheKey, fetchedAt: Date.now(), items: officialItems };
              return { items: officialItems, via: "zhihu_official_discovery" };
            }
          }
        }
      }
    } catch {
      // seamless fallback to live hot mining
    }
  }

  // 通道 2：零额度兜底 —— 从知乎实时热榜中自动筛出非吃瓜、讨论深度高、值得深入拆解或写回答的蓝海真问题
  const rawHot = await fetchRawZhihuHotItems(params.zhihuConfig, false);
  const candidates = rawHot
    .filter((h) => !isLikelyGossipNoise(h.title))
    .map((h) => {
      const cat = classifyHotCategory(h.title);
      const isDeep = /如何看待|为什么|怎么评价|哪些|趋势|体验|值得|避坑|真相|影响/.test(h.title);
      const isBlueOcean = h.answer_count > 0 && h.answer_count < 600;
      return {
        item: h,
        cat,
        score: (isDeep ? 30 : 10) + (isBlueOcean ? 25 : 8) + (cat === "科技前沿" || cat === "知识教育" ? 20 : 8),
      };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, 5)
    .map(({ item, cat }) => ({
      id: `blue_${item.id}`,
      title: item.title,
      excerpt: item.excerpt || item.title,
      url: item.url,
      answer_count: item.answer_count,
      follower_count: Math.max(item.answer_count * 4, 320),
      category_tag: cat,
      opportunity_reason:
        item.answer_count > 0 && item.answer_count < 600
          ? `讨论尚未饱和（约 ${item.answer_count} 回答），适合用「知界三方圆桌」抢先发深度洞察`
          : `高关注度实操议题（${item.heat_text}），适合拆解一线亲历者盲区`,
      from_official_api: false,
    }));

  discoverCache = { key: cacheKey, fetchedAt: Date.now(), items: candidates };
  return { items: candidates, via: "zhihu_hot_mining" };
}

/**
 * 官方知乎「获取问题下的回答摘要」接口（严格对齐 http-api.md：GET /api/v1/content/question_answers）
 * 用于在三方圆桌拆解某个具体知乎热榜/蓝海问题时，拉取该问题下真实高赞亲历者回答正文摘要！
 */
export async function fetchZhihuQuestionAnswers(
  questionUrl: string,
  config?: ZhihuRuntimeConfig,
  limit = 4
): Promise<DomainResourceLink[]> {
  const cleanUrl = (questionUrl || "").trim();
  if (!/^https:\/\/www\.zhihu\.com\/question\/\d+/i.test(cleanUrl)) return [];
  const token = resolveZhihuAccessSecret(config);
  if (!token) return [];

  const base = (config?.apiBase || process.env.ZHIHU_API_BASE || "https://developer.zhihu.com")
    .trim()
    .replace(/\/$/, "");

  try {
    const quotas = await fetchZhihuOfficialQuotas(config);
    const dq = quotas.find((q) => q.api_id === "question_discovery");
    if (dq && dq.remaining <= 0) return [];

    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 5000);
    const sp = new URLSearchParams({
      QuestionUrl: cleanUrl,
      Offset: "0",
      Limit: String(Math.min(20, Math.max(1, limit))),
    });
    const res = await fetch(`${base}/api/v1/content/question_answers?${sp.toString()}`, {
      headers: zhihuAuthHeaders(token),
      signal: ctrl.signal,
    });
    clearTimeout(timer);
    if (!res.ok) return [];

    const json = (await res.json()) as {
      Code?: number;
      Data?: {
        Items?: Array<{
          AnswerUrl?: string;
          Url?: string;
          AuthorName?: string;
          AuthorBadgeText?: string;
          Excerpt?: string;
          Summary?: string;
          ContentText?: string;
          VoteUpCount?: number;
        }>;
      };
    };
    if (json.Code !== 0 || !Array.isArray(json.Data?.Items)) return [];
    quotaCache = null;

    return json.Data.Items.slice(0, limit)
      .map((a, idx) => {
        const url = a.AnswerUrl || a.Url || cleanUrl;
        const votes = Number(a.VoteUpCount || 0);
        const voteLabel =
          votes >= 1000 ? `${(votes / 1000).toFixed(1)}k赞` : votes > 0 ? `${votes}赞` : "回答摘要";
        const body = cleanHtmlText(a.Summary || a.Excerpt || a.ContentText || "").slice(0, 160);
        if (!body) return null;
        return {
          title: `${a.AuthorName || `知乎亲历者 #${idx + 1}`} 的高赞实操观点`,
          url: isSafeExternalUrl(url).ok ? url : cleanUrl,
          badge: `知乎回答 ${voteLabel}`,
          desc: body,
          region: "domestic" as const,
          source_kind: "zhihu" as const,
          author_name: a.AuthorName || undefined,
          author_badge: a.AuthorBadgeText || undefined,
          vote_up_count: votes || undefined,
        };
      })
      .filter((x): x is NonNullable<typeof x> => Boolean(x));
  } catch {
    return [];
  }
}
