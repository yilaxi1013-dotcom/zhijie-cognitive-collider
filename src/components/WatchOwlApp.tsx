"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { Drawer } from "vaul";
import { Toaster, toast } from "sonner";
import {
  Award,
  BookOpen,
  Briefcase,
  Check,
  ChevronRight,
  Cpu,
  ExternalLink,
  Flame,
  Globe,
  LayoutGrid,
  Lightbulb,
  Plus,
  Quote,
  Radar,
  RefreshCw,
  Search,
  ShieldAlert,
  Smartphone,
  Sparkles,
  ThumbsDown,
  ThumbsUp,
  X,
} from "lucide-react";
import type { AiProviderPreset } from "@/lib/llm-router";
import type {
  AiMessageView,
  AiModelConfig,
  DailyQuoteView,
  DomainAdviceItem,
  DomainResourceLink,
  PopularAppRec,
  StudyPlanPhase,
  SubscriptionPlanDef,
} from "@/lib/types";
import { AiAdvisorDrawer } from "./AiAdvisorDrawer";
import { BlueprintWizard } from "./BlueprintWizard";
import { CampaignsPanel, type CampaignView } from "./CampaignsPanel";
import { PantherHorizonDial, SilkWavePattern } from "./Instruments";
import { LuxeDock, type LuxeTabId } from "./LuxeDock";
import { OwlMark } from "./OwlMark";
import {
  TokenPayPanel,
  type BillingCycleView,
  type SubscriptionView,
  type TokenLogView,
} from "./TokenPayPanel";

interface BriefingView {
  id: string;
  urgency: "red_alert" | "high" | "trend";
  category_label: string;
  title: string;
  fact_summary: string;
  why_for_you: string;
  action_item: string;
  action_done: boolean;
  source_name: string;
  source_url: string;
  search_provider: string;
  feedback: number;
  created_at: string;
}

interface RadarView {
  id: string;
  title: string;
  category: string;
  keywords: string[];
  why_it_matters: string;
  target_url?: string;
  enabled: boolean;
  last_patrol_at: string | null;
}

interface AppStateDTO {
  user: {
    id: string;
    nickname: string;
    profession: string;
    domain_track: string;
    sub_focus: string;
    raw_input: string;
    summary_bio: string;
    coach_tone: string;
    push_schedule: string;
    noise_filters: string[];
    liked_topics: string[];
    muted_topics: string[];
    webhook_url: string;
    webhook_type: string;
    onboarding_done: boolean;
  };
  ai_config: AiModelConfig;
  ai_presets: AiProviderPreset[];
  ai_messages: AiMessageView[];
  authoritative_resources: DomainResourceLink[];
  past_papers: DomainResourceLink[];
  popular_apps: PopularAppRec[];
  practical_advice: DomainAdviceItem[];
  dossier_meta?: {
    ai_provider: string;
    is_live_ai: boolean;
    live_sources_count: number;
    generated_at: string | null;
  } | null;
  daily_quote: DailyQuoteView | null;
  weekly_plan: StudyPlanPhase[];
  radars: RadarView[];
  campaigns: CampaignView[];
  briefings: BriefingView[];
  subscription: SubscriptionView | null;
  billing_cycles: BillingCycleView[];
  token_logs: TokenLogView[];
  stats: {
    total_minutes_saved: number;
    total_noise_filtered: number;
    actions_completed: number;
    bocha_configured: boolean;
    cloud_llm_configured: boolean;
    alipay_mode: string;
  };
  plans: SubscriptionPlanDef[];
}

function sanitizeBrandCopy(raw: string): string {
  return (raw || "").replaceAll("枭探", "黑豹").replaceAll("WatchOwl", "PANTHER");
}

function cleanCategoryLabel(raw: string, urgency: BriefingView["urgency"]): string {
  const t = (raw || "").trim();
  if (/10公里|十公里|10K|5K/i.test(t)) return "10K 赛事";
  if (/短跑|100米|200米|百米/.test(t)) return "短跑赛事";
  if (/马拉松|半马|全马|长跑|防撞墙/.test(t)) return "马拉松";
  if (/田径|配速|路跑|跑步/.test(t)) return "跑步赛事";
  if (/雅思|四六级|托福|翻译/.test(t)) return "语言考务";
  if (/考研|研招|408|真题|大纲|备考|教资|省考/.test(t)) return "备考情报";
  if (/黑客松|比赛|赛事|蓝桥|奖金|PAYATHON/i.test(t)) return "赛事雷达";
  if (/跨境|选品|电商|亚马逊|TikTok|关税/i.test(t)) return "跨境前线";
  if (/开源|GitHub|AI|大模型|SaaS|开发/i.test(t)) return "科技前沿";
  if (/政策|法规|公告|新规|申论/.test(t)) return "政策风向";
  if (urgency === "red_alert") return t && t.length <= 5 ? t : "紧急预警";
  if (!t) return "精选";
  return t.length <= 5 ? t : t.slice(0, 4);
}

function cleanSourceLabel(raw: string): string {
  const s = sanitizeBrandCopy((raw || "").trim());
  if (!s) return "黑豹情报网";
  if (s.includes("可一键接")) return "黑豹多源精筛";
  return s;
}

function renderCardIcon(urgency: BriefingView["urgency"], label: string, cls: string) {
  if (urgency === "red_alert") return <ShieldAlert className={cls} />;
  if (/赛事|黑客松|短跑|10K|马拉松|跑步/.test(label)) return <Flame className={cls} />;
  if (/科技|开源|AI/.test(label)) return <Cpu className={cls} />;
  if (/求职|跨境/.test(label)) return <Briefcase className={cls} />;
  return <Radar className={cls} />;
}

function getCategoryAccent(label: string, urgency: BriefingView["urgency"], onDarkCard: boolean) {
  if (urgency === "red_alert") {
    return {
      orb: onDarkCard
        ? "bg-amber-400 text-[#0F172A]"
        : "bg-amber-50 text-amber-600 border border-amber-200/80",
      text: onDarkCard ? "text-amber-300" : "text-amber-600",
      dot: "bg-amber-500",
    };
  }
  if (/短跑|10K|马拉松|跑步|赛事/.test(label)) {
    return {
      orb: onDarkCard
        ? "bg-emerald-400 text-[#0F172A]"
        : "bg-emerald-50 text-emerald-600 border border-emerald-200/80",
      text: onDarkCard ? "text-emerald-300" : "text-emerald-600",
      dot: "bg-emerald-500",
    };
  }
  if (/语言|备考|考研|雅思|四六级/.test(label)) {
    return {
      orb: onDarkCard
        ? "bg-sky-400 text-[#0F172A]"
        : "bg-blue-50 text-blue-600 border border-blue-200/80",
      text: onDarkCard ? "text-sky-300" : "text-blue-600",
      dot: "bg-blue-500",
    };
  }
  if (/科技|开源|AI/.test(label)) {
    return {
      orb: onDarkCard
        ? "bg-indigo-400 text-white"
        : "bg-indigo-50 text-indigo-600 border border-indigo-200/80",
      text: onDarkCard ? "text-indigo-300" : "text-indigo-600",
      dot: "bg-indigo-500",
    };
  }
  return {
    orb: onDarkCard
      ? "bg-white text-[#0F172A]"
      : "bg-slate-100 text-slate-700 border border-slate-200/80",
    text: onDarkCard ? "text-white/75" : "text-slate-500",
    dot: "bg-slate-400",
  };
}

