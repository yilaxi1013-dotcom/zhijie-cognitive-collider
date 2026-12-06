import Parser from "rss-parser";
import { isSafeExternalUrl } from "./url-guard";
import { searchZhihuOfficialGlobalWeb, type ZhihuRuntimeConfig } from "./zhihu-adapter";

export interface LiveDailyDigestItem {
  id: string;
  emoji: string;
  title: string;
  summary: string;
  city: string;
  country: string;
  lat: number;
  lon: number;
  sourceTag: string;
  url: string;
  publishedLabel: string;
  region: "domestic" | "global";
  isLive: boolean;
}

export interface LiveDailyDigestPayload {
  date_key: string;       // YYYY-MM-DD (Beijing)
  date_label: string;     // MM.DD
  fetched_at: string;     // ISO
  live_count: number;
  sources_active: string[];
  items: LiveDailyDigestItem[];
}

const rssParser = new Parser({
  timeout: 3800,
  headers: {
    "User-Agent": "ZhiJie-ZhihuHackathonS3/4.0 (+https://developer.zhihu.com)",
    Accept: "application/rss+xml, application/xml, text/xml, */*",
  },
});

interface GeoCitySpec {
  city: string;
  country: string;
  lat: number;
  lon: number;
}

const GEO_RULES: Array<{ pattern: RegExp; geo: GeoCitySpec; emoji: string }> = [
  { pattern: /千问|Qwen|阿里|通义|杭州|DeepSeek|宇树|浙江|蚂蚁/i, geo: { city: "杭州", country: "中国", lat: 30.27, lon: 120.15 }, emoji: "🧩" },
  { pattern: /腾讯|华为|大湾区|深圳|比亚迪|大疆|鸿蒙|粤港澳|微信|荣耀/i, geo: { city: "深圳", country: "中国", lat: 22.54, lon: 114.06 }, emoji: "⚡" },
  { pattern: /广州|小鹏|广汽|网易|羊城/i, geo: { city: "广州", country: "中国", lat: 23.13, lon: 113.26 }, emoji: "🚗" },
  { pattern: /上海|MiniMax|阶跃|商汤|蔚来|浦东|拼多多|B站|哔哩|小红书/i, geo: { city: "上海", country: "中国", lat: 31.23, lon: 121.47 }, emoji: "🏙️" },
  { pattern: /香港|港股|港交所|HK|Hong Kong/i, geo: { city: "香港", country: "中国", lat: 22.32, lon: 114.17 }, emoji: "💹" },
  { pattern: /台积电|TSMC|台北|台湾|联发科|华硕/i, geo: { city: "台北", country: "中国", lat: 25.03, lon: 121.56 }, emoji: "🔬" },
  { pattern: /成都|四川|重庆|西南/i, geo: { city: "成都", country: "中国", lat: 30.57, lon: 104.07 }, emoji: "🐼" },
  { pattern: /自然资源|发改委|工信部|教育部|证监会|央行|国务院|两部门|政策|北京|字节|抖音|百度|智谱|Kimi|月之暗面|小米|理想|知乎|京东|美团/i, geo: { city: "北京", country: "中国", lat: 39.9, lon: 116.4 }, emoji: "🌐" },
  { pattern: /OpenAI|Anthropic|Claude|Google|DeepMind|Meta|Apple|NVIDIA|英伟达|AMD|Baseten|Cursor|Vercel|Stripe|GitHub|YC|硅谷|旧金山|Stanford|加州/i, geo: { city: "旧金山", country: "美国", lat: 37.77, lon: -122.42 }, emoji: "💰" },
  { pattern: /Microsoft|微软|Amazon|亚马逊|AWS|西雅图|Boeing/i, geo: { city: "西雅图", country: "美国", lat: 47.61, lon: -122.33 }, emoji: "☁️" },
  { pattern: /Tesla|特斯拉|SpaceX|xAI|马斯克|Austin|德州/i, geo: { city: "奥斯汀", country: "美国", lat: 30.27, lon: -97.74 }, emoji: "🚀" },
  { pattern: /纳斯达克|华尔街|纽约|美股|美联储|Fed|Wall Street|Bloomberg|New York|NYSE/i, geo: { city: "纽约", country: "美国", lat: 40.71, lon: -74.01 }, emoji: "📈" },
  { pattern: /Mistral|Crashtral|法国|巴黎|Paris|France|Hugging Face/i, geo: { city: "巴黎", country: "法国", lat: 48.86, lon: 2.35 }, emoji: "🎨" },
  { pattern: /Black Forest|FLUX|慕尼黑|宝马|西门子|Munich/i, geo: { city: "慕尼黑", country: "德国", lat: 48.14, lon: 11.58 }, emoji: "🎨" },
  { pattern: /德国|柏林|机会卡|Chancenkarte|欧盟|EU|Berlin|Germany/i, geo: { city: "柏林", country: "德国", lat: 52.52, lon: 13.4 }, emoji: "🧭" },
  { pattern: /英国|伦敦|BBC|剑桥|牛津|DeepMind|London|UK|ARM/i, geo: { city: "伦敦", country: "英国", lat: 51.51, lon: -0.13 }, emoji: "🌍" },
  { pattern: /爱尔兰|都柏林|Dublin|Ireland/i, geo: { city: "都柏林", country: "爱尔兰", lat: 53.35, lon: -6.26 }, emoji: "🍀" },
  { pattern: /日本|东京|索尼|任天堂|软银|Toyota|Tokyo|Japan/i, geo: { city: "东京", country: "日本", lat: 35.68, lon: 139.69 }, emoji: "🗼" },
  { pattern: /韩国|首尔|三星|SK海力士|Samsung|Seoul|Korea/i, geo: { city: "首尔", country: "韩国", lat: 37.57, lon: 126.98 }, emoji: "📡" },
  { pattern: /新加坡|东南亚|Singapore|Grab|Sea/i, geo: { city: "新加坡", country: "新加坡", lat: 1.35, lon: 103.82 }, emoji: "🌴" },
  { pattern: /澳洲|澳大利亚|悉尼|墨尔本|Sydney|Australia/i, geo: { city: "悉尼", country: "澳大利亚", lat: -33.87, lon: 151.21 }, emoji: "🦘" },
  { pattern: /迪拜|阿联酋|中东|Dubai|UAE/i, geo: { city: "迪拜", country: "阿联酋", lat: 25.2, lon: 55.27 }, emoji: "🏙️" },
  { pattern: /加拿大|多伦多|Toronto|Canada|Shopify/i, geo: { city: "多伦多", country: "加拿大", lat: 43.65, lon: -79.38 }, emoji: "🍁" },
];

