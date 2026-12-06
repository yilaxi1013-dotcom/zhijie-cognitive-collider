import crypto from "node:crypto";
import Parser from "rss-parser";
import type { RawSearchHit } from "./ai-engine";
import { isSafeExternalUrl } from "./url-guard";

const rssParser = new Parser({
  timeout: 4200,
  headers: {
    "User-Agent": "ZhiJie-ZhihuHackathonS3/4.0 (+https://developer.zhihu.com)",
    Accept: "application/rss+xml, application/xml, text/xml, */*",
  },
});

// 扩充精选公开「国内 + 国际」双轨一手 RSS 情报源（14 大垂直与综合源）
const CURATED_RSS_FEEDS: Array<{
  name: string;
  url: string;
  region: "domestic" | "global";
  categories: string[];
}> = [
  // 国内精选一手源
  { name: "36氪快讯", url: "https://36kr.com/feed", region: "domestic", categories: ["industry", "competition", "policy", "job", "custom"] },
  { name: "少数派", url: "https://sspai.com/feed", region: "domestic", categories: ["industry", "custom", "exam", "job", "competition"] },
  { name: "虎嗅网", url: "https://www.huxiu.com/rss/0.xml", region: "domestic", categories: ["industry", "policy", "custom", "job"] },
  { name: "IT之家", url: "https://www.ithome.com/rss/", region: "domestic", categories: ["industry", "competition", "custom"] },
  { name: "阮一峰周刊", url: "https://www.ruanyifeng.com/blog/atom.xml", region: "domestic", categories: ["industry", "competition", "job"] },
  { name: "爱范儿", url: "https://www.ifanr.com/feed", region: "domestic", categories: ["industry", "custom"] },
  // 国际一手权威源
  { name: "Hacker News", url: "https://hnrss.org/frontpage?count=12", region: "global", categories: ["industry", "competition", "job", "custom"] },
  { name: "TechCrunch", url: "https://techcrunch.com/feed/", region: "global", categories: ["industry", "competition", "job", "policy"] },
  { name: "The Verge", url: "https://www.theverge.com/rss/index.xml", region: "global", categories: ["industry", "custom"] },
  { name: "BBC World", url: "https://feeds.bbci.co.uk/news/world/rss.xml", region: "global", categories: ["exam", "policy", "industry", "custom"] },
  { name: "Nature News", url: "https://www.nature.com/nature.rss", region: "global", categories: ["exam", "industry", "policy"] },
  { name: "MIT Tech Review", url: "https://www.technologyreview.com/feed/", region: "global", categories: ["industry", "policy", "competition"] },
  { name: "GQ Style", url: "https://www.gq.com/feed/style/rss", region: "global", categories: ["custom"] },
  { name: "Runner's World", url: "https://www.runnersworld.com/rss/all.xml/", region: "global", categories: ["competition", "custom"] },
];

function stripHtml(html: string): string {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;|&amp;|&lt;|&gt;|&quot;/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * 轻量级网页变更监控（借鉴 GitHub: dgtlmoon/changedetection.io 思路）
 * 支持用户输入任意官网公告页 / RSS 地址，实时抓取标题与正文摘要并生成内容指纹！
 */
export async function monitorTargetUrl(params: {
  targetUrl: string;
  radarId: string;
  radarTitle: string;
  category: string;
}): Promise<RawSearchHit[]> {
  const safe = isSafeExternalUrl(params.targetUrl);
  if (!safe.ok || !safe.normalized) return [];
  const url = safe.normalized;

  // 先尝试作为 RSS/Atom 源解析
  if (/rss|feed|atom|\.xml/i.test(url)) {
    try {
      const feed = await rssParser.parseURL(url);
      return (feed.items || []).slice(0, 3).map((item) => ({
        title: (item.title || params.radarTitle).trim().slice(0, 80),
        snippet: stripHtml(item.contentSnippet || item.content || item.summary || "").slice(0, 180),
        url: item.link || url,
        sourceName: feed.title?.slice(0, 14) || "自定义 RSS 源",
        radarId: params.radarId,
        radarTitle: params.radarTitle,
        category: params.category,
      }));
    } catch {
      // fall through to HTML webpage monitor
    }
  }

  // 普通网页实时快照监控（检测页面内容指纹变化）
  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 5000);
    const res = await fetch(url, {
      headers: { "User-Agent": "Mozilla/5.0 (compatible; ZhiJie/4.0)" },
      signal: ctrl.signal,
    });
    clearTimeout(timer);
    if (!res.ok) return [];
    const html = await res.text();
    const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
    const pageTitle = titleMatch ? stripHtml(titleMatch[1]).slice(0, 60) : params.radarTitle;
    const cleanBody = stripHtml(html).slice(0, 260);
    const contentHash = crypto.createHash("sha256").update(cleanBody).digest("hex").slice(0, 8);
    const host = new URL(url).hostname.replace(/^www\./, "");

    return [
      {
        title: `【官网盯梢】${pageTitle}`,
        snippet: `页面指纹 #${contentHash} · 实时抓取摘要：${cleanBody.slice(0, 140)}`,
        url,
        sourceName: `${host} 官网直连`,
        radarId: params.radarId,
        radarTitle: params.radarTitle,
        category: params.category,
      },
    ];
  } catch {
    return [];
  }
}

