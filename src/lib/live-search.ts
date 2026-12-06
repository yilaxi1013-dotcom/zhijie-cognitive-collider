import Parser from "rss-parser";
import { isSafeExternalUrl } from "./url-guard";
import { searchZhihuOfficialGlobalWeb } from "./zhihu-adapter";

export interface LiveWebResult {
  title: string;
  snippet: string;
  url: string;
  sourceName: string;
  region: "domestic" | "global";
  kind: "news" | "web" | "wiki";
  publishedAt?: string;
}

const rssParser = new Parser({
  timeout: 4500,
  headers: {
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
    Accept: "application/rss+xml, application/xml, text/xml, */*",
  },
});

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

/**
 * 从用户大白话中提取干净的中文主检索词 + 英文国际检索词（支持任意领域，不局限于预设！）
 */
export function buildDualSearchQueries(rawInput: string): {
  zhQuery: string;
  globalQuery: string;
} {
  // 去掉偏好后缀，聚焦用户核心意图
  const core = rawInput
    .replace(/（定制偏好：[\s\S]*?）/g, "")
    .replace(/请(彻底)?区分[^，。！？；\n]*/g, "")
    .replace(/不要[^，。！？；\n]*/g, "")
    .replace(/别发[^，。！？；\n]*/g, "")
    .trim();

  // 提取英文术语/考试代号（如 CET-6, IELTS, DELF B2, CFA, 10K, Python, AWS）
  const enTokens = (core.match(/[A-Za-z][A-Za-z0-9.+#-]{1,18}|\b\d+[KkMm]\b|\b408\b/g) || [])
    .filter((t) => !/^(http|https|www|com|cn|app|pro)$/i.test(t))
    .slice(0, 4);

  // 提取核心中文短语（去掉口语连接词）
  const zhClean = core
    .replace(/我是|我在|我要|我想|准备|冲刺|希望你|帮我|给我|平时怕错过|平时|每天|提供|推送|推荐|大家都在用|比较多的|人数最多|往年真题|学习建议|权威网址|官网|计划|资讯|国内外|双轨|以及|或者|同时|并且|一个|这个|那个/g, " ")
    .replace(/[，。！？、；：（）()【】\[\]"'“”‘’\n\r\t]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  const zhTokens = zhClean
    .split(" ")
    .filter((w) => w.length >= 2)
    .slice(0, 4);

  const zhQuery = [...new Set([...enTokens.slice(0, 2), ...zhTokens])].join(" ").slice(0, 42) || core.slice(0, 30);

  // 构造国际检索词：若用户原话已有英文专词直接组合，否则做常见领域词映射到英文 + 保留核心词
  const enHints: string[] = [...enTokens];
  const mappings: Array<[RegExp, string]> = [
    [/服装搭配|穿搭|衣品|造型|配色|时尚|风格/, "minimalist fashion styling outfit lookbook YouTube Pinterest"],
    [/海外|出国|打工度假|whv|机会卡|工签|数字游民|环球小径|签证|留学/i, "working holiday visa 462 Germany Chancenkarte digital nomad official guide"],
    [/英语口语|学英语|英语听力|英语博主|背单词/, "English speaking fluency YouTube channels native podcast"],
    [/提示词注入|越狱|安全漏洞|隐私上报|CLI/i, "AI CLI prompt injection security audit"],
    [/蒸馏|开源模型|国模|SOTA|大模型|LLM|Agent/i, "LLM open weights benchmarks agent engineering"],
    [/内卷|卷不动|学历贬值|考公|上岸/, "hyper-competition credential inflation career"],
    [/35岁|裁员|失业|程序员|大厂|加班/, "tech layoffs ageism engineering career"],
    [/独立开发|出海|一人公司|副业|SaaS/i, "indie hacker SaaS distribution revenue"],
    [/机器人|具身智能|伦理|自动驾驶/, "humanoid robotics AI safety ethics regulation"],
    [/汽车|新能源|关税|禁令|芯片|半导体/, "EV tariffs semiconductor supply chain policy"],
    [/论文|造假|Nature|Science|科研|学术/i, "scientific reproducibility peer review research"],
    [/四级|六级|四六级/, "CET-6 China English exam"],
    [/雅思/, "IELTS preparation tips"],
    [/托福/, "TOEFL iBT preparation"],
    [/法语/, "French DELF learning"],
    [/日语|jlpt/i, "JLPT Japanese exam"],
    [/韩语|topik/i, "TOPIK Korean exam"],
    [/考研|研招/, "graduate entrance exam computer science"],
    [/短跑|百米|100米|200米/, "100m sprint training World Athletics"],
    [/10公里|十公里|10k/i, "10K race running training"],
    [/马拉松|半马|全马/, "marathon training running news"],
    [/游泳/, "swimming technique training"],
    [/网球/, "tennis training ATP WTA"],
    [/摄影/, "photography composition gear"],
    [/钢琴|吉他|音乐/, "piano practice conservatory"],
    [/烘焙|咖啡/, "specialty coffee baking"],
    [/量化|股票|基金|金融/, "quantitative finance CFA"],
    [/黑客松|全栈|开源|ai/i, "AI agent open source GitHub"],
    [/跨境|电商|亚马逊/, "cross border ecommerce Amazon TikTok"],
    [/省考|国考|公务员/, "public policy governance China"],
  ];
  for (const [re, mapped] of mappings) {
    if (re.test(core)) {
      enHints.push(mapped);
      break;
    }
  }
  const globalQuery =
    enHints.length > 0
      ? [...new Set(enHints)].join(" ").slice(0, 50)
      : `${zhQuery} global guide`;

  return { zhQuery, globalQuery };
}

async function fetchGoogleNewsRss(
  query: string,
  region: "domestic" | "global",
  limit = 4
): Promise<LiveWebResult[]> {
  if (!query.trim()) return [];
  const params =
    region === "domestic"
      ? `q=${encodeURIComponent(query)}&hl=zh-CN&gl=CN&ceid=CN:zh-Hans`
      : `q=${encodeURIComponent(query)}&hl=en-US&gl=US&ceid=US:en`;
  const url = `https://news.google.com/rss/search?${params}`;
  try {
    const feed = await rssParser.parseURL(url);
    return (feed.items || [])
      .slice(0, limit)
      .map((item) => {
        const rawTitle = cleanText(item.title || "");
        const parts = rawTitle.split(" - ");
        const sourcePart = parts.length > 1 ? parts[parts.length - 1].trim() : "";
        const cleanTitle = parts.length > 1 ? parts.slice(0, -1).join(" - ").trim() : rawTitle;
        const link = item.link || "";
        const safe = isSafeExternalUrl(link);
        return {
          title: cleanTitle.slice(0, 90),
          snippet: cleanText(item.contentSnippet || item.content || rawTitle).slice(0, 200),
          url: safe.ok && safe.normalized ? safe.normalized : url,
          sourceName: sourcePart
            ? `${sourcePart.slice(0, 16)} · ${region === "global" ? "国际实时" : "国内实时"}`
            : region === "global"
            ? "国际新闻实时源"
            : "国内新闻实时源",
          region,
          kind: "news" as const,
          publishedAt: item.pubDate || undefined,
        };
      })
      .filter((r) => r.title.length >= 4);
  } catch {
    return [];
  }
}

async function fetchWikipediaSummary(
  query: string,
  lang: "zh" | "en",
  limit = 2
): Promise<LiveWebResult[]> {
  if (!query.trim()) return [];
  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 3500);
    const res = await fetch(
      `https://${lang}.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(
        query
      )}&format=json&srlimit=${limit}`,
      {
        headers: { "User-Agent": "PantherPersonalIntel/2.0" },
        signal: ctrl.signal,
      }
    );
    clearTimeout(timer);
    if (!res.ok) return [];
    const data = (await res.json()) as {
      query?: { search?: Array<{ title: string; snippet: string }> };
    };
    return (data.query?.search || []).slice(0, limit).map((item) => ({
      title: item.title,
      snippet: cleanText(item.snippet).slice(0, 180),
      url: `https://${lang}.wikipedia.org/wiki/${encodeURIComponent(item.title.replace(/ /g, "_"))}`,
      sourceName: lang === "zh" ? "中文维基百科" : "Wikipedia",
      region: lang === "zh" ? "domestic" : "global",
      kind: "wiki" as const,
    }));
  } catch {
    return [];
  }
}

async function fetchBochaQuick(query: string, limit = 4): Promise<LiveWebResult[]> {
  const apiKey = (process.env.BOCHA_API_KEY || "").trim();
  if (!apiKey || !query.trim()) return [];
  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 6000);
    const res = await fetch("https://api.bochaai.com/v1/web-search", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({ query, freshness: "oneMonth", summary: true, count: limit }),
      signal: ctrl.signal,
    });
    clearTimeout(timer);
    if (!res.ok) return [];
    const data = (await res.json()) as {
      data?: {
        webPages?: {
          value?: Array<{ name?: string; snippet?: string; summary?: string; url?: string; siteName?: string }>;
        };
      };
    };
    return (data.data?.webPages?.value || [])
      .filter((p) => p.name && p.url && isSafeExternalUrl(p.url).ok)
      .map((p) => ({
        title: (p.name || "").slice(0, 80),
        snippet: (p.summary || p.snippet || "").slice(0, 200),
        url: p.url!,
        sourceName: p.siteName || "博查实时",
        region: /\.cn\b/i.test(p.url || "") ? ("domestic" as const) : ("global" as const),
        kind: "web" as const,
      }));
  } catch {
    return [];
  }
}