function inferCityAndEmoji(
  text: string,
  region: "domestic" | "global",
  fallbackIdx: number
): { geo: GeoCitySpec; emoji: string } {
  for (const r of GEO_RULES) {
    if (r.pattern.test(text)) {
      return { geo: r.geo, emoji: r.emoji };
    }
  }
  const domFallbacks: Array<{ geo: GeoCitySpec; emoji: string }> = [
    { geo: { city: "北京", country: "中国", lat: 39.9, lon: 116.4 }, emoji: "🌐" },
    { geo: { city: "上海", country: "中国", lat: 31.23, lon: 121.47 }, emoji: "🏙️" },
    { geo: { city: "深圳", country: "中国", lat: 22.54, lon: 114.06 }, emoji: "⚡" },
    { geo: { city: "杭州", country: "中国", lat: 30.27, lon: 120.15 }, emoji: "🧩" },
  ];
  const glbFallbacks: Array<{ geo: GeoCitySpec; emoji: string }> = [
    { geo: { city: "旧金山", country: "美国", lat: 37.77, lon: -122.42 }, emoji: "🚀" },
    { geo: { city: "伦敦", country: "英国", lat: 51.51, lon: -0.13 }, emoji: "🌍" },
    { geo: { city: "纽约", country: "美国", lat: 40.71, lon: -74.01 }, emoji: "📈" },
    { geo: { city: "巴黎", country: "法国", lat: 48.86, lon: 2.35 }, emoji: "🔬" },
  ];
  const arr = region === "global" ? glbFallbacks : domFallbacks;
  return arr[fallbackIdx % arr.length];
}

