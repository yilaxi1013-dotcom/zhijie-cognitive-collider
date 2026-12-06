"use client";

import React, { useEffect, useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowUpRight,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  MapPin,
  Minus,
  Plus,
  RotateCcw,
  SlidersHorizontal,
} from "lucide-react";
import { NumberTicker, PixelLedSwitch } from "./MotionPrimitives";
import { useAppTheme } from "./ThemeContext";
import dynamic from "next/dynamic";

const ThreeEarthGlobe = dynamic(
  () => import("./ThreeEarthGlobe").then((m) => m.ThreeEarthGlobe),
  {
    ssr: false,
    loading: () => (
      <div className="w-full h-full flex flex-col items-center justify-center gap-2.5 bg-gradient-to-b from-[#EAF2FF] to-[#DCE9FF]">
        <div className="relative w-14 h-14 flex items-center justify-center">
          <div className="absolute inset-0 rounded-full border-2 border-[#3B82F6]/20 border-t-[#3B82F6] animate-spin" />
          <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[#38BDF8] via-[#3B82F6] to-[#6366F1] opacity-85 animate-pulse shadow-md" />
        </div>
        <span className="text-[11px] font-medium text-[#3B82F6]/80">3D 认知地球渲染中...</span>
      </div>
    ),
  }
);

export interface GeoDigestInputItem {
  id: string;
  title: string;
  summary: string;
  sourceName?: string;
  category?: string;
  url?: string;
}

export interface LiveDailyDigestInput {
  id: string;
  emoji: string;
  title: string;
  summary: string;
  city: string;
  country: string;
  lat: number;
  lon: number;
  sourceTag: string;
  url?: string;
  publishedLabel?: string;
}

export interface ColliderGlobeProps {
  mode: "globe" | "filter";
  onModeChange: (mode: "globe" | "filter") => void;
  preferredChannel?: "all" | "opc" | "global_lane" | "zhihu" | "growth";
  // 全球知识日报真实数据流（优先当日实时抓取新闻）
  liveDigest?: LiveDailyDigestInput[];
  briefings?: GeoDigestInputItem[];
  hotItems?: GeoDigestInputItem[];
  onCollideTopic?: (topic: string, excerpt?: string, url?: string) => void;
  onToast?: (msg: string) => void;
  // 观点分歧基础指标
  topicTitle?: string;
  consensusPct: number;
  contrarianPct: number;
  blindspotTag?: string;
  insightQuote?: string;
  evidenceGrade?: "A" | "B" | "C" | "D";
  onOpenCollision?: () => void;
  // 热榜去水模式数据
  filteredHotPct: number;
  hotNoiseCount: number;
  totalHotFetched: number;
  hotSignalCount: number;
}

interface GeoCitySpec {
  city: string;
  country: string;
  lat: number;
  lon: number;
}

interface GeoDigestEntry {
  id: string;
  emoji: string;
  channel: "opc" | "global_lane" | "zhihu" | "growth";
  title: string;
  summary: string;
  city: string;
  country: string;
  lat: number;
  lon: number;
  sourceTag: string;
  url?: string;
}

const CITY_GEO_RULES: Array<{ pattern: RegExp; geo: GeoCitySpec; emoji: string }> = [
  {
    pattern: /千问|Qwen|阿里|通义|阿里云|杭州|DeepSeek|宇树/i,
    geo: { city: "杭州", country: "中国", lat: 30.27, lon: 120.15 },
    emoji: "🧩",
  },
  {
    pattern: /腾讯|华为|大湾区|深圳|香港|比亚迪|大疆/i,
    geo: { city: "深圳", country: "中国", lat: 22.54, lon: 114.06 },
    emoji: "⚡",
  },
  {
    pattern: /自然资源|发改委|广电|教育部|研招|北京|字节|百度|智谱|Kimi|知乎|两部门|政策/i,
    geo: { city: "北京", country: "中国", lat: 39.9, lon: 116.4 },
    emoji: "🌐",
  },
  {
    pattern: /上海|MiniMax|阶跃|商汤|浦东/i,
    geo: { city: "上海", country: "中国", lat: 31.23, lon: 121.47 },
    emoji: "🏙️",
  },
  {
    pattern: /Mistral|Crashtral|法国|巴黎|DELF|法语/i,
    geo: { city: "巴黎", country: "法国", lat: 48.86, lon: 2.35 },
    emoji: "🚗",
  },
  {
    pattern: /Black Forest|FLUX|德国|慕尼黑|柏林/i,
    geo: { city: "慕尼黑", country: "德国", lat: 48.14, lon: 11.58 },
    emoji: "🎨",
  },
  {
    pattern: /剑桥|雅思|IELTS|伦敦|BBC|DeepMind|英国/i,
    geo: { city: "伦敦", country: "英国", lat: 51.51, lon: -0.13 },
    emoji: "🎓",
  },
  {
    pattern: /Anthropic|纳斯达克|华尔街|纽约|美股|ETS/i,
    geo: { city: "纽约", country: "美国", lat: 40.71, lon: -74.01 },
    emoji: "📈",
  },
  {
    pattern: /Baseten|OpenAI|英伟达|NVIDIA|硅谷|旧金山|GitHub|Hacker News|Google|Meta|YouTube/i,
    geo: { city: "旧金山", country: "美国", lat: 37.77, lon: -122.42 },
    emoji: "💰",
  },
  {
    pattern: /东京|日本|索尼|任天堂/i,
    geo: { city: "东京", country: "日本", lat: 35.68, lon: 139.69 },
    emoji: "🗾",
  },
  {
    pattern: /新加坡|东南亚|跨境/i,
    geo: { city: "新加坡", country: "新加坡", lat: 1.35, lon: 103.82 },
    emoji: "🧭",
  },
];

// 精选全球每日知识标杆条目（OPC / AI / 产业一线），与实时知乎热榜/个人简报融合
const CURATED_OPC_DIGEST: GeoDigestEntry[] = [
  {
    id: "opc-qwen",
    emoji: "🧩",
    channel: "opc",
    title: "千问开放 Qwen4-35B-A3B 权重",
    summary: "350 亿总参、38 亿激活，Apache 2.0 协议，原生图文视频输入、百万上下文，附 GGUF 量化版。",
    city: "杭州",
    country: "中国",
    lat: 30.27,
    lon: 120.15,
    sourceTag: "AI 开源",
  },
  {
    id: "opc-baseten",
    emoji: "💰",
    channel: "opc",
    title: "推理 Infra 公司 Baseten 完成 30 亿美元 G 轮",
    summary: "投后估值 300 亿美元，Sands 与 Altimeter 领投，英伟达、CapitalG 参投；年化营收翻三倍。",
    city: "旧金山",
    country: "美国",
    lat: 37.77,
    lon: -122.42,
    sourceTag: "海外融资",
  },
  {
    id: "opc-mistral",
    emoji: "🚗",
    channel: "opc",
    title: "Mistral 发布首个物理基础模型 Crashtral",
    summary: "面向整车碰撞仿真，秒级预测结构形变，泛化到新车型可省近半模拟次数；计划明年 1 月开源。",
    city: "巴黎",
    country: "法国",
    lat: 48.86,
    lon: 2.35,
    sourceTag: "欧洲前沿",
  },
  {
    id: "opc-anthropic",
    emoji: "📈",
    channel: "opc",
    title: "Anthropic 将纳入纳斯达克 100 指数",
    summary: "按快速纳入机制生效，标志 AI 头部基础模型正式进入全球主流科技权重股行列。",
    city: "纽约",
    country: "美国",
    lat: 40.71,
    lon: -74.01,
    sourceTag: "资本市场",
  },
  {
    id: "opc-policy",
    emoji: "🌐",
    channel: "opc",
    title: "两部门印发「AI + 自然资源」实施意见",
    summary: "自然资源部、发改委布局「5+8+1」应用体系，2028 年建成重点数据集、大模型与智能体。",
    city: "北京",
    country: "中国",
    lat: 39.9,
    lon: 116.4,
    sourceTag: "国内政策",
  },
  {
    id: "opc-flux",
    emoji: "🎨",
    channel: "opc",
    title: "Black Forest Labs 发布 FLUX 3.1 Image",
    summary: "支持蒙版局部编辑：框选区域再描述修改，区域外像素保持不变，支持 4K 输出。",
    city: "慕尼黑",
    country: "德国",
    lat: 48.14,
    lon: 11.58,
    sourceTag: "视觉生成",
  },
];

// 融合「环球小径」官方溯源体系：为中国申请人核验的全球合法路径 + 资金/年龄/语言硬门槛 + 防骗警示
const CURATED_GLOBAL_LANE_DIGEST: GeoDigestEntry[] = [
  {
    id: "gl-au-462",
    emoji: "🦘",
    channel: "global_lane",
    title: "澳洲 462 打工度假签（大陆可申 · 5000名额/年）",
    summary: "18-30岁 · 雅思4.5(或PTE) · 约5000澳元存款 · 官方EOI抽签入池；前期约3-4万，通常3-4个月回本。",
    city: "悉尼",
    country: "澳大利亚",
    lat: -33.87,
    lon: 151.21,
    sourceTag: "immi.homeaffairs.gov.au",
    url: "https://immi.homeaffairs.gov.au/visas/getting-a-visa/visa-listing/work-holiday-462",
  },
  {
    id: "gl-de-chancenkarte",
    emoji: "🧭",
    channel: "global_lane",
    title: "德国机会卡 Chancenkarte（无需提前拿 Offer）",
    summary: "认可学历+德语A1或英语B2 · 自保金约1.2万欧/年 · 最长赴德求职1-2年，期间合法每周打工20小时。",
    city: "柏林",
    country: "德国",
    lat: 52.52,
    lon: 13.4,
    sourceTag: "make-it-in-germany.com",
    url: "https://www.make-it-in-germany.com/en/visa-residence/types/job-search-opportunity-card",
  },
  {
    id: "gl-nz-whs",
    emoji: "🥝",
    channel: "global_lane",
    title: "新西兰中国打工度假 WHS（1000名额/年）",
    summary: "18-30岁 · 雅思5.5(PTE 42) · 高中及以上 · 4200纽币资金证明；先到先得拼手速，单雇主最长6个月。",
    city: "奥克兰",
    country: "新西兰",
    lat: -36.85,
    lon: 174.76,
    sourceTag: "immigration.govt.nz",
    url: "https://www.immigration.govt.nz/new-zealand-visas/visas/visa/china-working-holiday-visa",
  },
  {
    id: "gl-ie-csep",
    emoji: "🍀",
    channel: "global_lane",
    title: "爱尔兰关键技能工签 CSEP（无年龄上限）",
    summary: "获紧缺职业Offer即可申办 · 满21个月直转Stamp 4长期居留不再绑雇主 · 英语国家高薪科技枢纽。",
    city: "都柏林",
    country: "爱尔兰",
    lat: 53.35,
    lon: -6.26,
    sourceTag: "enterprise.gov.ie",
    url: "https://enterprise.gov.ie/en/what-we-do/workplace-and-skills/employment-permits/permit-types/critical-skills-employment-permit/",
  },
  {
    id: "gl-ae-job",
    emoji: "🏙️",
    channel: "global_lane",
    title: "阿联酋迪拜求职访问签（60-120天无担保入境）",
    summary: "本科+MOHRE技能1-3级或世界前500毕业生可申 · 零个税枢纽 · 入境面谈拿Offer后再转工作居留。",
    city: "迪拜",
    country: "阿联酋",
    lat: 25.2,
    lon: 55.27,
    sourceTag: "u.ae 官方门户",
    url: "https://u.ae/en/information-and-services/visa-and-emirates-id/visit-visas/job-exploration-visa",
  },
  {
    id: "gl-uk-yms-warn",
    emoji: "🛡️",
    channel: "global_lane",
    title: "⚠️ 防骗警示：英国 YMS 青年流动计划（大陆暂不适用）",
    summary: "2026年官方名单含港澳台等13地但不含中国大陆护照！谨防黑中介收费代抢，正规路径为学生签+毕业工签。",
    city: "伦敦",
    country: "英国",
    lat: 51.51,
    lon: -0.13,
    sourceTag: "gov.uk 防骗核验",
    url: "https://www.gov.uk/youth-mobility/eligibility",
  },
];

function inferGeo(text: string, fallbackIdx: number): { geo: GeoCitySpec; emoji: string } {
  for (const rule of CITY_GEO_RULES) {
    if (rule.pattern.test(text)) {
      return { geo: rule.geo, emoji: rule.emoji };
    }
  }
  const defaults: Array<{ geo: GeoCitySpec; emoji: string }> = [
    { geo: { city: "北京", country: "中国", lat: 39.9, lon: 116.4 }, emoji: "🔥" },
    { geo: { city: "深圳", country: "中国", lat: 22.54, lon: 114.06 }, emoji: "⚡" },
    { geo: { city: "上海", country: "中国", lat: 31.23, lon: 121.47 }, emoji: "💡" },
    { geo: { city: "旧金山", country: "美国", lat: 37.77, lon: -122.42 }, emoji: "🌍" },
  ];
  return defaults[fallbackIdx % defaults.length];
}


const CHANNEL_STORAGE_KEY = "zhijie_globe_channel_v1";

/**
 * 旗舰「全球地理知识日报 × 热榜去水」双模光学仪
 * - 模式 1（全球日报）：可定制频道 + 每日干货地理标点（点哪条，3D 地球直飞发布/发生城市！）+ 一键复制 OPC 格式日报 + 一键对撞拆解
 * - 模式 2（热榜去水）：黑夜低饱和哑光 / 白天鲜活薄荷绿总览 + 4 列建筑斜纹交互柱图
 */
export function CognitiveColliderGlobe({
  mode,
  onModeChange,
  preferredChannel,
  liveDigest = [],
  briefings = [],
  hotItems = [],
  onCollideTopic,
  onToast,
  filteredHotPct,
  hotNoiseCount,
  totalHotFetched,
  hotSignalCount,
}: ColliderGlobeProps) {
  const { isDark } = useAppTheme();
  const [zoom, setZoom] = useState(1);
  const [resetTick, setResetTick] = useState(0);
  const [channel, setChannel] = useState<"all" | "opc" | "global_lane" | "zhihu" | "growth">("opc");
  const [customKeyword, setCustomKeyword] = useState("");
  const [showCustomize, setShowCustomize] = useState(false);
  const [expandDigestList, setExpandDigestList] = useState(false);
  const [copiedDigest, setCopiedDigest] = useState(false);
  const [activeBarIdx, setActiveBarIdx] = useState<number>(1);

  useEffect(() => {
    if (preferredChannel) {
      setChannel(preferredChannel);
      return;
    }
    try {
      const saved = window.localStorage.getItem(CHANNEL_STORAGE_KEY);
      if (
        saved === "all" ||
        saved === "opc" ||
        saved === "global_lane" ||
        saved === "zhihu" ||
        saved === "growth"
      ) {
        setChannel(saved);
      }
    } catch {
      // ignore
    }
  }, [preferredChannel]);

  const handleSelectChannel = (next: "all" | "opc" | "global_lane" | "zhihu" | "growth") => {
    setChannel(next);
    try {
      window.localStorage.setItem(CHANNEL_STORAGE_KEY, next);
    } catch {
      // ignore
    }
  };

  // 将当日实时全网新闻、知乎热榜、环球路径与个人情报简报融合成带经纬度坐标的地理知识流
  const allEntries = useMemo<GeoDigestEntry[]>(() => {
    const todayLiveOpcEntries: GeoDigestEntry[] =
      liveDigest.length > 0
        ? [
            ...liveDigest.slice(0, 7).map((item) => ({
              id: item.id,
              emoji: item.emoji || "🌐",
              channel: "opc" as const,
              title: item.title,
              summary: item.summary,
              city: item.city,
              country: item.country,
              lat: item.lat,
              lon: item.lon,
              sourceTag: item.sourceTag,
              url: item.url,
            })),
            ...(liveDigest.length < 5
              ? CURATED_OPC_DIGEST.slice(0, 6 - liveDigest.length)
              : []),
          ]
        : CURATED_OPC_DIGEST;

    const zhihuEntries: GeoDigestEntry[] = hotItems.slice(0, 4).map((item, i) => {
      const { geo, emoji } = inferGeo(`${item.title} ${item.summary}`, i);
      return {
        id: `zh-${item.id}`,
        emoji,
        channel: "zhihu",
        title: item.title,
        summary: item.summary || "知乎实时高赞热议，点击右侧按钮拉起三方专家圆桌查证拆坑。",
        city: geo.city,
        country: geo.country,
        lat: geo.lat,
        lon: geo.lon,
        sourceTag: "知乎热榜",
        url: item.url,
      };
    });

    const growthEntries: GeoDigestEntry[] = briefings.slice(0, 4).map((b, i) => {
      const { geo, emoji } = inferGeo(`${b.title} ${b.summary} ${b.sourceName || ""}`, i + 2);
      return {
        id: `br-${b.id}`,
        emoji,
        channel: "growth",
        title: b.title,
        summary: b.summary,
        city: geo.city,
        country: geo.country,
        lat: geo.lat,
        lon: geo.lon,
        sourceTag: b.sourceName || "专属追踪",
        url: b.url,
      };
    });

    return [
      ...todayLiveOpcEntries,
      ...CURATED_GLOBAL_LANE_DIGEST,
      ...zhihuEntries,
      ...growthEntries,
    ];
  }, [liveDigest, briefings, hotItems]);

  const visibleEntries = useMemo(() => {
    let list =
      channel === "all"
        ? allEntries
        : allEntries.filter((e) => e.channel === channel);
    const kw = customKeyword.trim().toLowerCase();
    if (kw) {
      const matched = allEntries.filter((e) =>
        `${e.title} ${e.summary} ${e.city} ${e.sourceTag}`.toLowerCase().includes(kw)
      );
      if (matched.length > 0) list = matched;
    }
    return list.length > 0 ? list : CURATED_OPC_DIGEST;
  }, [allEntries, channel, customKeyword]);

  const [activeEntryId, setActiveEntryId] = useState<string>(CURATED_OPC_DIGEST[0].id);

  useEffect(() => {
    if (!visibleEntries.some((e) => e.id === activeEntryId)) {
      setActiveEntryId(visibleEntries[0]?.id ?? "");
    }
  }, [visibleEntries, activeEntryId]);

  const activeEntry =
    visibleEntries.find((e) => e.id === activeEntryId) ?? visibleEntries[0];

  const todayMmDd = useMemo(() => {
    const d = new Date();
    return `${String(d.getMonth() + 1).padStart(2, "0")}.${String(d.getDate()).padStart(2, "0")}`;
  }, []);

  const handleCopyDailyDigest = async () => {
    const header = `📮 知界日报・${todayMmDd}`;
    const body = visibleEntries
      .slice(0, 6)
      .map((e) => `${e.emoji} ${e.title}（📍${e.city}）\n${e.summary}`)
      .join("\n");
    const tags = "#知界日报 #OPC #超级个体 #AI动态 #全球视野";
    const full = `${header}\n${body}\n${tags}`;
    try {
      await navigator.clipboard.writeText(full);
      setCopiedDigest(true);
      onToast?.("已复制今日地理知识日报！");
      setTimeout(() => setCopiedDigest(false), 2000);
    } catch {
      onToast?.("复制失败，请手动展开选中");
    }
  };

  // 4 根建筑斜纹交互柱（绑定实时热榜去水数据）
  const filterBars = useMemo(() => {
    const total = Math.max(1, totalHotFetched || 30);
    const noise = Math.max(0, hotNoiseCount);
    const sig = Math.max(0, hotSignalCount);
    const ratio = Math.min(100, Math.max(12, filteredHotPct));
    const deepCount = Math.max(1, Math.min(sig, Math.ceil(sig * 0.6)));
    return [
      {
        label: "吃瓜噪音",
        valueText: `${noise}条`,
        heightPct: Math.min(96, Math.max(28, Math.round((noise / total) * 100))),
        desc: `从 ${total} 条知乎热榜中实时拦截 ${noise} 条低质吃瓜与情绪水文`,
      },
      {
        label: "降噪率",
        valueText: `${ratio}%`,
        heightPct: Math.min(98, Math.max(38, ratio)),
        desc: `当前去水净化率 ${ratio}%，仅保留高信息密度与可实操议题`,
      },
      {
        label: "精选干货",
        valueText: `${sig}条`,
        heightPct: Math.min(88, Math.max(32, Math.round((sig / total) * 100) + 26)),
        desc: `直出 ${sig} 条硬核知乎干货，可一键拉起三方 AI 专家圆桌对撞`,
      },
      {
        label: "硬核深挖",
        valueText: `${deepCount}条`,
        heightPct: Math.min(78, Math.max(26, deepCount * 16)),
        desc: `含技术架构/真实避坑/海外对照的深度议题，点击下方列表即可开辩`,
      },
    ];
  }, [totalHotFetched, hotNoiseCount, hotSignalCount, filteredHotPct]);

  return (
    <section
      className={`relative rounded-[28px] overflow-hidden transition-colors ${
        isDark
          ? "bg-[#0D0F15] text-white border border-white/[0.08] shadow-[0_20px_42px_-18px_rgba(0,0,0,0.72)]"
          : "bg-white text-[#0E1016] border border-black/[0.07] shadow-[0_18px_40px_-16px_rgba(15,23,42,0.14)]"
      }`}
    >
      {/* 像素 LED 硬件物理拨动开关 */}
      <div className="relative z-10 px-3.5 pt-3.5 pb-2">
        <PixelLedSwitch
          isRight={mode === "filter"}
          onToggle={(right) => onModeChange(right ? "filter" : "globe")}
          leftLabel="全球日报"
          rightLabel="热榜去水"
          leftGlyph="globe"
          rightGlyph="filter"
        />
      </div>

      <AnimatePresence mode="wait">
        {mode === "globe" ? (
          <motion.div
            key="globe-view"
            initial={{ opacity: 0, scale: 0.985 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.985 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="px-3.5 pb-4 space-y-2.5"
          >
            {/* 频道定制条（用户可自选想看的每日全球知识主题） */}
            <div className="flex items-center justify-between gap-1.5">
              <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
                {(
                  [
                    { id: "opc" as const, label: "AI·OPC" },
                    { id: "global_lane" as const, label: "环球路径" },
                    { id: "zhihu" as const, label: "知乎热榜" },
                    { id: "growth" as const, label: "专属追踪" },
                    { id: "all" as const, label: "全部" },
                  ] as const
                ).map((ch) => {
                  const selected = channel === ch.id;
                  return (
                    <button
                      key={ch.id}
                      type="button"
                      onClick={() => handleSelectChannel(ch.id)}
                      className={`shrink-0 px-2.5 py-1 rounded-full text-[10.5px] font-medium transition tactile-press ${
                        selected
                          ? isDark
                            ? "bg-[#E4E7EE] text-[#090B10] font-semibold"
                            : "bg-[#0E1016] text-white font-semibold"
                          : isDark
                          ? "bg-white/[0.06] text-white/55 hover:text-white"
                          : "bg-[#F1F3F7] text-[#5A6170] hover:text-[#0E1016]"
                      }`}
                    >
                      {ch.label}
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => setShowCustomize((v) => !v)}
                className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 transition tactile-press ${
                  showCustomize || customKeyword
                    ? isDark
                      ? "bg-[#E4E7EE] text-[#090B10]"
                      : "bg-[#2563EB] text-white"
                    : isDark
                    ? "bg-white/[0.06] text-white/60 hover:text-white"
                    : "bg-[#F1F3F7] text-[#5A6170] hover:text-[#0E1016]"
                }`}
                title="定制关键词筛选"
                aria-label="定制关键词筛选"
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
              </button>
            </div>

            {showCustomize && (
              <div className="flex items-center gap-1.5 app-sheet">
                <input
                  value={customKeyword}
                  onChange={(e) => setCustomKeyword(e.target.value)}
                  placeholder="输入想筛选的关键词或城市（如：杭州 / 巴黎 / 开源）..."
                  className={`flex-1 rounded-full px-3 py-1.5 text-[11px] focus:outline-none border ${
                    isDark
                      ? "bg-white/[0.06] border-white/10 text-white placeholder:text-white/35"
                      : "bg-[#F5F6FA] border-black/[0.08] text-[#0E1016] placeholder:text-[#8C93A3]"
                  }`}
                />
                {customKeyword && (
                  <button
                    type="button"
                    onClick={() => setCustomKeyword("")}
                    className={`px-2.5 py-1.5 rounded-full text-[10.5px] font-medium ${
                      isDark ? "bg-white/10 text-white/75" : "bg-[#EAECEF] text-[#0E1016]"
                    }`}
                  >
                    清空
                  </button>
                )}
              </div>
            )}

            {/* Three.js 昼夜双版实景 3D 地球舱（白天：NASA Blue Marble + 飘逸云层 + 晴空氛围；黑夜：NASA 夜景 + 克制月光银） */}
            <div
              className={`relative rounded-[22px] overflow-hidden border transition-colors duration-300 ${
                isDark
                  ? "bg-gradient-to-b from-[#090B10] via-[#0B0E16] to-[#08090C] border-white/[0.08] keep-dark"
                  : "bg-gradient-to-b from-[#D4E7FF] via-[#E8F3FF] to-[#F4F9FF] border-[#93C5FD]/45 shadow-[inset_0_1px_0_rgba(255,255,255,0.85)]"
              }`}
            >
              <div className="pointer-events-none absolute top-2.5 left-3 z-20 flex items-center gap-1.5">
                <span
                  className={`px-2.5 py-0.5 rounded-full border text-[10px] font-mono font-semibold shadow-sm inline-flex items-center gap-1 ${
                    isDark
                      ? "bg-[#0D1018]/90 border-white/15 text-white"
                      : "bg-white/95 border-[#2563EB]/20 text-[#0E1016]"
                  }`}
                >
                  <MapPin
                    className={`w-2.5 h-2.5 ${isDark ? "text-[#93C5FD]" : "text-[#2563EB]"}`}
                  />
                  <span>
                    {activeEntry?.city} · {activeEntry?.country}
                  </span>
                </span>
              </div>

              <div className="absolute top-2.5 right-2.5 z-20 flex flex-col gap-1">
                <button
                  type="button"
                  onClick={() => setZoom((z) => Math.min(1.24, Number((z + 0.1).toFixed(2))))}
                  className={`w-6 h-6 rounded-full border flex items-center justify-center tactile-press transition ${
                    isDark
                      ? "bg-[#0D1018]/85 hover:bg-[#1B2030] border-white/15 text-white/90"
                      : "bg-white/95 hover:bg-white border-black/10 text-[#0E1016] shadow-sm"
                  }`}
                  aria-label="放大"
                >
                  <Plus className="w-3 h-3" />
                </button>
                <button
                  type="button"
                  onClick={() => setZoom((z) => Math.max(0.84, Number((z - 0.1).toFixed(2))))}
                  className={`w-6 h-6 rounded-full border flex items-center justify-center tactile-press transition ${
                    isDark
                      ? "bg-[#0D1018]/85 hover:bg-[#1B2030] border-white/15 text-white/90"
                      : "bg-white/95 hover:bg-white border-black/10 text-[#0E1016] shadow-sm"
                  }`}
                  aria-label="缩小"
                >
                  <Minus className="w-3 h-3" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setZoom(1);
                    setResetTick((t) => t + 1);
                  }}
                  className={`w-6 h-6 rounded-full border flex items-center justify-center tactile-press transition ${
                    isDark
                      ? "bg-[#0D1018]/85 hover:bg-[#1B2030] border-white/15 text-white/90"
                      : "bg-white/95 hover:bg-white border-black/10 text-[#0E1016] shadow-sm"
                  }`}
                  aria-label="归位"
                >
                  <RotateCcw className="w-2.5 h-2.5" />
                </button>
              </div>

              <ThreeEarthGlobe
                markers={visibleEntries.slice(0, 8).map((e) => ({
                  id: e.id,
                  city: e.city,
                  country: e.country,
                  emoji: e.emoji,
                  lat: e.lat,
                  lon: e.lon,
                }))}
                activeId={activeEntry?.id ?? ""}
                onSelect={(id) => setActiveEntryId(id)}
                zoom={zoom}
                resetTick={resetTick}
                isDark={isDark}
              />
            </div>

            {/* 城市地理坐标快选带（点击城市即驱动 3D 地球平滑飞向该地点！） */}
            <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
              {visibleEntries.slice(0, 6).map((item) => {
                const selected = item.id === activeEntry?.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveEntryId(item.id)}
                    className={`shrink-0 px-2.5 py-1 rounded-full text-[10.5px] font-medium inline-flex items-center gap-1 transition tactile-press border ${
                      selected
                        ? isDark
                          ? "bg-white/[0.14] border-white/30 text-white font-semibold"
                          : "bg-[#0E1016] border-[#0E1016] text-white font-semibold shadow-sm"
                        : isDark
                        ? "bg-white/[0.04] border-white/[0.07] text-white/60 hover:text-white"
                        : "bg-[#F4F5F9] border-black/[0.06] text-[#525866] hover:text-[#0E1016]"
                    }`}
                  >
                    <span>{item.emoji}</span>
                    <span>{item.city}</span>
                  </button>
                );
              })}
            </div>

            {/* 当前聚焦的地理知识卡片 */}
            {activeEntry && (
              <div
                className={`rounded-[18px] p-3 border space-y-2 transition-colors ${
                  isDark
                    ? "bg-white/[0.04] border-white/[0.08]"
                    : "bg-[#F6F7FB] border-black/[0.06]"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span
                        className={`px-1.5 py-0.5 rounded-md text-[9.5px] font-semibold ${
                          isDark
                            ? "bg-white/10 text-white/80"
                            : "bg-[#2563EB]/10 text-[#2563EB]"
                        }`}
                      >
                        📍 {activeEntry.city} · {activeEntry.sourceTag}
                      </span>
                    </div>
                    {activeEntry.url ? (
                      <a
                        href={activeEntry.url}
                        target="_blank"
                        rel="noreferrer"
                        className={`block text-[12.5px] font-bold leading-snug hover:underline ${
                          isDark ? "text-white" : "text-[#0E1016]"
                        }`}
                      >
                        {activeEntry.emoji} {activeEntry.title}
                      </a>
                    ) : (
                      <div
                        className={`text-[12.5px] font-bold leading-snug ${
                          isDark ? "text-white" : "text-[#0E1016]"
                        }`}
                      >
                        {activeEntry.emoji} {activeEntry.title}
                      </div>
                    )}
                    <p
                      className={`text-[11px] leading-[1.55] ${
                        isDark ? "text-white/65" : "text-[#525866]"
                      }`}
                    >
                      {activeEntry.summary}
                    </p>
                  </div>

                  {onCollideTopic && (
                    <button
                      type="button"
                      onClick={() =>
                        onCollideTopic(activeEntry.title, activeEntry.summary, activeEntry.url)
                      }
                      title="针对该动态启动三方对撞"
                      className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 tactile-press ${
                        isDark
                          ? "bg-[#E4E7EE] text-[#090B10]"
                          : "bg-[#0E1016] text-white"
                      }`}
                    >
                      <ArrowUpRight className="w-4 h-4" />
                    </button>
                  )}
                </div>

                {/* 📮 每日知识日报总览折叠条（支持一键展开全部 + 一键复制 OPC 日报格式！） */}
                <div
                  className={`pt-2 border-t flex items-center justify-between gap-2 ${
                    isDark ? "border-white/[0.08]" : "border-black/[0.06]"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setExpandDigestList((v) => !v)}
                    className={`inline-flex items-center gap-1 text-[11px] font-semibold transition ${
                      isDark ? "text-white/80 hover:text-white" : "text-[#0E1016]"
                    }`}
                  >
                    <span>
                      📮 知界日报・{todayMmDd}（{visibleEntries.slice(0, 6).length} 条）
                    </span>
                    {expandDigestList ? (
                      <ChevronUp className="w-3.5 h-3.5 opacity-65" />
                    ) : (
                      <ChevronDown className="w-3.5 h-3.5 opacity-65" />
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => void handleCopyDailyDigest()}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-medium transition tactile-press ${
                      isDark
                        ? "bg-white/[0.08] text-white/80 hover:bg-white/15"
                        : "bg-white border border-black/[0.08] text-[#0E1016] hover:bg-[#0E1016] hover:text-white"
                    }`}
                  >
                    {copiedDigest ? (
                      <>
                        <Check className="w-3 h-3" /> 已复制
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3" /> 复制日报
                      </>
                    )}
                  </button>
                </div>

                {expandDigestList && (
                  <div
                    className={`pt-1 divide-y app-sheet ${
                      isDark ? "divide-white/[0.06]" : "divide-black/[0.06]"
                    }`}
                  >
                    {visibleEntries.slice(0, 6).map((item) => {
                      const isCur = item.id === activeEntry.id;
                      return (
                        <div
                          key={item.id}
                          onClick={() => setActiveEntryId(item.id)}
                          className={`py-2 cursor-pointer flex items-start justify-between gap-2 rounded-lg px-1.5 transition ${
                            isCur
                              ? isDark
                                ? "bg-white/[0.06]"
                                : "bg-white"
                              : ""
                          }`}
                        >
                          <div className="min-w-0 space-y-0.5">
                            <div
                              className={`text-[11.5px] font-semibold leading-snug ${
                                isDark ? "text-white" : "text-[#0E1016]"
                              }`}
                            >
                              {item.emoji} {item.title}
                            </div>
                            <p
                              className={`text-[10.5px] leading-[1.5] line-clamp-2 ${
                                isDark ? "text-white/55" : "text-[#5A6170]"
                              }`}
                            >
                              {item.summary}
                            </p>
                          </div>
                          <span
                            className={`shrink-0 px-1.5 py-0.5 rounded font-mono text-[9.5px] ${
                              isDark
                                ? "bg-white/[0.08] text-white/70"
                                : "bg-[#EAECEF] text-[#0E1016]"
                            }`}
                          >
                            {item.city}
                          </span>
                        </div>
                      );
                    })}
                    <div
                      className={`pt-2 text-[9.5px] font-mono ${
                        isDark ? "text-white/40" : "text-[#8C93A3]"
                      }`}
                    >
                      #OPC #一人公司 #超级个体 #AI日报 #全球坐标
                    </div>
                  </div>
                )}
              </div>
            )}
          </motion.div>
        ) : (
          <motion.div
            key="filter-view"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="relative z-10 px-4 pt-2 pb-4 space-y-3.5"
          >
            {/* 净水总览卡：黑夜克制哑光钛灰，白天鲜活薄荷绿！ */}
            <div
              className={`rounded-[22px] p-4 space-y-3 transition-colors ${
                isDark
                  ? "bg-gradient-to-br from-[#1A1F24] to-[#12161B] text-[#EDF0F5] border border-white/[0.09]"
                  : "bg-gradient-to-br from-[#7CEFB7] via-[#5BD99E] to-[#3AC286] text-[#06070A] shadow-[0_14px_28px_-12px_rgba(58,194,134,0.45)]"
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold tracking-tight opacity-75">热榜净水总览</span>
                <span
                  className={`px-2 py-0.5 rounded-full font-mono text-[10px] font-bold ${
                    isDark ? "bg-white/[0.08] text-white/80" : "bg-black/10 text-[#06070A]"
                  }`}
                >
                  {hotNoiseCount}/{totalHotFetched} 过滤
                </span>
              </div>
              <div className="flex items-end justify-between gap-3">
                <div className="flex items-baseline gap-1">
                  <NumberTicker
                    value={filteredHotPct}
                    className="font-mono text-[42px] font-bold leading-none tracking-[-0.04em]"
                  />
                  <span className="font-mono text-[16px] font-bold">%</span>
                </div>
                <div className="flex-1 max-w-[146px] space-y-1.5 pb-1">
                  <div className="flex justify-between font-mono text-[10px] font-bold">
                    <span>干货 {hotSignalCount}条</span>
                    <span>+{Math.round(filteredHotPct * 0.14)}dB</span>
                  </div>
                  <div
                    className={`h-2 rounded-full overflow-hidden ${
                      isDark ? "bg-white/10" : "bg-black/15"
                    }`}
                  >
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${Math.max(12, filteredHotPct)}%` }}
                      transition={{ type: "spring", stiffness: 260, damping: 26 }}
                      className={`h-full rounded-full ${isDark ? "bg-[#8EB3A4]" : "bg-[#06070A]"}`}
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* 4 列建筑斜纹交互柱图 */}
            <div className="space-y-2">
              <div className="grid grid-cols-4 gap-2 items-end h-[112px] pt-2">
                {filterBars.map((bar, idx) => {
                  const active = activeBarIdx === idx;
                  return (
                    <button
                      key={bar.label}
                      type="button"
                      onClick={() => setActiveBarIdx(idx)}
                      className="h-full flex flex-col items-center justify-end gap-1.5 group focus:outline-none"
                    >
                      <span
                        className={`font-mono text-[10px] font-semibold px-1.5 py-0.5 rounded-full transition ${
                          active
                            ? isDark
                              ? "bg-[#E4E7EE] text-[#090B10]"
                              : "bg-[#34D399] text-[#06070A]"
                            : isDark
                            ? "text-white/45 group-hover:text-white"
                            : "text-[#8C93A3] group-hover:text-[#0E1016]"
                        }`}
                      >
                        {bar.valueText}
                      </span>
                      <div className="w-full flex-1 flex items-end">
                        <motion.div
                          initial={{ height: 0 }}
                          animate={{ height: `${bar.heightPct}%` }}
                          transition={{ type: "spring", stiffness: 320, damping: 26 }}
                          className={`w-full rounded-[14px] border transition-colors ${
                            active
                              ? isDark
                                ? "hatch-mint border-[#8EB3A4]/50"
                                : "hatch-mint border-[#34D399]"
                              : isDark
                              ? "hatch-dark border-white/[0.07] group-hover:border-white/20"
                              : "hatch-dark border-black/[0.06] group-hover:border-black/20"
                          }`}
                        />
                      </div>
                      <span
                        className={`text-[10px] truncate transition ${
                          active
                            ? isDark
                              ? "text-white font-semibold"
                              : "text-[#0E1016] font-semibold"
                            : isDark
                            ? "text-white/45"
                            : "text-[#8C93A3]"
                        }`}
                      >
                        {bar.label}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div
                className={`rounded-[14px] border px-3 py-2 text-[11px] leading-relaxed ${
                  isDark
                    ? "bg-white/[0.04] border-white/[0.08] text-white/70"
                    : "bg-[#F5F6FA] border-black/[0.06] text-[#525866]"
                }`}
              >
                {filterBars[activeBarIdx]?.desc}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