async function fetchCnBingWebSearch(
  query: string,
  defaultRegion: "domestic" | "global",
  limit = 6
): Promise<LiveWebResult[]> {
  if (!query.trim()) return [];
  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 4500);
    const res = await fetch(
      `https://cn.bing.com/search?q=${encodeURIComponent(query)}`,
      {
        headers: {
          "User-Agent":
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
          "Accept-Language": "zh-CN,zh;q=0.9,en;q=0.8",
        },
        signal: ctrl.signal,
      }
    );
    clearTimeout(timer);
    if (!res.ok) return [];
    const html = await res.text();
    const blocks = [...html.matchAll(/<li class="b_algo"[\s\S]*?<\/li>/g)];
    const results: LiveWebResult[] = [];

    for (const [block] of blocks) {
      if (results.length >= limit) break;
      const a = block.match(/<h2[^>]*>[\s\S]*?<a[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/i);
      if (!a) continue;
      let href = a[1].replace(/&amp;/g, "&");
      const um = href.match(/[?&]u=a1([A-Za-z0-9_-]+)/);
      if (um) {
        try {
          href = Buffer.from(
            um[1].replace(/-/g, "+").replace(/_/g, "/"),
            "base64"
          ).toString("utf8");
        } catch {
          // keep original
        }
      }
      const safe = isSafeExternalUrl(href);
      const title = cleanText(a[2]).slice(0, 80);
      if (!safe.ok || !safe.normalized || title.length < 3) continue;
      if (/bing\.com\/ck\/|microsoft\.com\/bing/i.test(safe.normalized)) continue;

      const p = block.match(/<p[^>]*>([\s\S]*?)<\/p>/i);
      const snippet = cleanText(p ? p[1] : title).slice(0, 190);
      const host = new URL(safe.normalized).hostname.replace(/^www\./, "");
      const isDomesticHost =
        /\.cn$|\.edu\.cn$|\.gov\.cn$|zhihu|baidu|bilibili|csdn|chsi|neea|sspai|36kr|huxiu|douban|weibo|runchina|athletics\.org\.cn|163\.com|qq\.com|sina\.com|sohu\.com|xdf\.cn|koolearn/i.test(
          host
        );
      const region: "domestic" | "global" = isDomesticHost
        ? "domestic"
        : /\.(fr|uk|org|edu|gov|io|ai|de|jp|ca|au)$/i.test(host) ||
          /^[A-Za-z0-9\s:.,!?'"()\-–—\/]+$/.test(title)
        ? "global"
        : defaultRegion;

      results.push({
        title,
        snippet: snippet || title,
        url: safe.normalized,
        sourceName: `${host} · ${region === "global" ? "国际实时" : "国内实时"}`,
        region,
        kind: "web",
      });
    }
    return results;
  } catch {
    return [];
  }
}