function cleanText(raw: string): string {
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

function getBeijingDateParts(now = new Date()): { dateKey: string; dateLabel: string; startOfDayUnix: number } {
  const bjMs = now.getTime() + 8 * 3600_000;
  const bj = new Date(bjMs);
  const y = bj.getUTCFullYear();
  const m = String(bj.getUTCMonth() + 1).padStart(2, "0");
  const d = String(bj.getUTCDate()).padStart(2, "0");
  const startOfDayBjMs = Date.UTC(y, bj.getUTCMonth(), bj.getUTCDate(), 0, 0, 0) - 8 * 3600_000;
  return {
    dateKey: `${y}-${m}-${d}`,
    dateLabel: `${m}.${d}`,
    startOfDayUnix: Math.floor(startOfDayBjMs / 1000),
  };
}

function formatPublishedLabel(pubDate?: string | number): string {
  if (!pubDate) return "今日要闻";
  const ts = typeof pubDate === "number" ? pubDate * 1000 : Date.parse(pubDate);
  if (!Number.isFinite(ts)) return "今日要闻";
  const diffMin = Math.max(0, Math.round((Date.now() - ts) / 60_000));
  if (diffMin < 60) return diffMin <= 3 ? "刚刚" : `${diffMin}分钟前`;
  if (diffMin < 24 * 60) return `${Math.floor(diffMin / 60)}小时前`;
  const d = new Date(ts + 8 * 3600_000);
  return `${String(d.getUTCMonth() + 1).padStart(2, "0")}.${String(d.getUTCDate()).padStart(2, "0")}`;
}

interface RawLiveArticle {
  title: string;
  summary: string;
  url: string;
  sourceName: string;
  region: "domestic" | "global";
  publishedAt?: string | number;
}

async function fetchRssSource(
  name: string,
  url: string,
  region: "domestic" | "global",
  limit = 4
): Promise<RawLiveArticle[]> {
  try {
    const feed = await rssParser.parseURL(url);
    return (feed.items || [])
      .slice(0, limit)
      .map((item) => {
        const rawTitle = cleanText(item.title || "");
        const title = rawTitle.replace(/\s*-\s*[^-]{2,18}$/, "").trim().slice(0, 72);
        const link = item.link || url;
        const safe = isSafeExternalUrl(link);
        const summary = cleanText(item.contentSnippet || item.content || item.summary || rawTitle)
          .slice(0, 115);
        return {
          title,
          summary: summary.length >= 12 ? summary : title,
          url: safe.ok && safe.normalized ? safe.normalized : url,
          sourceName: name,
          region,
          publishedAt: item.pubDate || item.isoDate,
        };
      })
      .filter((x) => x.title.length >= 6);
  } catch {
    return [];
  }
}

async function fetchHackerNewsTopToday(limit = 5): Promise<RawLiveArticle[]> {
  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 3800);
    const res = await fetch("https://hacker-news.firebaseio.com/v0/topstories.json", {
      signal: ctrl.signal,
    });
    if (!res.ok) {
      clearTimeout(timer);
      return [];
    }
    const ids = ((await res.json()) as number[]).slice(0, limit);
    const stories = await Promise.all(
      ids.map(async (id) => {
        try {
          const r = await fetch(`https://hacker-news.firebaseio.com/v0/item/${id}.json`, {
            signal: ctrl.signal,
          });
          if (!r.ok) return null;
          return (await r.json()) as {
            id?: number;
            title?: string;
            url?: string;
            score?: number;
            descendants?: number;
            time?: number;
          };
        } catch {
          return null;
        }
      })
    );
    clearTimeout(timer);
    return stories
      .filter((s): s is NonNullable<typeof s> => Boolean(s?.title))
      .map((s) => {
        const rawUrl = s.url || `https://news.ycombinator.com/item?id=${s.id}`;
        const safe = isSafeExternalUrl(rawUrl);
        return {
          title: cleanText(s.title || "").slice(0, 74),
          summary: `Hacker News 今日热议（${s.score || 0} 赞 · ${s.descendants || 0} 讨论）— 点击右侧按钮一键启动三方中英对照圆桌拆解。`,
          url: safe.ok && safe.normalized ? safe.normalized : `https://news.ycombinator.com/item?id=${s.id}`,
          sourceName: "Hacker News",
          region: "global" as const,
          publishedAt: s.time,
        };
      });
  } catch {
    return [];
  }
}