function getResourceBadgeStyle(badge: string): string {
  if (/报名|官网|查分|考务/.test(badge)) return "bg-blue-50 text-blue-600 border border-blue-100";
  if (/赛事|田协|国际|等级/.test(badge)) return "bg-emerald-50 text-emerald-600 border border-emerald-100";
  if (/配速|工具|模考|科学/.test(badge)) return "bg-indigo-50 text-indigo-600 border border-indigo-100";
  return "bg-amber-50 text-amber-700 border border-amber-100";
}

function isGlobalBriefing(b: BriefingView): boolean {
  return /【国际】|国际|BBC|Hacker News|Runner's World|World Athletics|IELTS|Cambridge|ETS|arXiv|OpenAI|GitHub|MIT|Strava|OECD/i.test(
    `${b.title} ${b.source_name} ${b.category_label}`
  );
}

export function WatchOwlApp() {
  const [state, setState] = useState<AppStateDTO | null>(null);
  const [tab, setTab] = useState<LuxeTabId>("blueprint");
  const [searchQuery, setSearchQuery] = useState("");
  const [onlyPriority, setOnlyPriority] = useState(false);
  const [regionFilter, setRegionFilter] = useState<"all" | "domestic" | "global">("all");
  const [dialMode, setDialMode] = useState<"signal" | "campaign">("signal");
  const [patrolling, setPatrolling] = useState(false);
  const [showRadarsDrawer, setShowRadarsDrawer] = useState(false);
  const [showPlaybookDrawer, setShowPlaybookDrawer] = useState(false);
  const [activeBriefingId, setActiveBriefingId] = useState<string | null>(null);
  const [aiDrawerOpen, setAiDrawerOpen] = useState(false);
  const [aiDrawerMode, setAiDrawerMode] = useState<"chat" | "model">("chat");
  const [aiInitialPrompt, setAiInitialPrompt] = useState<string>("");
  const [customUrlTitle, setCustomUrlTitle] = useState("");
  const [customUrl, setCustomUrl] = useState("");
  const [addingQuickAction, setAddingQuickAction] = useState(false);
  const [quickActionText, setQuickActionText] = useState("");
  const [activeQuote, setActiveQuote] = useState<DailyQuoteView | null>(null);
  const [quoteOffset, setQuoteOffset] = useState(0);
  const [seenQuoteAuthors, setSeenQuoteAuthors] = useState<string[]>([]);
  const [rotatingQuote, setRotatingQuote] = useState(false);
  const [clockText, setClockText] = useState("09:41");
  const [greetingText, setGreetingText] = useState("你好");
  const [todayDateLabel, setTodayDateLabel] = useState("今日");
  const [installPrompt, setInstallPrompt] = useState<{ prompt: () => Promise<void> } | null>(null);
  const mainRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (mainRef.current) {
      mainRef.current.scrollTop = 0;
    }
  }, [tab]);

  const showToast = useCallback((msg: string) => {
    toast(msg);
  }, []);

  const openAiDrawer = useCallback((mode: "chat" | "model" = "chat", prompt = "") => {
    setAiDrawerMode(mode);
    setAiInitialPrompt(prompt);
    setAiDrawerOpen(true);
  }, []);

  const loadState = useCallback(async (autoPickTab = false) => {
    const res = await fetch("/api/state", { cache: "no-store" });
    const data = await res.json();
    if (data.ok) {
      const dto = data as AppStateDTO;
      setState(dto);
      if (dto.daily_quote) {
        setActiveQuote(dto.daily_quote);
        setQuoteOffset(0);
      }
      if (autoPickTab) {
        setTab(data.user.onboarding_done ? "briefing" : "blueprint");
      }
    }
  }, []);

  const handleRotateQuote = async () => {
    setRotatingQuote(true);
    try {
      const nextOffset = quoteOffset + 1;
      const avoidList = activeQuote?.author
        ? Array.from(new Set([...seenQuoteAuthors, activeQuote.author])).slice(-6)
        : seenQuoteAuthors;
      const res = await fetch(
        `/api/quotes?offset=${nextOffset}&avoid=${encodeURIComponent(avoidList.join(","))}`,
        { cache: "no-store" }
      );
      const data = await res.json();
      if (res.ok && data.ok && data.quote) {
        const nextQ = data.quote as DailyQuoteView;
        setActiveQuote(nextQ);
        setSeenQuoteAuthors(
          Array.from(new Set([...avoidList, nextQ.author])).slice(-6)
        );
        setQuoteOffset(nextOffset);
      }
    } catch {
      showToast("获取激励名言失败，请重试");
    } finally {
      setRotatingQuote(false);
    }
  };

  useEffect(() => {
    const syncClock = () => {
      const now = new Date();
      const h = now.getHours();
      setGreetingText(h >= 5 && h < 12 ? "早安" : h >= 12 && h < 19 ? "午安" : "晚上好");
      setClockText(now.toLocaleTimeString("zh-CN", { hour: "2-digit", minute: "2-digit" }));
      setTodayDateLabel(
        now.toLocaleDateString("zh-CN", { month: "long", day: "numeric", weekday: "short" })
      );
    };
    syncClock();
    const timer = window.setInterval(syncClock, 30000);
    void loadState(true);

    const sp = new URLSearchParams(window.location.search);
    if (sp.get("tab") === "tokenpay") {
      setTab("tokenpay");
      if (sp.get("signed") === "1") {
        toast("支付宝 Token Pay 签约已同步生效！");
      } else if (sp.get("topup") === "1") {
        toast("应急 Token 电量加油包已到账！");
      }
      window.history.replaceState({}, "", "/");
    }
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }
    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as unknown as { prompt: () => Promise<void> });
    };
    window.addEventListener("beforeinstallprompt", onBeforeInstall);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("beforeinstallprompt", onBeforeInstall);
    };
  }, [loadState]);

  const handleRunPatrol = async () => {
    setPatrolling(true);
    try {
      const res = await fetch("/api/patrol/run", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ trigger_push: true }),
      });
      const data = await res.json();
      if (res.status === 402) {
        showToast(data.error);
        setTab("tokenpay");
        return;
      }
      if (!res.ok || !data.ok) {
        showToast(data.error || "巡检失败");
        return;
      }
      showToast(`黑豹静默巡检完成，滤除 ${data.noise_filtered} 条水文`);
      setTab("briefing");
      await loadState(false);
    } finally {
      setPatrolling(false);
    }
  };

  const handleBriefingUpdate = async (
    id: string,
    payload: { action_done?: boolean; feedback?: -1 | 0 | 1 }
  ) => {
    const res = await fetch(`/api/briefings/${id}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (res.ok) {
      if (payload.feedback === 1) showToast("已记录偏好，明日加权此类内容");
      else if (payload.feedback === -1) showToast("已写入降噪列表");
      else if (payload.action_done) showToast("微行动已完成");
      await loadState(false);
    }
  };

  const handleToggleRadar = async (radarId: string, enabled: boolean) => {
    await fetch("/api/radars", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "toggle", radar_id: radarId, enabled }),
    });
    await loadState(false);
  };

  const handleAddUrlRadar = async () => {
    const title = customUrlTitle.trim() || "官网公告监控";
    const url = customUrl.trim();
    if (!/^https?:\/\//i.test(url)) {
      showToast("请输入以 https:// 开头的官网或 RSS 地址");
      return;
    }
    const res = await fetch("/api/radars", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "create",
        title,
        target_url: url,
        why_it_matters: "官网/RSS 变更实时直连监控",
      }),
    });
    const data = await res.json();
    if (res.status === 402) {
      showToast(data.error);
      setTab("tokenpay");
      return;
    }
    if (res.ok && data.ok) {
      setCustomUrlTitle("");
      setCustomUrl("");
      showToast("已加入直连盯梢，轻点底部黑豹徽标立即巡检");
      await loadState(false);
    }
  };

  const handleAddQuickAction = async () => {
    const text = quickActionText.trim();
    if (text.length < 2) {
      showToast("请输入具体待办行动");
      return;
    }
    const res = await fetch("/api/briefings/quick-action", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action_item: text }),
    });
    const data = await res.json();
    if (res.ok && data.ok) {
      setQuickActionText("");
      setAddingQuickAction(false);
      showToast("已加入今日行动清单");
      await loadState(false);
    } else {
      showToast(data.error || "添加失败");
    }
  };

  const remainingTokenPct = state?.subscription
    ? Math.max(
        0,
        100 -
          Math.round(
            (state.subscription.token_used / Math.max(1, state.subscription.token_quota)) * 100
          )
      )
    : 100;

  const primaryCampaign = state?.campaigns[0] ?? null;

  const visibleBriefings = (state?.briefings ?? []).filter((b) => {
    if (onlyPriority && b.urgency !== "red_alert" && b.urgency !== "high") return false;
    const q = searchQuery.trim().toLowerCase();
    if (q) {
      return (
        b.title.toLowerCase().includes(q) ||
        b.fact_summary.toLowerCase().includes(q) ||
        b.category_label.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const galleryBriefings = visibleBriefings.filter((b) => {
    if (b.category_label === "个人待办") return false;
    if (regionFilter === "global") return isGlobalBriefing(b);
    if (regionFilter === "domestic") return !isGlobalBriefing(b);
    return true;
  });
  const activeBriefing = state?.briefings.find((b) => b.id === activeBriefingId) ?? null;

  const doneActionCount = (state?.briefings ?? []).filter((b) => b.action_done).length;
  const totalBriefings = state?.briefings.length ?? 0;
  const noiseFiltered = state?.stats.total_noise_filtered ?? 0;
  const signalPurityPct =
    noiseFiltered + totalBriefings > 0
      ? Math.min(
          99,
          Math.max(
            68,
            Math.round((noiseFiltered / (noiseFiltered + Math.max(1, totalBriefings))) * 100)
          )
        )
      : 92;

  const campDone = primaryCampaign
    ? primaryCampaign.milestones.filter((m) => m.completed).length
    : 0;
  const campPct =
    primaryCampaign && primaryCampaign.milestones.length > 0
      ? Math.round((campDone / primaryCampaign.milestones.length) * 100)
      : 28;

  const showCampaignOnDial = dialMode === "campaign" && Boolean(primaryCampaign);
  const darkStatusBar = tab === "briefing";

  return (
    <div className="min-h-[100dvh] w-full flex items-center justify-center sm:py-5 sm:px-4">
      <Toaster
        position="top-center"
        toastOptions={{
          style: {
            background: "rgba(15, 18, 25, 0.94)",
            backdropFilter: "blur(24px)",
            color: "#FFFFFF",
            border: "1px solid rgba(255, 255, 255, 0.14)",
            borderRadius: "999px",
            fontSize: "11.5px",
            padding: "8px 15px",
            maxWidth: "340px",
            boxShadow: "0 14px 32px rgba(15,23,42,0.28)",
          },
        }}
      />

      {/* 钛黑真机框 + 方案 A 雪瓷亮白明朗画布 */}
      <div className="relative w-full sm:w-[404px] h-[100dvh] sm:h-[min(808px,calc(100dvh-2.5rem))] sm:rounded-[48px] sm:p-[9px] sm:bg-gradient-to-b sm:from-[#363A44] sm:via-[#1B1E25] sm:to-[#0E1015] sm:titanium-chassis flex">
        <div className="relative flex-1 panther-canvas sm:rounded-[39px] flex flex-col overflow-hidden text-[#0F172A]">
          {/* 自适应原生状态栏（首页黑冠为白字，其余亮白页为深墨字） */}
          <div
            className={`hidden sm:flex items-center justify-between px-7 pt-2.5 pb-1 text-[10.5px] font-medium shrink-0 select-none transition-colors ${
              darkStatusBar
                ? "bg-[#0F1117] text-white/90"
                : "bg-transparent text-[#0F172A]/80"
            }`}
          >
            <span className="font-mono">{clockText}</span>
            <div className="w-[82px] h-[19px] rounded-full bg-[#0B0D12]" />
            <span className="inline-flex items-center gap-1.5 font-mono text-[10px]">
              <span>5G</span>
              <span
                className={`w-[18px] h-[9px] rounded-[2.5px] border p-[1.2px] inline-flex items-center ${
                  darkStatusBar ? "border-white/50" : "border-slate-900/45"
                }`}
              >
                <span
                  className={`h-full rounded-[1px] ${
                    darkStatusBar ? "bg-white" : "bg-[#0F172A]"
                  }`}
                  style={{ width: `${Math.max(25, remainingTokenPct)}%` }}
                />
              </span>
            </span>
          </div>

          {/* 非首页极轻亮白顶栏 */}
          {tab !== "briefing" && (
            <header className="px-5 pt-2 pb-2 flex items-center justify-between shrink-0 z-20">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-full crystal-orb flex items-center justify-center overflow-hidden shrink-0">
                  <img
                    src="/api/art/app_icon_panther"
                    alt="黑豹"
                    className="w-6 h-6 object-contain rounded-full"
                  />
                </div>
                <div className="min-w-0 leading-tight">
                  <div className="text-[10.5px] text-slate-400 truncate">{todayDateLabel}</div>
                  <div className="text-[13px] font-semibold tracking-[-0.015em] text-[#0F172A] truncate">
                    黑豹 <span className="font-normal text-slate-400 text-[11px] ml-0.5">PANTHER</span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => openAiDrawer("chat")}
                  className="h-8 px-2.5 rounded-full crystal-orb inline-flex items-center gap-1 text-[11px] font-medium text-[#2563EB] hover:text-[#1D4ED8] tactile-press"
                  title="打开黑豹内置 AI 参谋室"
                >
                  <Sparkles className="w-3 h-3" />
                  <span>AI</span>
                </button>
                {installPrompt && (
                  <button
                    type="button"
                    onClick={() => void installPrompt.prompt()}
                    className="w-8 h-8 rounded-full crystal-orb flex items-center justify-center text-slate-700 tactile-press"
                    title="安装到主屏幕"
                  >
                    <Smartphone className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </header>
          )}

          {/* 主内容滚动区 */}
          <main
            ref={mainRef}
            className={`flex-1 overflow-y-auto px-5 pb-32 no-scrollbar ${
              tab === "briefing" ? "pt-0" : "pt-2"
            }`}
          >
            {!state ? (
              <div className="h-full flex flex-col items-center justify-center gap-3 text-slate-400">
                <OwlMark className="w-9 h-9 animate-pulse" />
                <span className="text-[11px] tracking-[0.16em] uppercase font-mono">
                  PANTHER
                </span>
              </div>
            ) : (
              <motion.div
                key={tab}
                initial={{ opacity: 0, y: 5 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
              >
                {/* ================= TAB 1: 首页（方案A：曜黑丝纹顶冠 × 跨界白玻璃搜栏 × 亮白45刻度表盘 × 黑白撞色双卡画廊 × 宝石官方直达 × 极简行动清单） ================= */}
                {tab === "briefing" && (
                  <div className="space-y-4">
                    {/* 1. 黑豹曜黑丝纹顶冠 + 跨界悬浮纯白水晶搜索栏 */}
                    <div>
                      <div className="relative -mx-5 px-5 pt-3 pb-8 bg-gradient-to-br from-[#0F1117] via-[#151821] to-[#1D212D] rounded-b-[28px] overflow-hidden shadow-[0_14px_30px_-14px_rgba(15,23,42,0.38)]">
                        <SilkWavePattern />
                        <div className="relative z-10 flex items-center justify-between gap-2.5">
                          <div className="min-w-0 space-y-0.5">
                            <div className="text-[11px] text-white/60 truncate">
                              {greetingText}，{state.user.nickname} · {todayDateLabel}
                            </div>
                            <h1 className="text-[18px] font-semibold leading-[1.3] tracking-[-0.02em] text-white">
                              只留值得行动的信号
                            </h1>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => openAiDrawer("chat")}
                              className="w-9 h-9 rounded-full crystal-orb-dark flex items-center justify-center text-amber-300 hover:text-white tactile-press"
                              title="黑豹内置 AI 参谋室"
                              aria-label="黑豹 AI 参谋室"
                            >
                              <Sparkles className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setTab("tokenpay")}
                              className="w-9 h-9 rounded-full crystal-orb-dark flex items-center justify-center overflow-hidden ring-1 ring-white/25 tactile-press"
                              title="黑豹通行证"
                            >
                              <img
                                src="/api/art/app_icon_panther"
                                alt="黑豹"
                                className="w-7 h-7 object-contain"
                              />
                            </button>
                          </div>
                        </div>
                      </div>

                      {/* 跨界悬浮纯白玻璃搜索栏（半压黑冠与雪瓷白交界，视觉张力爆棚！） */}
                      <div className="-mt-5 relative z-20 flex items-center gap-2">
                        <div className="flex-1 h-11 rounded-[16px] bg-white/95 backdrop-blur-2xl border border-white px-3.5 flex items-center gap-2 shadow-[0_12px_28px_-10px_rgba(15,23,42,0.16),0_2px_6px_rgba(15,23,42,0.05)]">
                          <Search className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          <input
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            onKeyDown={(e) => {
                              if (
                                e.key === "Enter" &&
                                searchQuery.trim().length >= 2 &&
                                galleryBriefings.length === 0
                              ) {
                                openAiDrawer("chat", searchQuery.trim());
                              }
                            }}
                            placeholder="搜情报，或直接输入问黑豹 AI..."
                            className="flex-1 min-w-0 bg-transparent text-[12px] text-[#0F172A] placeholder:text-slate-400 focus:outline-none"
                          />
                          {searchQuery && (
                            <>
                              <button
                                type="button"
                                onClick={() => openAiDrawer("chat", searchQuery.trim())}
                                className="px-2 py-0.5 rounded-full apple-white-cta text-[10px] font-semibold shrink-0"
                              >
                                问AI
                              </button>
                              <button
                                type="button"
                                onClick={() => setSearchQuery("")}
                                className="text-slate-400 hover:text-slate-700"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </>
                          )}
                          <button
                            type="button"
                            onClick={() => setShowRadarsDrawer((v) => !v)}
                            className={`w-7 h-7 rounded-[10px] flex items-center justify-center shrink-0 tactile-press ${
                              showRadarsDrawer
                                ? "bg-[#2563EB] text-white"
                                : "bg-[#111318] text-white hover:bg-black"
                            }`}
                            title="筛选与雷达管理"
                          >
                            <LayoutGrid className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* 可折叠值守雷达与筛选抽屉 */}
                    {showRadarsDrawer && (
                      <div className="crystal-card rounded-[24px] p-4 space-y-3 app-sheet">
                        <div className="flex items-center justify-between">
                          <span className="text-[12px] font-semibold text-[#0F172A]">
                            雷达与过滤 · {state.radars.filter((r) => r.enabled).length}/
                            {state.radars.length}
                          </span>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => setOnlyPriority((v) => !v)}
                              className={`px-2.5 py-0.5 rounded-full text-[10.5px] font-medium transition ${
                                onlyPriority
                                  ? "apple-white-cta"
                                  : "bg-slate-100 text-slate-600"
                              }`}
                            >
                              仅看重点
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setShowRadarsDrawer(false);
                                setTab("blueprint");
                              }}
                              className="text-[11px] font-medium text-[#2563EB]"
                            >
                              定制 ›
                            </button>
                          </div>
                        </div>

                        <div className="divide-y divide-slate-900/[0.06]">
                          {state.radars.map((r) => (
                            <div
                              key={r.id}
                              className="py-2 flex items-center justify-between gap-2"
                            >
                              <span className="text-[12px] text-slate-700 truncate">{r.title}</span>
                              <button
                                type="button"
                                onClick={() => void handleToggleRadar(r.id, !r.enabled)}
                                className={`w-9 h-5 rounded-full p-0.5 transition-colors shrink-0 ${
                                  r.enabled ? "bg-[#111318]" : "bg-slate-200"
                                }`}
                                aria-label={r.enabled ? "休眠雷达" : "开启雷达"}
                              >
                                <span
                                  className={`block w-4 h-4 rounded-full bg-white transition-transform shadow-sm ${
                                    r.enabled ? "translate-x-4" : "translate-x-0"
                                  }`}
                                />
                              </button>
                            </div>
                          ))}
                        </div>

                        <div className="pt-2 border-t border-slate-900/[0.06] space-y-2">
                          <div className="flex items-center gap-1.5 text-[11px] text-slate-500">
                            <Globe className="w-3 h-3 text-[#2563EB]" />
                            直连盯梢官网公告页 / RSS
                          </div>
                          <div className="flex gap-1.5">
                            <input
                              value={customUrlTitle}
                              onChange={(e) => setCustomUrlTitle(e.target.value)}
                              placeholder="名称"
                              className="w-16 rounded-full bg-slate-100/90 border border-slate-200/80 px-2.5 py-1.5 text-[11.5px] text-[#0F172A] placeholder:text-slate-400 focus:outline-none"
                            />
                            <input
                              value={customUrl}
                              onChange={(e) => setCustomUrl(e.target.value)}
                              placeholder="https://..."
                              className="flex-1 min-w-0 rounded-full bg-slate-100/90 border border-slate-200/80 px-3 py-1.5 text-[11.5px] text-[#0F172A] placeholder:text-slate-400 focus:outline-none"
                            />
                            <button
                              type="button"
                              onClick={() => void handleAddUrlRadar()}
                              className="px-3 py-1.5 rounded-full apple-white-cta text-[11px] font-semibold shrink-0 tactile-press"
                            >
                              盯梢
                            </button>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* 2. 标志性高定设计符号：亮白釉面 45 刻度瑞士半圆精密表盘 */}
                    <section className="pt-0.5">
                      <PantherHorizonDial
                        compact
                        variant="light"
                        percent={showCampaignOnDial ? campPct : signalPurityPct}
                        valueText={
                          showCampaignOnDial && primaryCampaign
                            ? String(primaryCampaign.days_left).padStart(2, "0")
                            : String(signalPurityPct)
                        }
                        unitText={showCampaignOnDial ? "天" : "%"}
                        subtitle={
                          showCampaignOnDial && primaryCampaign
                            ? primaryCampaign.title
                            : "今日信噪纯度 · 轻点切战役"
                        }
                        leftFoot={`已滤 ${noiseFiltered} 噪`}
                        rightFoot={`省时 ${state.stats.total_minutes_saved}m`}
                        onClick={() => {
                          if (primaryCampaign) {
                            setDialMode((m) => (m === "signal" ? "campaign" : "signal"));
                          } else {
                            setTab("campaigns");
                          }
                        }}
                      />
                    </section>

                    {/* 3. 核心区 A：黑豹曜黑主卡 × 雪豹纯白玻璃次卡 极致黑白撞色画廊（国内 + 国际双轨） */}
                    <section className="space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <h2 className="text-[13.5px] font-semibold text-[#0F172A] shrink-0">
                          精选情报
                        </h2>
                        <div className="flex items-center gap-1">
                          {(
                            [
                              { id: "all", label: "双轨" },
                              { id: "domestic", label: "国内" },
                              { id: "global", label: "国际" },
                            ] as const
                          ).map((rf) => (
                            <button
                              key={rf.id}
                              type="button"
                              onClick={() => setRegionFilter(rf.id)}
                              className={`px-2 py-0.5 rounded-full text-[10px] font-medium transition tactile-press ${
                                regionFilter === rf.id
                                  ? "bg-[#111318] text-white"
                                  : "bg-slate-200/70 text-slate-600 hover:text-[#0F172A]"
                              }`}
                            >
                              {rf.label}
                            </button>
                          ))}
                        </div>
                      </div>

                      {galleryBriefings.length === 0 ? (
                        <div className="crystal-card rounded-[24px] p-5 text-center space-y-2.5">
                          <div className="text-[13px] font-semibold text-[#0F172A]">暂无匹配情报</div>
                          <p className="text-[11px] text-slate-500">
                            {regionFilter !== "all"
                              ? "可切回「双轨」查看全部国内外资讯，或轻点底部黑豹圆徽巡检。"
                              : "轻点底部黑豹水晶圆徽巡检，或直接向内置 AI 参谋提问。"}
                          </p>
                          {regionFilter !== "all" && (
                            <button
                              type="button"
                              onClick={() => setRegionFilter("all")}
                              className="px-4 py-1.5 rounded-full apple-white-cta text-[11.5px] font-semibold"
                            >
                              切回国内+国际双轨
                            </button>
                          )}
                          {searchQuery.trim().length > 0 && (
                            <button
                              type="button"
                              onClick={() => openAiDrawer("chat", searchQuery.trim())}
                              className="px-4 py-1.5 rounded-full apple-white-cta text-[11.5px] font-semibold"
                            >
                              直接问黑豹 AI「{searchQuery.trim().slice(0, 10)}」
                            </button>
                          )}
                        </div>
                      ) : (
                        <div className="flex gap-3 overflow-x-auto no-scrollbar -mx-5 px-5 pb-1.5 snap-x snap-mandatory">
                          {galleryBriefings.slice(0, 6).map((b, idx) => {
                            const isObsidianHero = idx === 0;
                            const isGlobal = isGlobalBriefing(b);
                            const cat = cleanCategoryLabel(b.category_label, b.urgency);
                            const accent = getCategoryAccent(cat, b.urgency, isObsidianHero);
                            return (
                              <article
                                key={b.id}
                                onClick={() => setActiveBriefingId(b.id)}
                                className={`snap-start shrink-0 rounded-[24px] p-4 flex flex-col justify-between cursor-pointer select-none relative overflow-hidden tactile-press group ${
                                  isObsidianHero
                                    ? "w-[196px] h-[196px] bg-gradient-to-br from-[#1A1D26] via-[#12141B] to-[#0B0D12] text-white shadow-[0_18px_36px_-14px_rgba(15,23,42,0.45)]"
                                    : "w-[186px] h-[196px] crystal-card-bright text-[#0F172A]"
                                }`}
                              >
                                <div className="flex items-center justify-between gap-1.5">
                                  <span
                                    className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${accent.orb}`}
                                  >
                                    {renderCardIcon(b.urgency, cat, "w-4 h-4")}
                                  </span>
                                  <div className="flex items-center gap-1 min-w-0">
                                    <span
                                      className={`px-1.5 py-0.5 rounded-md text-[9px] font-semibold shrink-0 ${
                                        isGlobal
                                          ? isObsidianHero
                                            ? "bg-indigo-400/25 text-indigo-200 border border-indigo-300/30"
                                            : "bg-indigo-50 text-indigo-600 border border-indigo-100"
                                          : isObsidianHero
                                            ? "bg-emerald-400/20 text-emerald-200 border border-emerald-300/25"
                                            : "bg-emerald-50 text-emerald-700 border border-emerald-100"
                                      }`}
                                    >
                                      {isGlobal ? "国际" : "国内"}
                                    </span>
                                    <span
                                      className={`text-[10px] font-semibold whitespace-nowrap truncate ${accent.text}`}
                                    >
                                      {cat}
                                    </span>
                                  </div>
                                </div>

                                <div className="space-y-1 my-auto pt-2">
                                  <h3
                                    className={`text-[13px] font-semibold leading-[1.4] tracking-[-0.01em] line-clamp-2 ${
                                      isObsidianHero ? "text-white" : "text-[#0F172A]"
                                    }`}
                                  >
                                    {b.title}
                                  </h3>
                                  <p
                                    className={`text-[10.5px] leading-[1.55] line-clamp-2 ${
                                      isObsidianHero ? "text-white/65" : "text-slate-500"
                                    }`}
                                  >
                                    {sanitizeBrandCopy(b.fact_summary)}
                                  </p>
                                </div>

                                <div className="flex items-center justify-between pt-1.5">
                                  <span
                                    className={`text-[10px] truncate max-w-[112px] ${
                                      isObsidianHero ? "text-white/45" : "text-slate-400"
                                    }`}
                                  >
                                    {cleanSourceLabel(b.source_name)}
                                  </span>
                                  <span
                                    className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 transition-transform group-hover:translate-x-0.5 ${
                                      isObsidianHero
                                        ? "bg-white text-[#0F172A]"
                                        : "bg-[#111318] text-white"
                                    }`}
                                  >
                                    <ChevronRight className="w-3.5 h-3.5 stroke-[2.2]" />
                                  </span>
                                </div>
                              </article>
                            );
                          })}
                        </div>
                      )}
                    </section>

                    {/* 3.5 个性化习惯名人名言激励卡（按作息时段、赛道与打卡习惯动态推送） */}
                    {activeQuote && (
                      <section>
                        <div className="crystal-card rounded-[22px] p-3.5 relative overflow-hidden">
                          <div className="absolute left-0 top-3.5 bottom-3.5 w-[3px] rounded-r-full bg-gradient-to-b from-amber-400 via-amber-500 to-orange-500" />
                          <div className="pl-2.5 space-y-2">
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex items-center gap-1.5 min-w-0">
                                <Quote className="w-3 h-3 text-amber-500 shrink-0" />
                                <span className="text-[10px] font-semibold text-amber-700 bg-amber-50 border border-amber-100 px-2 py-0.5 rounded-full truncate">
                                  {activeQuote.habit_context}
                                </span>
                              </div>
                              <button
                                type="button"
                                disabled={rotatingQuote}
                                onClick={() => void handleRotateQuote()}
                                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-slate-100 hover:bg-slate-200/80 text-[10px] font-medium text-slate-600 hover:text-[#0F172A] shrink-0 tactile-press disabled:opacity-50"
                                title="换一句贴合你习惯的名言"
                              >
                                <RefreshCw
                                  className={`w-2.5 h-2.5 ${rotatingQuote ? "animate-spin" : ""}`}
                                />
                                <span>换一句</span>
                              </button>
                            </div>

                            <p className="text-[12px] font-medium leading-[1.68] text-[#0F172A]">
                              “{activeQuote.quote}”
                            </p>

                            <div className="flex items-center justify-between gap-2 text-[10px] text-slate-400">
                              <span className="truncate">
                                —— {activeQuote.author} · {activeQuote.author_role}
                              </span>
                              <div className="flex items-center gap-1 shrink-0">
                                {activeQuote.is_live_ai && (
                                  <span className="px-1.5 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-100 font-mono text-[9px] font-semibold">
                                    AI实时
                                  </span>
                                )}
                                <span className="px-1.5 py-0.5 rounded-md bg-slate-100 text-slate-500 font-medium">
                                  {activeQuote.tag}
                                </span>
                              </div>
                            </div>
                          </div>
                        </div>
                      </section>
                    )}

                    {/* 4. 权威官方直达网址带（含国内/国际标 + 一键打开「真题与软件」宝典） */}
                    {state.authoritative_resources && state.authoritative_resources.length > 0 && (
                      <section className="space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <h2 className="text-[13.5px] font-semibold text-[#0F172A] shrink-0">
                              官方直达
                            </h2>
                            {state.user.sub_focus && (
                              <span className="text-[10px] text-slate-400 truncate">
                                · {state.user.sub_focus}
                              </span>
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={() => setShowPlaybookDrawer(true)}
                            className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-blue-50 text-[#2563EB] border border-blue-100 hover:bg-blue-100/80 text-[10.5px] font-semibold shrink-0 tactile-press"
                          >
                            <BookOpen className="w-3 h-3" />
                            <span>真题与软件 ›</span>
                          </button>
                        </div>

                        <div className="flex gap-2.5 overflow-x-auto no-scrollbar -mx-5 px-5 pb-1">
                          {state.authoritative_resources.map((res) => (
                            <a
                              key={res.url}
                              href={res.url}
                              target="_blank"
                              rel="noreferrer"
                              className="shrink-0 w-[164px] rounded-[18px] crystal-card px-3 py-2.5 flex flex-col justify-between gap-1 hover:shadow-md transition tactile-press"
                            >
                              <div className="flex items-center justify-between gap-1">
                                <div className="flex items-center gap-1 min-w-0">
                                  <span
                                    className={`px-1 py-0.5 rounded text-[8.5px] font-semibold shrink-0 ${
                                      res.region === "global"
                                        ? "bg-indigo-50 text-indigo-600"
                                        : "bg-emerald-50 text-emerald-700"
                                    }`}
                                  >
                                    {res.region === "global" ? "国际" : "国内"}
                                  </span>
                                  <span
                                    className={`px-1.5 py-0.5 rounded-md text-[9px] font-semibold truncate ${getResourceBadgeStyle(
                                      res.badge
                                    )}`}
                                  >
                                    {res.badge}
                                  </span>
                                </div>
                                <ExternalLink className="w-3 h-3 text-slate-400 shrink-0" />
                              </div>
                              <div className="text-[11.5px] font-semibold text-[#0F172A] line-clamp-1 mt-0.5">
                                {res.title}
                              </div>
                              <div className="text-[10px] text-slate-400 line-clamp-1">
                                {res.desc}
                              </div>
                            </a>
                          ))}
                        </div>
                      </section>
                    )}

                    {/* 5. 核心区 B：极简无框「今日行动」清单 */}
                    <section className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <h2 className="text-[13.5px] font-semibold text-[#0F172A]">今日行动</h2>
                          <span className="font-mono text-[10.5px] text-slate-400">
                            {doneActionCount}/{state.briefings.length}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => setAddingQuickAction((v) => !v)}
                          className="inline-flex items-center gap-1 text-[11px] font-medium text-[#2563EB] hover:text-[#1D4ED8]"
                        >
                          <Plus className="w-3 h-3" />
                          <span>{addingQuickAction ? "收起" : "记待办"}</span>
                        </button>
                      </div>

                      {addingQuickAction && (
                        <div className="crystal-card rounded-full pl-3.5 pr-1.5 py-1 flex items-center gap-2 app-sheet">
                          <input
                            value={quickActionText}
                            onChange={(e) => setQuickActionText(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === "Enter") void handleAddQuickAction();
                            }}
                            placeholder="如：今晚跑 5×1000m 间歇 / 背 50 个雅思高频词..."
                            className="flex-1 min-w-0 bg-transparent text-[11.5px] text-[#0F172A] placeholder:text-slate-400 focus:outline-none"
                          />
                          <button
                            type="button"
                            onClick={() => void handleAddQuickAction()}
                            className="px-3 py-1 rounded-full apple-white-cta text-[11px] font-semibold shrink-0"
                          >
                            加入
                          </button>
                        </div>
                      )}

                      {visibleBriefings.length > 0 && (
                        <div className="divide-y divide-slate-900/[0.06]">
                          {visibleBriefings.slice(0, 6).map((b) => {
                            const cat = cleanCategoryLabel(b.category_label, b.urgency);
                            const accent = getCategoryAccent(cat, b.urgency, false);
                            return (
                              <div key={b.id} className="py-3 flex items-center gap-3 group">
                                <button
                                  type="button"
                                  onClick={() =>
                                    void handleBriefingUpdate(b.id, {
                                      action_done: !b.action_done,
                                    })
                                  }
                                  className={`w-[18px] h-[18px] rounded-[5.5px] border flex items-center justify-center shrink-0 transition tactile-press ${
                                    b.action_done
                                      ? "bg-[#111318] border-[#111318] text-white"
                                      : "border-slate-300 bg-white/80 hover:border-[#0F172A]"
                                  }`}
                                  aria-label="完成行动"
                                >
                                  {b.action_done && <Check className="w-3 h-3 stroke-[2.8]" />}
                                </button>

                                <button
                                  type="button"
                                  onClick={() => setActiveBriefingId(b.id)}
                                  className="flex-1 min-w-0 text-left space-y-0.5"
                                >
                                  <div
                                    className={`text-[12.5px] leading-[1.42] font-medium line-clamp-1 ${
                                      b.action_done
                                        ? "line-through text-slate-400"
                                        : "text-[#0F172A] group-hover:text-black"
                                    }`}
                                  >
                                    {sanitizeBrandCopy(b.action_item)}
                                  </div>
                                  <div className="flex items-center gap-1.5 text-[10px] text-slate-400">
                                    <span className={`whitespace-nowrap shrink-0 font-medium ${accent.text}`}>
                                      {cat}
                                    </span>
                                    <span>·</span>
                                    <span className="truncate">{b.title}</span>
                                  </div>
                                </button>

                                <span
                                  className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                                    b.action_done ? "bg-slate-200" : accent.dot
                                  }`}
                                />
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </section>
                  </div>
                )}

                {/* ================= TAB 2: 长期战役 ================= */}
                {tab === "campaigns" && (
                  <CampaignsPanel
                    nickname={state.user.nickname}
                    profession={state.user.profession || "决策者"}
                    campaigns={state.campaigns}
                    onAskAiPlan={(prompt) => openAiDrawer("chat", prompt)}
                    onRefresh={() => loadState(false)}
                    onUpgradeNeeded={() => setTab("tokenpay")}
                    onToast={showToast}
                  />
                )}

                {/* ================= TAB 3: 大白话细分定制 ================= */}
                {tab === "blueprint" && (
                  <BlueprintWizard
                    initialRawInput={state.user.raw_input}
                    onboardingDone={state.user.onboarding_done}
                    aiModelLabel={state.ai_config.effective_provider || state.ai_config.model_name}
                    isRealLlm={Boolean(state.ai_config.is_real_llm)}
                    onOpenAiSettings={() => openAiDrawer("model")}
                    onConfirmed={async () => {
                      await loadState(false);
                      setTab("briefing");
                    }}
                    onToast={showToast}
                  />
                )}

                {/* ================= TAB 4: 支付宝 Token Pay 订阅（完整保留 V6 黑豹黑卡布局！） ================= */}
                {tab === "tokenpay" && (
                  <TokenPayPanel
                    subscription={state.subscription}
                    plans={state.plans}
                    billingCycles={state.billing_cycles}
                    tokenLogs={state.token_logs}
                    webhookUrl={state.user.webhook_url}
                    webhookType={state.user.webhook_type}
                    pushSchedule={state.user.push_schedule}
                    onOpenAiSettings={() => openAiDrawer("model")}
                    onRefresh={() => loadState(false)}
                    onToast={showToast}
                  />
                )}
              </motion.div>
            )}
          </main>

          {/* 苹果清澈白水晶悬浮精读抽屉 */}
          <Drawer.Root
            open={Boolean(activeBriefing)}
            onOpenChange={(open) => {
              if (!open) setActiveBriefingId(null);
            }}
          >
            <Drawer.Portal>
              <Drawer.Overlay className="fixed inset-0 z-50 bg-slate-900/35 backdrop-blur-sm" />
              <Drawer.Content className="fixed bottom-4 inset-x-0 mx-auto z-50 w-[calc(100%-24px)] max-w-[386px] max-h-[80dvh] rounded-[30px] bg-white/95 backdrop-blur-3xl border border-white shadow-[0_24px_64px_rgba(15,23,42,0.22)] outline-none flex flex-col overflow-hidden text-[#0F172A]">
                <div className="pt-3 pb-2 shrink-0 flex justify-center">
                  <div className="w-9 h-1 rounded-full bg-slate-300" />
                </div>

                {activeBriefing && (
                  <div className="overflow-y-auto px-5 pb-6 pt-1 space-y-4 no-scrollbar">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-500">
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            activeBriefing.urgency === "red_alert" ? "bg-amber-500" : "bg-blue-500"
                          }`}
                        />
                        <span
                          className={`px-1.5 py-0.5 rounded-md text-[9.5px] font-semibold ${
                            isGlobalBriefing(activeBriefing)
                              ? "bg-indigo-50 text-indigo-600"
                              : "bg-emerald-50 text-emerald-700"
                          }`}
                        >
                          {isGlobalBriefing(activeBriefing) ? "国际" : "国内"}
                        </span>
                        {cleanCategoryLabel(activeBriefing.category_label, activeBriefing.urgency)}
                        <span>·</span>
                        <span className="font-mono text-slate-400">
                          {new Date(activeBriefing.created_at).toLocaleTimeString("zh-CN", {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </span>
                      </span>
                      <button
                        type="button"
                        onClick={() => setActiveBriefingId(null)}
                        className="w-7 h-7 rounded-full bg-slate-100 flex items-center justify-center text-slate-500 hover:text-[#0F172A]"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="space-y-1">
                      <Drawer.Title className="text-[16.5px] font-semibold leading-[1.38] text-[#0F172A]">
                        {activeBriefing.title}
                      </Drawer.Title>
                      <Drawer.Description className="text-[11px] text-slate-400">
                        {cleanSourceLabel(activeBriefing.source_name)}
                      </Drawer.Description>
                    </div>

                    <p className="text-[12.5px] leading-[1.75] text-slate-600">
                      {sanitizeBrandCopy(activeBriefing.fact_summary)}
                    </p>

                    <div className="rounded-[20px] bg-slate-50 border border-slate-200/70 p-3.5 space-y-1">
                      <div className="inline-flex items-center gap-1 text-[10.5px] font-semibold text-[#2563EB]">
                        <Sparkles className="w-3 h-3" />
                        黑豹研判 · 与你相关
                      </div>
                      <p className="text-[12px] leading-[1.68] text-slate-700">
                        {sanitizeBrandCopy(activeBriefing.why_for_you)}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        void handleBriefingUpdate(activeBriefing.id, {
                          action_done: !activeBriefing.action_done,
                        })
                      }
                      className={`w-full text-left rounded-[20px] p-3.5 flex items-start gap-3 tactile-press ${
                        activeBriefing.action_done
                          ? "bg-slate-100 text-slate-400"
                          : "apple-white-cta"
                      }`}
                    >
                      <span
                        className={`w-4 h-4 rounded-full border-[1.8px] flex items-center justify-center shrink-0 mt-0.5 ${
                          activeBriefing.action_done
                            ? "bg-emerald-500 border-emerald-500 text-white"
                            : "border-white/50"
                        }`}
                      >
                        {activeBriefing.action_done && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                      </span>
                      <div className="space-y-0.5">
                        <div className="text-[10.5px] font-medium opacity-70">今日微行动</div>
                        <div
                          className={`text-[12.5px] font-semibold leading-[1.5] ${
                            activeBriefing.action_done ? "line-through" : ""
                          }`}
                        >
                          {sanitizeBrandCopy(activeBriefing.action_item)}
                        </div>
                      </div>
                    </button>

                    <div className="pt-2 border-t border-slate-200/70 flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            void handleBriefingUpdate(activeBriefing.id, {
                              feedback: activeBriefing.feedback === 1 ? 0 : 1,
                            })
                          }
                          className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full text-[11px] font-medium transition ${
                            activeBriefing.feedback === 1
                              ? "apple-white-cta"
                              : "bg-slate-100 text-slate-700"
                          }`}
                        >
                          <ThumbsUp className="w-3 h-3" /> 精准
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            void handleBriefingUpdate(activeBriefing.id, {
                              feedback: activeBriefing.feedback === -1 ? 0 : -1,
                            })
                          }
                          className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full text-[11px] font-medium transition ${
                            activeBriefing.feedback === -1
                              ? "bg-rose-50 text-rose-600 border border-rose-200"
                              : "bg-slate-100 text-slate-500"
                          }`}
                        >
                          <ThumbsDown className="w-3 h-3" /> 屏蔽
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            const prompt = `围绕情报「${activeBriefing.title}」，帮我进一步拆解本周可执行步骤与配套权威资料`;
                            setActiveBriefingId(null);
                            openAiDrawer("chat", prompt);
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-blue-50 text-[#2563EB] text-[11px] font-medium"
                        >
                          <Sparkles className="w-3 h-3" /> AI 深挖
                        </button>
                      </div>

                      {activeBriefing.source_url && (
                        <a
                          href={activeBriefing.source_url}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full apple-white-cta text-[11.5px] font-semibold shrink-0"
                        >
                          官方直达 <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </div>
                  </div>
                )}
              </Drawer.Content>
            </Drawer.Portal>
          </Drawer.Root>

          {/* 专属领域宝典悬浮抽屉（实战建议 / 往年真题直达 / 热门软件排行） */}
          {state && (
            <Drawer.Root open={showPlaybookDrawer} onOpenChange={setShowPlaybookDrawer}>
              <Drawer.Portal>
                <Drawer.Overlay className="fixed inset-0 z-50 bg-slate-900/35 backdrop-blur-sm" />
                <Drawer.Content className="fixed bottom-4 inset-x-0 mx-auto z-50 w-[calc(100%-24px)] max-w-[386px] max-h-[84dvh] rounded-[30px] bg-white/95 backdrop-blur-3xl border border-white shadow-[0_24px_64px_rgba(15,23,42,0.22)] outline-none flex flex-col overflow-hidden text-[#0F172A]">
                  <div className="pt-3 pb-2 shrink-0 flex justify-center">
                    <div className="w-9 h-1 rounded-full bg-slate-300" />
                  </div>

                  <div className="px-5 pb-3 flex items-center justify-between gap-2 shrink-0 border-b border-slate-200/70">
                    <div className="min-w-0">
                      <Drawer.Title className="text-[15px] font-semibold text-[#0F172A] truncate">
                        {state.user.sub_focus || state.user.profession || "专属"} · 实战宝典
                      </Drawer.Title>
                      <Drawer.Description className="text-[10.5px] text-slate-400 flex items-center gap-1.5">
                        {state.dossier_meta?.is_live_ai ? (
                          <span className="inline-flex items-center gap-1 text-emerald-700 font-mono text-[9.5px] font-semibold">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                            真AI实时生成 · {state.dossier_meta.ai_provider}
                          </span>
                        ) : (
                          <span>实战避坑建议 · 官方往年真题 · 主流热门软件排行</span>
                        )}
                      </Drawer.Description>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowPlaybookDrawer(false)}
                      className="w-7 h-7 rounded-full bg-slate-100 flex items-center justify-center text-slate-500 hover:text-[#0F172A] shrink-0"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="overflow-y-auto px-5 py-4 space-y-5 no-scrollbar">
                    {/* 实战建议 */}
                    {state.practical_advice && state.practical_advice.length > 0 && (
                      <section className="space-y-2">
                        <h3 className="text-[12.5px] font-semibold text-[#0F172A] inline-flex items-center gap-1.5">
                          <Lightbulb className="w-3.5 h-3.5 text-amber-500" />
                          核心实战与避坑建议
                        </h3>
                        <div className="space-y-2">
                          {state.practical_advice.map((adv, idx) => (
                            <div
                              key={adv.title + idx}
                              className="rounded-[18px] bg-slate-50 border border-slate-200/70 p-3 space-y-1"
                            >
                              <div className="flex items-center gap-1.5">
                                <span className="px-1.5 py-0.5 rounded-md bg-amber-50 text-amber-700 border border-amber-100 text-[9.5px] font-semibold shrink-0">
                                  {adv.tag}
                                </span>
                                <span className="text-[12px] font-semibold text-[#0F172A]">
                                  {adv.title}
                                </span>
                              </div>
                              <p className="text-[11px] leading-[1.6] text-slate-600">
                                {adv.detail}
                              </p>
                            </div>
                          ))}
                        </div>
                      </section>
                    )}

                    {/* 往年真题 / 官方样卷 */}
                    {state.past_papers && state.past_papers.length > 0 && (
                      <section className="space-y-2">
                        <h3 className="text-[12.5px] font-semibold text-[#0F172A] inline-flex items-center gap-1.5">
                          <BookOpen className="w-3.5 h-3.5 text-[#2563EB]" />
                          往年真题与官方样卷
                        </h3>
                        <div className="space-y-2">
                          {state.past_papers.map((paper) => (
                            <a
                              key={paper.url + paper.title}
                              href={paper.url}
                              target="_blank"
                              rel="noreferrer"
                              className="flex items-start justify-between gap-2.5 rounded-[16px] bg-slate-50 border border-slate-200/70 px-3 py-2.5 hover:bg-slate-100/80 transition"
                            >
                              <div className="min-w-0 space-y-0.5">
                                <div className="flex items-center gap-1.5">
                                  <span
                                    className={`px-1 py-0.5 rounded text-[8.5px] font-semibold ${
                                      paper.region === "global"
                                        ? "bg-indigo-50 text-indigo-600"
                                        : "bg-emerald-50 text-emerald-700"
                                    }`}
                                  >
                                    {paper.region === "global" ? "国际" : "国内"}
                                  </span>
                                  <span className="text-[11.5px] font-semibold text-[#0F172A] truncate">
                                    {paper.title}
                                  </span>
                                </div>
                                <p className="text-[10.5px] text-slate-500 leading-relaxed">
                                  {paper.desc}
                                </p>
                              </div>
                              <ExternalLink className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                            </a>
                          ))}
                        </div>
                      </section>
                    )}

                    {/* 热门学习 / 训练软件排行 */}
                    {state.popular_apps && state.popular_apps.length > 0 && (
                      <section className="space-y-2">
                        <h3 className="text-[12.5px] font-semibold text-[#0F172A] inline-flex items-center gap-1.5">
                          <Smartphone className="w-3.5 h-3.5 text-emerald-600" />
                          主流高口碑热门软件排行
                        </h3>
                        <div className="space-y-2">
                          {state.popular_apps.map((app, idx) => (
                            <a
                              key={app.name + idx}
                              href={app.url}
                              target="_blank"
                              rel="noreferrer"
                              className="block rounded-[18px] bg-slate-50 border border-slate-200/70 p-3 space-y-1.5 hover:bg-slate-100/80 transition"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <div className="flex items-center gap-1.5 min-w-0">
                                  <span className="w-4 h-4 rounded-full bg-[#111318] text-white font-mono text-[9.5px] font-semibold flex items-center justify-center shrink-0">
                                    {idx + 1}
                                  </span>
                                  <span className="text-[12px] font-semibold text-[#0F172A] truncate">
                                    {app.name}
                                  </span>
                                </div>
                                <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-100 text-[9.5px] font-semibold shrink-0">
                                  <Award className="w-2.5 h-2.5" />
                                  {app.users_scale}
                                </span>
                              </div>
                              <div className="text-[10.5px] text-slate-500">{app.best_for}</div>
                              <div className="text-[10.5px] leading-[1.55] text-slate-700">
                                <span className="font-semibold text-[#0F172A]">用法：</span>
                                {app.tip}
                              </div>
                            </a>
                          ))}
                        </div>
                      </section>
                    )}

                    <button
                      type="button"
                      onClick={() => {
                        setShowPlaybookDrawer(false);
                        openAiDrawer(
                          "chat",
                          `结合我当前的「${state.user.sub_focus || state.user.profession}」目标，帮我对比这几款热门软件并制定本周真题刷题/训练安排`
                        );
                      }}
                      className="w-full py-2.5 rounded-full apple-white-cta text-[12px] font-semibold tactile-press flex items-center justify-center gap-1.5"
                    >
                      <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                      <span>让黑豹 AI 进一步定制个人用法</span>
                    </button>
                  </div>
                </Drawer.Content>
              </Drawer.Portal>
            </Drawer.Root>
          )}

          {/* 内置黑豹 AI 参谋室 & 多模型引擎配置悬浮抽屉 */}
          {state && (
            <AiAdvisorDrawer
              open={aiDrawerOpen}
              initialMode={aiDrawerMode}
              initialPrompt={aiInitialPrompt}
              onOpenChange={setAiDrawerOpen}
              aiConfig={state.ai_config}
              aiPresets={state.ai_presets}
              messages={state.ai_messages}
              onRefresh={() => loadState(false)}
              onAdopted={async () => {
                await loadState(false);
                setTab("briefing");
              }}
              onToast={showToast}
            />
          )}

          {/* 纯净透明玻璃悬浮底栏 */}
          <LuxeDock
            activeTab={tab}
            onSelectTab={setTab}
            onCenterPatrol={() => void handleRunPatrol()}
            patrolling={patrolling}
          />
        </div>
      </div>
    </div>
  );
}