async function fetchHackerNewsGlobal(query: string, limit = 2): Promise<LiveWebResult[]> {
  if (!query.trim()) return [];
  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 3200);
    const res = await fetch(
      `https://hn.algolia.com/api/v1/search?query=${encodeURIComponent(query)}&tags=story&hitsPerPage=${limit}`,
      { headers: { "User-Agent": "PantherPersonalIntel/2.0" }, signal: ctrl.signal }
    );
    clearTimeout(timer);
    if (!res.ok) return [];
    const json = (await res.json()) as {
      hits?: Array<{ title?: string; url?: string; objectID?: string }>;
    };
    return (json.hits || [])
      .map((h) => {
        const link = h.url || (h.objectID ? `https://news.ycombinator.com/item?id=${h.objectID}` : "");
        const safe = isSafeExternalUrl(link);
        return {
          title: (h.title || "").slice(0, 80),
          snippet: `Hacker News 国际热议：${(h.title || "").slice(0, 120)}`,
          url: safe.ok && safe.normalized ? safe.normalized : "",
          sourceName: "Hacker News · 国际实时",
          region: "global" as const,
          kind: "news" as const,
        };
      })
      .filter((x) => x.title.length >= 6 && Boolean(x.url));
  } catch {
    return [];
  }
}

async function fetchRedditGlobal(query: string, limit = 3): Promise<LiveWebResult[]> {
  if (!query.trim()) return [];
  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 3200);
    const res = await fetch(
      `https://www.reddit.com/search.json?q=${encodeURIComponent(query)}&sort=relevance&t=year&limit=${limit}`,
      {
        headers: { "User-Agent": "ZhiJie-ZhihuHackathonS3/4.0 (research aggregator)" },
        signal: ctrl.signal,
      }
    );
    clearTimeout(timer);
    if (!res.ok) return [];
    const json = (await res.json()) as {
      data?: {
        children?: Array<{
          data?: { title?: string; selftext?: string; permalink?: string; subreddit?: string; score?: number };
        }>;
      };
    };
    return (json.data?.children || [])
      .map((row) => {
        const d = row.data;
        if (!d?.title || !d.permalink) return null;
        const url = `https://www.reddit.com${d.permalink}`;
        return {
          title: d.title.slice(0, 82),
          snippet: cleanText(d.selftext || d.title).slice(0, 180) || `Reddit r/${d.subreddit || "all"} 实测讨论`,
          url,
          sourceName: `Reddit r/${d.subreddit || "global"} · 国际口碑`,
          region: "global" as const,
          kind: "web" as const,
        };
      })
      .filter((x): x is NonNullable<typeof x> => Boolean(x));
  } catch {
    return [];
  }
}