async function fetchHuggingFaceToday(limit = 3): Promise<RawLiveArticle[]> {
  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 3600);
    const res = await fetch("https://huggingface.co/api/daily_papers", {
      headers: { "User-Agent": "ZhiJie-ZhihuHackathonS3/4.0" },
      signal: ctrl.signal,
    });
    clearTimeout(timer);
    if (!res.ok) return [];
    const arr = (await res.json()) as Array<{
      publishedAt?: string;
      title?: string;
      paper?: { id?: string; title?: string; summary?: string; upvotes?: number };
    }>;
    return (Array.isArray(arr) ? arr : [])
      .slice(0, limit)
      .map((item) => {
        const pid = item.paper?.id;
        const title = cleanText(item.paper?.title || item.title || "").slice(0, 72);
        if (!pid || !title) return null;
        return {
          title: `开源论文：${title}`,
          summary: cleanText(item.paper?.summary || title).slice(0, 115),
          url: `https://huggingface.co/papers/${pid}`,
          sourceName: "Hugging Face 今日论文",
          region: "global" as const,
          publishedAt: item.publishedAt,
        };
      })
      .filter((x): x is NonNullable<typeof x> => Boolean(x));
  } catch {
    return [];
  }
}

// 15 分钟内存缓存 + 跨自然日自动失效，确保每天自动推送当天实时新闻！
let dailyDigestCache: { dateKey: string; fetchedAt: number; payload: LiveDailyDigestPayload } | null = null;

/**
 * 实时聚合「当天全球 + 国内一手新闻与前沿动态」并自动映射真实经纬度城市坐标（供 3D 地球每日日报 + 每日推荐了解复用）
 */