/**
 * 零 API Key 也能实时抓全网最新干货：并行拉取精选公开中文 RSS 并按用户雷达关键词+职业精准打分排序！
 */
export async function fetchCuratedLiveRssHits(params: {
  radars: Array<{
    id: string;
    title: string;
    category: string;
    keywords: string[];
    targetUrl?: string;
  }>;
  profession: string;
  likedTopics: string[];
}): Promise<RawSearchHit[]> {
  const hits: RawSearchHit[] = [];

  // 1. 优先并行抓用户指定的官网 / 自定义 RSS 地址
  const customMonitors = params.radars
    .filter((r) => r.targetUrl && /^https?:\/\//i.test(r.targetUrl))
    .slice(0, 3)
    .map((r) =>
      monitorTargetUrl({
        targetUrl: r.targetUrl!,
        radarId: r.id,
        radarTitle: r.title,
        category: r.category,
      })
    );

  // 2. 并行拉取精选「国内 + 国际」公开源（各取 3 个，单源 4.2s 超时保护，全面扩大内容获取范围！）
  const activeCategories = new Set(params.radars.map((r) => r.category));
  const matchFeeds = CURATED_RSS_FEEDS.filter(
    (f) => f.categories.some((c) => activeCategories.has(c)) || activeCategories.size === 0
  );
  const domesticFeeds = matchFeeds.filter((f) => f.region === "domestic").slice(0, 3);
  const globalFeeds = matchFeeds.filter((f) => f.region === "global").slice(0, 3);
  const candidateFeeds = [...domesticFeeds, ...globalFeeds];

  const feedPromises = candidateFeeds.map(async (feedMeta) => {
    try {
      const feed = await rssParser.parseURL(feedMeta.url);
      return (feed.items || []).slice(0, 8).map((item) => ({
        feedName: feedMeta.name,
        region: feedMeta.region,
        title: (item.title || "").trim(),
        snippet: stripHtml(item.contentSnippet || item.content || item.summary || "").slice(0, 200),
        url: item.link || feedMeta.url,
      }));
    } catch {
      return [];
    }
  });

  const [customResults, feedResults] = await Promise.all([
    Promise.all(customMonitors),
    Promise.all(feedPromises),
  ]);

  for (const group of customResults) hits.push(...group);

  const allArticles = feedResults.flat().filter((a) => a.title.length >= 5);
  if (allArticles.length === 0 || params.radars.length === 0) {
    return hits;
  }

  // 按用户职业 + 各雷达关键词 + 点赞偏好给真实实时文章做相关度打分
  const scored = allArticles.map((art) => {
    const text = `${art.title} ${art.snippet}`.toLowerCase();
    let bestScore = 0;
    let bestRadar = params.radars[0];

    for (const r of params.radars) {
      let sc = 0;
      for (const kw of r.keywords) {
        const cleanKw = kw.trim().toLowerCase();
        if (cleanKw.length >= 2 && text.includes(cleanKw)) sc += 5;
        // 拆双字词做中文模糊命中
        for (let i = 0; i <= cleanKw.length - 2; i += 2) {
          const bi = cleanKw.slice(i, i + 2);
          if (bi.length === 2 && !/最新|动态|通知|政策|攻略/.test(bi) && text.includes(bi)) {
            sc += 1.2;
          }
        }
      }
      if (sc > bestScore) {
        bestScore = sc;
        bestRadar = r;
      }
    }

    for (const liked of params.likedTopics) {
      if (liked.length >= 2 && text.includes(liked.toLowerCase())) bestScore += 2;
    }
    if (params.profession && text.includes(params.profession.slice(0, 2).toLowerCase())) {
      bestScore += 2;
    }

    return { art, score: bestScore, radar: bestRadar };
  });

  scored.sort((a, b) => b.score - a.score);

  // 严格相关度门槛（score >= 3 才收录），绝不把无关科技水文塞进跑步/雅思/考研用户的晨报！
  for (const s of scored.filter((item) => item.score >= 3).slice(0, 3)) {
    hits.push({
      title: s.art.region === "global" && !s.art.title.includes("【国际】")
        ? `【国际】${s.art.title}`
        : s.art.title,
      snippet: s.art.snippet || s.art.title,
      url: s.art.url,
      sourceName: `${s.art.feedName} · ${s.art.region === "global" ? "国际一手" : "国内实时"}`,
      radarId: s.radar.id,
      radarTitle: s.radar.title,
      category: s.radar.category,
    });
  }

  return hits;
}