async function fetchHuggingFaceDailyMatch(query: string, limit = 2): Promise<LiveWebResult[]> {
  if (!/ai|llm|模型|开源|agent|多模态|推理|论文|qwen|deepseek|flux|mistral|gpt/i.test(query)) {
    return [];
  }
  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 3200);
    const res = await fetch("https://huggingface.co/api/daily_papers", {
      headers: { "User-Agent": "ZhiJie-ZhihuHackathonS3/4.0" },
      signal: ctrl.signal,
    });
    clearTimeout(timer);
    if (!res.ok) return [];
    const list = (await res.json()) as Array<{
      paper?: { id?: string; title?: string; summary?: string };
      title?: string;
    }>;
    return (Array.isArray(list) ? list : [])
      .slice(0, limit)
      .map((item) => {
        const pid = item.paper?.id;
        const title = cleanText(item.paper?.title || item.title || "").slice(0, 82);
        if (!pid || !title) return null;
        return {
          title,
          snippet: cleanText(item.paper?.summary || title).slice(0, 185),
          url: `https://huggingface.co/papers/${pid}`,
          sourceName: "Hugging Face Daily · 国际前沿",
          region: "global" as const,
          kind: "news" as const,
        };
      })
      .filter((x): x is NonNullable<typeof x> => Boolean(x));
  } catch {
    return [];
  }
}