export async function getLiveTodayGlobalDigest(opts?: {
  forceRefresh?: boolean;
  zhihuConfig?: ZhihuRuntimeConfig;
}): Promise<LiveDailyDigestPayload> {
  const { dateKey, dateLabel, startOfDayUnix } = getBeijingDateParts();
  if (
    !opts?.forceRefresh &&
    dailyDigestCache &&
    dailyDigestCache.dateKey === dateKey &&
    Date.now() - dailyDigestCache.fetchedAt < 15 * 60_000
  ) {
    return dailyDigestCache.payload;
  }

  // 并发拉取 9 路真实当日新闻源（国内 + 海外 + 知乎官方 24h 实时全网搜索，均带 3.8s 快速超时保护）
  const since36h = startOfDayUnix - 12 * 3600;
  const [
    zhihuRealtime,
    kr36,
    sspai,
    huxiu,
    ithome,
    gnewsCn,
    hnTop,
    hfDaily,
    bbcWorld,
    techCrunch,
  ] = await Promise.all([
    searchZhihuOfficialGlobalWeb("今日 AI 科技 产业 政策 最新进展", opts?.zhihuConfig, 4, {
      sinceUnixSec: since36h,
      searchDb: "realtime",
    })
      .then((list) =>
        list.map((it) => ({
          title: it.title,
          summary: it.desc,
          url: it.url,
          sourceName: "知乎全网实时",
          region: it.region || ("domestic" as const),
          publishedAt: new Date().toISOString(),
        }))
      )
      .catch(() => [] as RawLiveArticle[]),
    fetchRssSource("36氪快讯", "https://36kr.com/feed", "domestic", 4),
    fetchRssSource("少数派", "https://sspai.com/feed", "domestic", 3),
    fetchRssSource("虎嗅网", "https://www.huxiu.com/rss/0.xml", "domestic", 3),
    fetchRssSource("IT之家", "https://www.ithome.com/rss/", "domestic", 3),
    fetchRssSource(
      "今日要闻",
      "https://news.google.com/rss/search?q=AI+%E5%A4%A7%E6%A8%A1%E5%9E%8B+%E7%A7%91%E6%8A%80+%E6%94%BF%E7%AD%96+when:1d&hl=zh-CN&gl=CN&ceid=CN:zh-Hans",
      "domestic",
      4
    ),
    fetchHackerNewsTopToday(4),
    fetchHuggingFaceToday(2),
    fetchRssSource("BBC World", "https://feeds.bbci.co.uk/news/world/rss.xml", "global", 3),
    fetchRssSource("TechCrunch", "https://techcrunch.com/feed/", "global", 3),
  ]);

  const domesticPool = [...zhihuRealtime, ...kr36, ...ithome, ...sspai, ...huxiu, ...gnewsCn];
  const globalPool = [...hnTop, ...hfDaily, ...techCrunch, ...bbcWorld];

  // 国内与国际穿插平衡（优先保留不同来源、不重复标题，每条打上真实城市坐标与发布时间）
  const interleaved: RawLiveArticle[] = [];
  const maxLen = Math.max(domesticPool.length, globalPool.length);
  for (let i = 0; i < maxLen; i++) {
    if (domesticPool[i]) interleaved.push(domesticPool[i]);
    if (globalPool[i]) interleaved.push(globalPool[i]);
  }

  const seenTitle = new Set<string>();
  const sourceCounts = new Map<string, number>();
  const activeSources = new Set<string>();
  const liveItems: LiveDailyDigestItem[] = [];

  for (let i = 0; i < interleaved.length; i++) {
    const raw = interleaved[i];
    const normKey = raw.title.toLowerCase().replace(/[^\u4e00-\u9fa5a-z0-9]/g, "").slice(0, 18);
    if (!normKey || seenTitle.has(normKey)) continue;
    // 单源最多取 2 条，确保日报视野多元覆盖
    const sc = sourceCounts.get(raw.sourceName) || 0;
    if (sc >= 2) continue;

    seenTitle.add(normKey);
    sourceCounts.set(raw.sourceName, sc + 1);
    activeSources.add(raw.sourceName);

    const { geo, emoji } = inferCityAndEmoji(`${raw.title} ${raw.summary}`, raw.region, i);
    const pubLabel = formatPublishedLabel(raw.publishedAt);
    liveItems.push({
      id: `live-${dateKey}-${liveItems.length + 1}`,
      emoji,
      title: raw.title,
      summary: raw.summary,
      city: geo.city,
      country: geo.country,
      lat: geo.lat,
      lon: geo.lon,
      sourceTag: `${raw.sourceName} · ${pubLabel}`,
      url: raw.url,
      publishedLabel: pubLabel,
      region: raw.region,
      isLive: true,
    });

    if (liveItems.length >= 8) break;
  }

  const payload: LiveDailyDigestPayload = {
    date_key: dateKey,
    date_label: dateLabel,
    fetched_at: new Date().toISOString(),
    live_count: liveItems.length,
    sources_active: Array.from(activeSources),
    items: liveItems,
  };

  dailyDigestCache = { dateKey, fetchedAt: Date.now(), payload };
  return payload;
}