/**
 * 面向任意用户输入主题的「国内 + 国际」全网实时联网检索（9 路并发：知乎全网官方 API + 博查 + Bing 双语 + HN + Reddit + HF Papers + Google News + 维基百科）
 * 用作实时 AI 深度分析（定制方案 / 圆桌对撞 / 每日巡检 / 博主重查）的真实 RAG 事实依据与真实 URL 底座。
 */
export async function searchLiveWebForTopic(
  rawInput: string,
  options?: { scope?: "dual" | "domestic" | "global" }
): Promise<{
  results: LiveWebResult[];
  zhQuery: string;
  globalQuery: string;
}> {
  const scope = options?.scope || "dual";
  const { zhQuery, globalQuery } = buildDualSearchQueries(rawInput);
  const isExamQuery = /考研|408|雅思|托福|四六级|四级|六级|考公|国考|省考|法语|delf|jlpt|cfa/i.test(rawInput);
  const domesticSuffix = isExamQuery ? "官网 真题 政策 指南" : "攻略 避坑 政策 经验";

  const tasks: Array<Promise<LiveWebResult[]>> = [
    // 第 1 优先级：知乎数据开放平台官方「全网实时搜索 API」(developer.zhihu.com/api/v1/content/global_search)
    searchZhihuOfficialGlobalWeb(scope === "global" ? globalQuery : zhQuery, undefined, 6)
      .then((items) =>
        items.map((it) => ({
          title: it.title,
          snippet: it.desc,
          url: it.url,
          sourceName: it.badge,
          region: it.region || "domestic",
          kind: "web" as const,
        }))
      )
      .catch(() => []),
    fetchBochaQuick(zhQuery, 5),
    // 中国大陆零代理直连实时检索（按主题智能后缀，不再给穿搭/海外误加“真题”！）
    scope === "global"
      ? Promise.resolve([])
      : fetchCnBingWebSearch(`${zhQuery} ${domesticSuffix}`, "domestic", 6),
    scope === "domestic"
      ? Promise.resolve([])
      : fetchCnBingWebSearch(`${globalQuery} official guide`, "global", 5),
    // 国际科技/社区/前沿论文多源并发扩容
    scope === "domestic" ? Promise.resolve([]) : fetchHackerNewsGlobal(globalQuery, 3),
    scope === "domestic" ? Promise.resolve([]) : fetchRedditGlobal(globalQuery, 3),
    scope === "domestic" ? Promise.resolve([]) : fetchHuggingFaceDailyMatch(rawInput, 2),
    scope === "global" ? Promise.resolve([]) : fetchGoogleNewsRss(zhQuery, "domestic", 4),
    scope === "domestic" ? Promise.resolve([]) : fetchGoogleNewsRss(globalQuery, "global", 4),
    fetchWikipediaSummary(zhQuery, "zh", 2),
  ];

  const groups = await Promise.all(tasks);
  const seen = new Set<string>();
  const merged: LiveWebResult[] = [];
  for (const g of groups) {
    for (const item of g) {
      const key = item.url.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      merged.push(item);
    }
  }

  return { results: merged.slice(0, 18), zhQuery, globalQuery };
}
