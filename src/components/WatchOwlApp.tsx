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
  ChevronDown,
  ChevronRight,
  Compass,
  Cpu,
  ExternalLink,
  Filter,
  Flame,
  Globe,
  LayoutGrid,
  Lightbulb,
  Plus,
  Quote,
  Radar,
  RefreshCw,
  Scale,
  Search,
  ShieldAlert,
  Smartphone,
  Sparkles,
  ThumbsDown,
  ThumbsUp,
  X,
  Zap,
} from "lucide-react";
import type { AiProviderPreset } from "@/lib/llm-router";
import type {
  AiMessageView,
  AiModelConfig,
  CognitiveCollisionView,
  CreatorPlatformRec,
  DailyQuoteView,
  DebateTurn,
  DomainAdviceItem,
  DomainResourceLink,
  PopularAppRec,
  StudyPlanPhase,
  ZhihuDiscoverQuestion,
  ZhihuHotItem,
  ZhihuIntegrationConfig,
} from "@/lib/types";
import { AiAdvisorDrawer } from "./AiAdvisorDrawer";
import { BlueprintWizard } from "./BlueprintWizard";
import { CampaignsPanel, type CampaignView } from "./CampaignsPanel";
import { CognitivePassportPanel, type TokenLogView } from "./CognitivePassportPanel";
import { CognitiveStarMap } from "./CognitiveStarMap";
import { PantherHorizonDial, SilkWavePattern } from "./Instruments";
import { LuxeDock, type LuxeTabId } from "./LuxeDock";
import { RoundtableTheaterDrawer } from "./RoundtableTheaterDrawer";
import { ZhiJieMark } from "./ZhiJieMark";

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

interface ZhihuHotState {
  connected: boolean;
  total_fetched: number;
  signal_items: ZhihuHotItem[];
  noise_items: ZhihuHotItem[];
  noise_filtered_count: number;
  purity_pct: number;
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
  zhihu_config: ZhihuIntegrationConfig;
  zhihu_hot: ZhihuHotState;
  collisions: CognitiveCollisionView[];
  ai_messages: AiMessageView[];
  authoritative_resources: DomainResourceLink[];
  recommended_creators?: CreatorPlatformRec[];
  past_papers: DomainResourceLink[];
  popular_apps: PopularAppRec[];
  practical_advice: DomainAdviceItem[];
  viewpoint_collision?: {
    mainstream: string;
    contrarian: string;
    global_gap: string;
  } | null;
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
  token_logs: TokenLogView[];
  stats: {
    total_minutes_saved: number;
    total_noise_filtered: number;
    total_tokens_used: number;
    collisions_count: number;
    actions_completed: number;
    bocha_configured: boolean;
    cloud_llm_configured: boolean;
  };
}

function sanitizeBrandCopy(raw: string): string {
  return (raw || "")
    .replaceAll("枭探", "知界")
    .replaceAll("黑豹", "知界")
    .replaceAll("WatchOwl", "ZHIJIE")
    .replaceAll("PANTHER", "ZHIJIE");
}

function cleanCategoryLabel(raw: string, urgency: BriefingView["urgency"]): string {
  const t = (raw || "").trim();
  if (/知乎|热榜|问答|对撞/.test(t)) return "知乎洞察";
  if (/10公里|十公里|10K|5K/i.test(t)) return "10K 赛事";
  if (/短跑|100米|200米|百米/.test(t)) return "短跑赛事";
  if (/马拉松|半马|全马|长跑/.test(t)) return "马拉松";
  if (/语言|雅思|四六级|托福|法语/.test(t)) return "语言进阶";
  if (/考研|研招|408|真题|备考|省考/.test(t)) return "备考洞察";
  if (/科技|开源|AI|大模型|黑客松/i.test(t)) return "科技前沿";
  if (urgency === "red_alert") return t && t.length <= 5 ? t : "关键预警";
  if (!t) return "认知信号";
  return t.length <= 5 ? t : t.slice(0, 4);
}

function cleanSourceLabel(raw: string): string {
  const s = sanitizeBrandCopy((raw || "").trim());
  if (!s) return "知界多源精筛";
  return s;
}

function renderCardIcon(urgency: BriefingView["urgency"], label: string, cls: string) {
  if (urgency === "red_alert") return <ShieldAlert className={cls} />;
  if (/知乎|对撞/.test(label)) return <Zap className={cls} />;
  if (/赛事|短跑|10K|马拉松/.test(label)) return <Flame className={cls} />;
  if (/科技|AI/.test(label)) return <Cpu className={cls} />;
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
  if (/知乎|语言|备考/.test(label)) {
    return {
      orb: onDarkCard
        ? "bg-[#0066FF] text-white"
        : "bg-blue-50 text-[#0066FF] border border-blue-200/80",
      text: onDarkCard ? "text-sky-300" : "text-[#0066FF]",
      dot: "bg-[#0066FF]",
    };
  }
  if (/短跑|10K|马拉松|赛事/.test(label)) {
    return {
      orb: onDarkCard
        ? "bg-emerald-400 text-[#0F172A]"
        : "bg-emerald-50 text-emerald-600 border border-emerald-200/80",
      text: onDarkCard ? "text-emerald-300" : "text-emerald-600",
      dot: "bg-emerald-500",
    };
  }
  return {
    orb: onDarkCard
      ? "bg-indigo-400 text-white"
      : "bg-indigo-50 text-indigo-600 border border-indigo-200/80",
    text: onDarkCard ? "text-indigo-300" : "text-indigo-600",
    dot: "bg-indigo-500",
  };
}

function getResourceBadgeStyle(badge: string): string {
  if (/知乎/.test(badge)) return "bg-blue-50 text-[#0066FF] border border-blue-200/70";
  if (/报名|官网|查分|考务/.test(badge)) return "bg-sky-50 text-sky-700 border border-sky-100";
  if (/赛事|田协|国际|一手/.test(badge)) return "bg-emerald-50 text-emerald-700 border border-emerald-100";
  return "bg-amber-50 text-amber-700 border border-amber-100";
}

function isGlobalBriefing(b: BriefingView): boolean {
  return /【国际】|国际|BBC|Hacker News|Runner's World|World Athletics|IELTS|Cambridge|ETS|arXiv|OpenAI|GitHub|MIT|Strava|delfdalf\.fr|france-education/i.test(
    `${b.title} ${b.source_name} ${b.category_label}`
  );
}

export function WatchOwlApp() {
  const [state, setState] = useState<AppStateDTO | null>(null);
  const [tab, setTab] = useState<LuxeTabId>("briefing");
  const [topicQuery, setTopicQuery] = useState("");
  const [regionFilter, setRegionFilter] = useState<"all" | "domestic" | "global">("all");
  const [dialMode, setDialMode] = useState<"purity" | "split">("purity");
  const [homeViewMode, setHomeViewMode] = useState<"hot" | "discover" | "starmap">("hot");
  const [discoverItems, setDiscoverItems] = useState<ZhihuDiscoverQuestion[]>([]);
  const [discoverVia, setDiscoverVia] = useState<string>("");
  const [loadingDiscover, setLoadingDiscover] = useState(false);
  const [patrolling, setPatrolling] = useState(false);
  const [refreshingHot, setRefreshingHot] = useState(false);
  const [aiRankingHot, setAiRankingHot] = useState(false);
  const [showNoiseHot, setShowNoiseHot] = useState(false);
  const [collidingTopic, setCollidingTopic] = useState<string | null>(null);

  // 实时 SSE 多智能体圆桌剧场状态
  const [theaterOpen, setTheaterOpen] = useState(false);
  const [theaterStreaming, setTheaterStreaming] = useState(false);
  const [theaterTopic, setTheaterTopic] = useState("");
  const [theaterSteps, setTheaterSteps] = useState<Array<{ phase: string; agent: string; message: string }>>([]);
  const [theaterSources, setTheaterSources] = useState<DomainResourceLink[]>([]);
  const [theaterTurns, setTheaterTurns] = useState<DebateTurn[]>([]);
  const [activeCollision, setActiveCollision] = useState<CognitiveCollisionView | null>(null);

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
    if (mainRef.current) mainRef.current.scrollTop = 0;
  }, [tab]);

  const showToast = useCallback((msg: string) => {
    toast(msg);
  }, []);

  const openAiDrawer = useCallback((mode: "chat" | "model" = "chat", prompt = "") => {
    setAiDrawerMode(mode);
    setAiInitialPrompt(prompt);
    setAiDrawerOpen(true);
  }, []);

  const loadState = useCallback(async () => {
    const res = await fetch("/api/state", { cache: "no-store" });
    const data = await res.json();
    if (data.ok) {
      const dto = data as AppStateDTO;
      setState(dto);
      if (dto.daily_quote) {
        setActiveQuote(dto.daily_quote);
        setQuoteOffset(0);
      }
    }
  }, []);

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
    void loadState();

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

  /**
   * 触发「实时多智能体检索 + 三方 AI 专家圆桌 SSE 直播剧场」！
   */
  const handleRunCollision = async (payload: {
    topic: string;
    source_type: "zhihu_hot" | "custom_query";
    hot_excerpt?: string;
    hot_url?: string;
  }) => {
    const clean = payload.topic.trim();
    if (clean.length < 2) {
      showToast("请先输入想要深度对撞的话题或问题");
      return;
    }
    if (theaterStreaming) return;

    setCollidingTopic(clean);
    setTheaterTopic(clean);
    setTheaterSteps([
      {
        phase: "boot",
        agent: "知界多智能体调度器",
        message: "正在唤醒知乎检索捕手与三方专家圆桌...",
      },
    ]);
    setTheaterSources([]);
    setTheaterTurns([]);
    setActiveCollision(null);
    setTheaterStreaming(true);
    setTheaterOpen(true);

    try {
      const res = await fetch("/api/zhihu/debate-stream", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!res.ok || !res.body) {
        showToast("无法启动实时圆桌流，请重试");
        setTheaterStreaming(false);
        return;
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const blocks = buffer.split("\n\n");
        buffer = blocks.pop() || "";

        for (const block of blocks) {
          const eventMatch = block.match(/^event:\s*(.+)$/m);
          const dataMatch = block.match(/^data:\s*(.+)$/m);
          if (!eventMatch || !dataMatch) continue;
          const ev = eventMatch[1].trim();
          let data: Record<string, unknown> = {};
          try {
            data = JSON.parse(dataMatch[1]) as Record<string, unknown>;
          } catch {
            continue;
          }

          if (ev === "agent_step") {
            setTheaterSteps((prev) => [
              ...prev,
              {
                phase: String(data.phase || "step"),
                agent: String(data.agent || "AI Agent"),
                message: String(data.message || ""),
              },
            ]);
          } else if (ev === "source_found") {
            const srcs = (data.sources as DomainResourceLink[]) || [];
            setTheaterSources(srcs);
          } else if (ev === "debate_turn") {
            const turn = data as unknown as DebateTurn;
            setTheaterTurns((prev) => [...prev, turn]);
          } else if (ev === "complete") {
            const created = data.collision as CognitiveCollisionView;
            setActiveCollision(created);
            setTopicQuery("");
            showToast(
              created.is_live_ai
                ? `AI 圆桌对撞完成（${created.provider} · 共识 ${created.consensus_pct}% / 反共识 ${created.contrarian_pct}%）`
                : "圆桌对撞档案已生成"
            );
            void loadState();
          } else if (ev === "error") {
            showToast(String(data.error || "圆桌对撞中断"));
          }
        }
      }
    } catch {
      showToast("网络连接异常，请重试");
    } finally {
      setTheaterStreaming(false);
      setCollidingTopic(null);
    }
  };

  const handleOpenSavedCollision = (c: CognitiveCollisionView) => {
    setTheaterTopic(c.topic);
    setTheaterSteps([]);
    setTheaterSources(c.sources || []);
    setTheaterTurns(c.roundtable || []);
    setActiveCollision(c);
    setTheaterStreaming(false);
    setTheaterOpen(true);
  };

  const handleAiRankHotList = async () => {
    if (aiRankingHot) return;
    setAiRankingHot(true);
    try {
      const res = await fetch("/api/zhihu/hot-ai-rank", { method: "POST" });
      const data = await res.json();
      if (res.ok && data.ok && data.zhihu_hot) {
        setState((prev) => (prev ? { ...prev, zhihu_hot: data.zhihu_hot } : prev));
        showToast(
          data.is_live_ai
            ? `AI 语义筛榜完成（${data.provider}）：已为每条知乎热榜写出锐评`
            : "已完成热榜降噪排序"
        );
      } else {
        showToast(data.error || "AI 筛榜失败");
      }
    } finally {
      setAiRankingHot(false);
    }
  };

  const loadDiscoverQuestions = useCallback(async (forceRefresh = false) => {
    setLoadingDiscover(true);
    try {
      const res = await fetch(`/api/zhihu/discover${forceRefresh ? "?refresh=1" : ""}`, {
        cache: "no-store",
      });
      const data = await res.json();
      if (res.ok && data.ok) {
        setDiscoverItems((data.items as ZhihuDiscoverQuestion[]) || []);
        setDiscoverVia(String(data.via || ""));
        if (forceRefresh) {
          showToast(`已刷新 ${data.items?.length || 0} 个知乎蓝海好问题`);
        }
      }
    } catch {
      showToast("拉取知乎蓝海好问题失败，请重试");
    } finally {
      setLoadingDiscover(false);
    }
  }, [showToast]);

  const handleToggleCollisionAction = async (id: string, done: boolean) => {
    const res = await fetch("/api/zhihu/collide", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, action_done: done }),
    });
    if (res.ok) {
      setActiveCollision((prev) => (prev && prev.id === id ? { ...prev, action_done: done } : prev));
      showToast(done ? "已勾选完成该洞察微行动" : "已取消勾选");
      await loadState();
    }
  };

  const handleRefreshHotList = async () => {
    setRefreshingHot(true);
    try {
      const res = await fetch("/api/zhihu/hot-radar?refresh=1", { cache: "no-store" });
      const data = await res.json();
      if (res.ok && data.ok) {
        setState((prev) =>
          prev
            ? {
                ...prev,
                zhihu_hot: {
                  connected: data.connected,
                  total_fetched: data.total_fetched,
                  signal_items: data.signal_items,
                  noise_items: data.noise_items,
                  noise_filtered_count: data.noise_filtered_count,
                  purity_pct: data.purity_pct,
                },
              }
            : prev
        );
        showToast(`已同步知乎热榜 ${data.total_fetched} 条，自动滤除 ${data.noise_filtered_count} 条吃瓜噪音`);
      }
    } finally {
      setRefreshingHot(false);
    }
  };

  const handleRunPatrol = async () => {
    setPatrolling(true);
    try {
      const [patrolRes] = await Promise.all([
        fetch("/api/patrol/run", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ trigger_push: true }),
        }),
        fetch("/api/zhihu/hot-radar?refresh=1", { cache: "no-store" }).catch(() => null),
      ]);
      const data = await patrolRes.json();
      if (!patrolRes.ok || !data.ok) {
        showToast(data.error || "同步失败");
        return;
      }
      showToast(`知界同步完成：更新知乎热榜并滤除 ${data.noise_filtered} 条水文`);
      setTab("briefing");
      await loadState();
    } finally {
      setPatrolling(false);
    }
  };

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
        setSeenQuoteAuthors(Array.from(new Set([...avoidList, nextQ.author])).slice(-6));
        setQuoteOffset(nextOffset);
      }
    } catch {
      showToast("获取激励名言失败，请重试");
    } finally {
      setRotatingQuote(false);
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
      if (payload.feedback === 1) showToast("已记录偏好，明日加权此类洞察");
      else if (payload.feedback === -1) showToast("已写入降噪列表");
      else if (payload.action_done) showToast("微行动已完成");
      await loadState();
    }
  };

  const handleToggleRadar = async (radarId: string, enabled: boolean) => {
    await fetch("/api/radars", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "toggle", radar_id: radarId, enabled }),
    });
    await loadState();
  };

  const handleAddUrlRadar = async () => {
    const title = customUrlTitle.trim() || "官网/知乎专栏监控";
    const url = customUrl.trim();
    if (!/^https?:\/\//i.test(url)) {
      showToast("请输入以 https:// 开头的官网、知乎专栏或 RSS 地址");
      return;
    }
    const res = await fetch("/api/radars", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "create",
        title,
        target_url: url,
        why_it_matters: "知界直连监控信源",
      }),
    });
    const data = await res.json();
    if (res.ok && data.ok) {
      setCustomUrlTitle("");
      setCustomUrl("");
      showToast("已加入直连追踪，轻点底部知界棱镜立即同步");
      await loadState();
    } else {
      showToast(data.error || "添加失败");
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
      await loadState();
    } else {
      showToast(data.error || "添加失败");
    }
  };

  const latestCollision = state?.collisions[0] ?? null;
  const visibleBriefings = (state?.briefings ?? []).filter((b) => {
    if (regionFilter === "global") return isGlobalBriefing(b);
    if (regionFilter === "domestic") return !isGlobalBriefing(b);
    return true;
  });
  const galleryBriefings = visibleBriefings.filter((b) => b.category_label !== "个人待办");
  const activeBriefing = state?.briefings.find((b) => b.id === activeBriefingId) ?? null;

  const doneActionCount = (state?.briefings ?? []).filter((b) => b.action_done).length;
  const totalHotFetched = state?.zhihu_hot?.total_fetched ?? 0;
  const hotNoiseCount = state?.zhihu_hot?.noise_filtered_count ?? 0;
  const hotSignalCount = state?.zhihu_hot?.signal_items?.length ?? 0;
  const filteredHotPct =
    totalHotFetched > 0 ? Math.round((hotNoiseCount / totalHotFetched) * 100) : 0;
  const showSplitOnDial = dialMode === "split" && Boolean(latestCollision);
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
            maxWidth: "348px",
            boxShadow: "0 14px 32px rgba(15,23,42,0.28)",
          },
        }}
      />

      {/* 钛黑真机框 + 方案 A 雪瓷亮白明朗画布 */}
      <div className="relative w-full sm:w-[404px] h-[100dvh] sm:h-[min(808px,calc(100dvh-2.5rem))] sm:rounded-[48px] sm:p-[9px] sm:bg-gradient-to-b sm:from-[#363A44] sm:via-[#1B1E25] sm:to-[#0E1015] sm:titanium-chassis flex">
        <div className="relative flex-1 panther-canvas sm:rounded-[39px] flex flex-col overflow-hidden text-[#0F172A]">
          {/* 自适应状态栏 */}
          <div
            className={`hidden sm:flex items-center justify-between px-7 pt-2.5 pb-1 text-[10.5px] font-medium shrink-0 select-none transition-colors ${
              darkStatusBar ? "bg-[#0F1117] text-white/90" : "bg-transparent text-[#0F172A]/80"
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
                  className={`h-full rounded-[1px] ${darkStatusBar ? "bg-white" : "bg-[#0F172A]"}`}
                  style={{ width: "86%" }}
                />
              </span>
            </span>
          </div>

          {/* 非首页极轻亮白顶栏 */}
          {tab !== "briefing" && (
            <header className="px-5 pt-2 pb-2 flex items-center justify-between shrink-0 z-20">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-full crystal-orb flex items-center justify-center shrink-0">
                  <ZhiJieMark className="w-5 h-5" />
                </div>
                <div className="min-w-0 leading-tight">
                  <div className="text-[10.5px] text-slate-400 truncate">
                    知乎黑客松 S3 · 湾区共创季
                  </div>
                  <div className="text-[13px] font-semibold tracking-[-0.015em] text-[#0F172A] truncate">
                    知界 <span className="font-normal text-[#0066FF] text-[10.5px] ml-0.5 font-mono">ZHIJIE</span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => openAiDrawer("chat")}
                  className="h-8 px-2.5 rounded-full crystal-orb inline-flex items-center gap-1 text-[11px] font-medium text-[#0066FF] tactile-press"
                  title="打开知界 AI 参谋室"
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
                <ZhiJieMark className="w-10 h-10 animate-pulse" />
                <span className="text-[11px] tracking-[0.16em] uppercase font-mono">ZHIJIE</span>
              </div>
            ) : (
              <motion.div
                key={tab}
                initial={{ opacity: 0, y: 5 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
              >
                {/* ================= TAB 1: 知界 · 认知对撞台 ================= */}
                {tab === "briefing" && (
                  <div className="space-y-4">
                    {/* 1. 曜黑知界丝纹顶冠 + 跨界纯白水晶「一键对撞」输入栏 */}
                    <div>
                      <div className="relative -mx-5 px-5 pt-3 pb-8 bg-gradient-to-br from-[#0F1117] via-[#131926] to-[#111C33] rounded-b-[28px] overflow-hidden shadow-[0_14px_30px_-14px_rgba(15,23,42,0.4)]">
                        <SilkWavePattern />
                        <div className="pointer-events-none absolute -right-12 -top-10 w-40 h-40 rounded-full bg-[#0066FF]/20 blur-3xl" />
                        <div className="relative z-10 flex items-center justify-between gap-2.5">
                          <div className="min-w-0 space-y-1">
                            <div className="flex items-center gap-1.5 text-[10px] text-white/65">
                              <span className="shrink-0">
                                {greetingText}，{state.user.nickname}
                              </span>
                              <button
                                type="button"
                                onClick={() => openAiDrawer("model")}
                                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 font-mono text-[9.5px] text-sky-300 truncate max-w-[168px] tactile-press"
                                title="点击切换云端 / 本地大模型"
                              >
                                <span
                                  className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                                    state.ai_config.is_real_llm ? "bg-emerald-400" : "bg-amber-400"
                                  }`}
                                />
                                <span className="truncate">
                                  {state.ai_config.is_real_llm
                                    ? state.ai_config.effective_provider
                                    : todayDateLabel}
                                </span>
                              </button>
                            </div>
                            <h1 className="text-[17.5px] font-semibold leading-[1.28] tracking-[-0.02em] text-white">
                              撕开热议表层，看见认知真相
                            </h1>
                            <p className="text-[10.5px] text-white/55 truncate">
                              主流机会 · 亲历者避坑 · 海外对照，30 秒看清知乎热议
                            </p>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => openAiDrawer("chat")}
                              className="w-9 h-9 rounded-full crystal-orb-dark flex items-center justify-center text-amber-300 hover:text-white tactile-press"
                              title="知界 AI 参谋室"
                              aria-label="知界 AI 参谋室"
                            >
                              <Sparkles className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setTab("passport")}
                              className="w-9 h-9 rounded-full crystal-orb-dark flex items-center justify-center ring-1 ring-white/25 tactile-press"
                              title="个人认知护照"
                            >
                              <ZhiJieMark className="w-5 h-5" inverted />
                            </button>
                          </div>
                        </div>
                      </div>

                      {/* 跨界悬浮纯白水晶输入栏：输入任何话题按回车即刻启动三方认知对撞！ */}
                      <div className="-mt-5 relative z-20 flex items-center gap-2">
                        <div className="flex-1 h-11 rounded-[16px] bg-white/95 backdrop-blur-2xl border border-white px-3 flex items-center gap-2 shadow-[0_12px_28px_-10px_rgba(15,23,42,0.16),0_2px_6px_rgba(15,23,42,0.05)]">
                          <Search className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          <input
                            value={topicQuery}
                            onChange={(e) => setTopicQuery(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === "Enter" && topicQuery.trim().length >= 2) {
                                void handleRunCollision({
                                  topic: topicQuery.trim(),
                                  source_type: "custom_query",
                                });
                              }
                            }}
                            placeholder="输入任何想弄懂的问题，让 3 位 AI 专家现场对撞..."
                            className="flex-1 min-w-0 bg-transparent text-[12px] text-[#0F172A] placeholder:text-slate-400 focus:outline-none"
                          />
                          {topicQuery.trim().length >= 2 ? (
                            <button
                              type="button"
                              disabled={Boolean(collidingTopic)}
                              onClick={() =>
                                void handleRunCollision({
                                  topic: topicQuery.trim(),
                                  source_type: "custom_query",
                                })
                              }
                              className="px-2.5 py-1 rounded-full bg-[#0066FF] hover:bg-[#0052CC] text-white text-[10.5px] font-semibold inline-flex items-center gap-1 shrink-0 tactile-press disabled:opacity-50"
                            >
                              <Zap className="w-3 h-3" /> 对撞
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setShowRadarsDrawer((v) => !v)}
                              className={`w-7 h-7 rounded-[10px] flex items-center justify-center shrink-0 tactile-press ${
                                showRadarsDrawer
                                  ? "bg-[#0066FF] text-white"
                                  : "bg-[#111318] text-white hover:bg-black"
                              }`}
                              title="直连雷达与过滤管理"
                            >
                              <LayoutGrid className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* 可折叠值守雷达抽屉 */}
                    {showRadarsDrawer && (
                      <div className="crystal-card rounded-[24px] p-4 space-y-3 app-sheet">
                        <div className="flex items-center justify-between">
                          <span className="text-[12px] font-semibold text-[#0F172A]">
                            追踪雷达 · {state.radars.filter((r) => r.enabled).length}/{state.radars.length}
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              setShowRadarsDrawer(false);
                              setTab("blueprint");
                            }}
                            className="text-[11px] font-medium text-[#0066FF]"
                          >
                            探索定制 ›
                          </button>
                        </div>

                        <div className="divide-y divide-slate-900/[0.06]">
                          {state.radars.map((r) => (
                            <div key={r.id} className="py-2 flex items-center justify-between gap-2">
                              <span className="text-[12px] text-slate-700 truncate">{r.title}</span>
                              <button
                                type="button"
                                onClick={() => void handleToggleRadar(r.id, !r.enabled)}
                                className={`w-9 h-5 rounded-full p-0.5 transition-colors shrink-0 ${
                                  r.enabled ? "bg-[#0066FF]" : "bg-slate-200"
                                }`}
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
                            <Globe className="w-3 h-3 text-[#0066FF]" />
                            直连追踪知乎专栏 / 官网公告 / RSS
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
                              追踪
                            </button>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* 2. 一眼秒懂的 45 刻度瑞士半圆仪表卡（彻底告别看不懂的黑话！） */}
                    <section className="crystal-card rounded-[24px] px-4 pt-3 pb-3.5 space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11.5px] font-semibold text-[#0F172A] truncate">
                          {showSplitOnDial && latestCollision
                            ? "最近话题 · 观点分裂度"
                            : "今日热榜 · 吃瓜去水率"}
                        </span>
                        <div className="crystal-track rounded-full p-0.5 inline-flex items-center text-[10px] shrink-0">
                          <button
                            type="button"
                            onClick={() => setDialMode("purity")}
                            className={`px-2 py-0.5 rounded-full transition ${
                              !showSplitOnDial
                                ? "crystal-pill-active text-[#0F172A] font-semibold"
                                : "text-slate-500 hover:text-[#0F172A]"
                            }`}
                          >
                            热榜去水
                          </button>
                          <button
                            type="button"
                            disabled={!latestCollision}
                            onClick={() => setDialMode("split")}
                            className={`px-2 py-0.5 rounded-full transition disabled:opacity-40 ${
                              showSplitOnDial
                                ? "crystal-pill-active text-[#0F172A] font-semibold"
                                : "text-slate-500 hover:text-[#0F172A]"
                            }`}
                          >
                            观点分歧
                          </button>
                        </div>
                      </div>

                      <PantherHorizonDial
                        compact
                        variant="light"
                        percent={
                          showSplitOnDial && latestCollision
                            ? latestCollision.contrarian_pct
                            : filteredHotPct
                        }
                        valueText={
                          showSplitOnDial && latestCollision
                            ? String(latestCollision.contrarian_pct)
                            : String(filteredHotPct)
                        }
                        unitText="%"
                        subtitle={
                          showSplitOnDial && latestCollision
                            ? "亲历者提出反面提醒"
                            : "已替你拦掉吃瓜水文"
                        }
                        onClick={() => {
                          if (showSplitOnDial && latestCollision) {
                            handleOpenSavedCollision(latestCollision);
                          } else if (latestCollision) {
                            setDialMode("split");
                          }
                        }}
                      />

                      {showSplitOnDial && latestCollision ? (
                        <button
                          type="button"
                          onClick={() => handleOpenSavedCollision(latestCollision)}
                          className="w-full rounded-[14px] bg-slate-50 hover:bg-blue-50/70 border border-slate-200/70 px-3 py-2 flex items-center justify-between gap-2 text-left transition tactile-press"
                        >
                          <div className="min-w-0">
                            <div className="text-[11px] font-semibold text-[#0F172A] truncate">
                              「{latestCollision.topic}」
                            </div>
                            <div className="text-[10px] text-slate-500">
                              <span className="text-[#0066FF] font-semibold">
                                {latestCollision.consensus_pct}% 叫好
                              </span>{" "}
                              vs{" "}
                              <span className="text-amber-600 font-semibold">
                                {latestCollision.contrarian_pct}% 提醒避坑
                              </span>
                            </div>
                          </div>
                          <span className="text-[10.5px] font-semibold text-[#0066FF] shrink-0">
                            看圆桌 ›
                          </span>
                        </button>
                      ) : (
                        <div className="grid grid-cols-3 gap-1.5 text-center">
                          <div className="rounded-[12px] bg-slate-50 border border-slate-200/70 py-1.5 px-1">
                            <div className="font-mono text-[13px] font-semibold text-[#0F172A]">
                              {totalHotFetched}
                            </div>
                            <div className="text-[9.5px] text-slate-500">扫过热榜</div>
                          </div>
                          <div className="rounded-[12px] bg-amber-50/80 border border-amber-200/60 py-1.5 px-1">
                            <div className="font-mono text-[13px] font-semibold text-amber-700">
                              -{hotNoiseCount}
                            </div>
                            <div className="text-[9.5px] text-amber-700/80">拦掉吃瓜</div>
                          </div>
                          <div className="rounded-[12px] bg-blue-50/80 border border-blue-200/60 py-1.5 px-1">
                            <div className="font-mono text-[13px] font-semibold text-[#0066FF]">
                              {hotSignalCount}
                            </div>
                            <div className="text-[9.5px] text-[#0052CC]">精选干货</div>
                          </div>
                        </div>
                      )}
                    </section>

                    {/* 3. 核心王炸 A：知乎干货热榜 | 蓝海好问题 | 话题关系星图 */}
                    {state.zhihu_hot && state.zhihu_hot.connected && (
                      <section className="space-y-2.5">
                        <div className="flex items-center justify-between gap-1.5">
                          <div className="crystal-track rounded-full p-0.5 inline-flex items-center text-[10px] shrink-0">
                            <button
                              type="button"
                              onClick={() => setHomeViewMode("hot")}
                              className={`px-2 py-1 rounded-full transition inline-flex items-center gap-1 ${
                                homeViewMode === "hot"
                                  ? "crystal-pill-active text-[#0F172A] font-semibold"
                                  : "text-slate-500 hover:text-[#0F172A]"
                              }`}
                            >
                              <span className="w-1.5 h-1.5 rounded-full bg-[#0066FF]" />
                              知乎热榜
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setHomeViewMode("discover");
                                if (discoverItems.length === 0 && !loadingDiscover) {
                                  void loadDiscoverQuestions(false);
                                }
                              }}
                              className={`px-2 py-1 rounded-full transition inline-flex items-center gap-1 ${
                                homeViewMode === "discover"
                                  ? "crystal-pill-active text-[#0F172A] font-semibold"
                                  : "text-slate-500 hover:text-[#0F172A]"
                              }`}
                            >
                              <Compass className="w-2.5 h-2.5 text-emerald-600" />
                              蓝海好问
                            </button>
                            <button
                              type="button"
                              onClick={() => setHomeViewMode("starmap")}
                              className={`px-2 py-1 rounded-full transition inline-flex items-center gap-1 ${
                                homeViewMode === "starmap"
                                  ? "crystal-pill-active text-[#0F172A] font-semibold"
                                  : "text-slate-500 hover:text-[#0F172A]"
                              }`}
                            >
                              <Sparkles className="w-2.5 h-2.5 text-[#0066FF]" />
                              关系星图
                            </button>
                          </div>

                          <div className="flex items-center gap-1 shrink-0">
                            {homeViewMode === "hot" && (
                              <button
                                type="button"
                                disabled={aiRankingHot}
                                onClick={() => void handleAiRankHotList()}
                                className="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-blue-50 hover:bg-blue-100/90 text-[#0066FF] border border-blue-200/80 text-[10px] font-semibold tactile-press disabled:opacity-55"
                                title="让真实大模型重排热榜并写一句话锐评"
                              >
                                <Sparkles className={`w-2.5 h-2.5 ${aiRankingHot ? "animate-spin" : ""}`} />
                                <span>{aiRankingHot ? "筛榜中" : "AI筛榜"}</span>
                              </button>
                            )}
                            <button
                              type="button"
                              disabled={refreshingHot || loadingDiscover}
                              onClick={() => {
                                if (homeViewMode === "discover") {
                                  void loadDiscoverQuestions(true);
                                } else {
                                  void handleRefreshHotList();
                                }
                              }}
                              className="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-slate-100 hover:bg-slate-200/80 text-[10px] font-medium text-slate-600 hover:text-[#0066FF] tactile-press"
                            >
                              <RefreshCw
                                className={`w-2.5 h-2.5 ${
                                  refreshingHot || loadingDiscover ? "animate-spin text-[#0066FF]" : ""
                                }`}
                              />
                              <span>刷新</span>
                            </button>
                          </div>
                        </div>

                        {homeViewMode === "starmap" ? (
                          <CognitiveStarMap
                            coreTitle={state.user.sub_focus || state.user.profession || "知界星核"}
                            hotSignals={state.zhihu_hot.signal_items}
                            collisions={state.collisions}
                            resources={state.authoritative_resources}
                            onStartCollision={(item) =>
                              void handleRunCollision({
                                topic: item.title,
                                source_type: "zhihu_hot",
                                hot_excerpt: item.excerpt,
                                hot_url: item.url,
                              })
                            }
                            onOpenCollision={handleOpenSavedCollision}
                            onCrossCollide={(topicA, topicB) =>
                              void handleRunCollision({
                                topic: `跨界碰撞：「${topicA.slice(0, 22)}」×「${topicB.slice(0, 22)}」会撞出什么新机会与隐性坑？`,
                                source_type: "custom_query",
                              })
                            }
                          />
                        ) : homeViewMode === "discover" ? (
                          <div className="crystal-card rounded-[22px] p-3.5 space-y-2.5">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[11px] font-semibold text-[#0F172A]">
                                知乎蓝海真问题（高关注 · 适合深答与拆解）
                              </span>
                              {discoverVia && (
                                <span className="text-[9.5px] font-mono text-emerald-700 bg-emerald-50 border border-emerald-200/70 px-1.5 py-0.5 rounded-full shrink-0">
                                  {discoverVia === "zhihu_official_discovery" ? "官方发现" : "实时挖掘"}
                                </span>
                              )}
                            </div>

                            {loadingDiscover && discoverItems.length === 0 ? (
                              <div className="py-6 text-center text-[11.5px] text-slate-400">
                                正在调用知乎问题发现接口寻找高潜蓝海问题...
                              </div>
                            ) : (
                              <div className="divide-y divide-slate-900/[0.06]">
                                {discoverItems.slice(0, 5).map((q) => (
                                  <div
                                    key={q.id}
                                    className="py-2.5 first:pt-0.5 last:pb-0.5 flex items-start justify-between gap-2.5"
                                  >
                                    <div className="min-w-0 flex-1 space-y-1">
                                      <div className="flex items-center gap-1.5">
                                        <span className="px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 text-[9.5px] font-semibold shrink-0">
                                          {q.category_tag}
                                        </span>
                                        <span className="text-[9.5px] text-slate-400 font-mono truncate">
                                          {q.answer_count > 0 ? `${q.answer_count} 回答` : "潜力问题"}
                                        </span>
                                      </div>
                                      <a
                                        href={q.url}
                                        target="_blank"
                                        rel="noreferrer"
                                        className="block text-[12px] font-semibold leading-[1.42] text-[#0F172A] hover:text-[#0066FF] line-clamp-2"
                                      >
                                        {q.title}
                                      </a>
                                      <div className="text-[10px] text-emerald-700/90 line-clamp-2">
                                        {q.opportunity_reason}
                                      </div>
                                    </div>
                                    <button
                                      type="button"
                                      disabled={theaterStreaming}
                                      onClick={() =>
                                        void handleRunCollision({
                                          topic: q.title,
                                          source_type: "zhihu_hot",
                                          hot_excerpt: q.excerpt,
                                          hot_url: q.url,
                                        })
                                      }
                                      className="mt-1 px-2.5 py-1.5 rounded-full bg-[#111318] hover:bg-[#0066FF] text-white text-[10.5px] font-semibold inline-flex items-center gap-1 shrink-0 tactile-press disabled:opacity-50"
                                    >
                                      <Zap className="w-3 h-3 text-amber-300" /> 拆解
                                    </button>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        ) : (
                          <>
                            <div className="crystal-card rounded-[22px] p-3 divide-y divide-slate-900/[0.06]">
                              {state.zhihu_hot.signal_items.slice(0, 4).map((item) => {
                                const isBusy = collidingTopic === item.title;
                                return (
                                  <div
                                    key={item.id}
                                    className="py-2.5 first:pt-0.5 last:pb-0.5 flex items-start justify-between gap-2.5"
                                  >
                                    <div className="min-w-0 flex-1 space-y-1">
                                      <div className="flex items-center gap-1.5">
                                        <span className="font-mono text-[10px] font-bold text-[#0066FF] bg-blue-50 px-1.5 py-0.5 rounded shrink-0">
                                          #{item.rank}
                                        </span>
                                        <span className="text-[9.5px] font-medium text-slate-500 truncate">
                                          {item.category_tag} · {item.heat_text}
                                        </span>
                                      </div>
                                      <a
                                        href={item.url}
                                        target="_blank"
                                        rel="noreferrer"
                                        className="block text-[12px] font-semibold leading-[1.42] text-[#0F172A] hover:text-[#0066FF] line-clamp-2"
                                      >
                                        {item.title}
                                      </a>
                                      <div className="text-[10px] text-emerald-700/95 line-clamp-2 leading-[1.45]">
                                        {item.relevance_reason}
                                      </div>
                                    </div>

                                    <button
                                      type="button"
                                      disabled={theaterStreaming}
                                      onClick={() =>
                                        void handleRunCollision({
                                          topic: item.title,
                                          source_type: "zhihu_hot",
                                          hot_excerpt: item.excerpt,
                                          hot_url: item.url,
                                        })
                                      }
                                      className={`mt-1 px-2.5 py-1.5 rounded-full text-[10.5px] font-semibold inline-flex items-center gap-1 shrink-0 tactile-press transition ${
                                        isBusy
                                          ? "bg-blue-100 text-[#0066FF]"
                                          : "bg-[#111318] hover:bg-[#0066FF] text-white"
                                      } disabled:opacity-55`}
                                    >
                                      <Zap className={`w-3 h-3 ${isBusy ? "animate-spin" : "text-amber-300"}`} />
                                      <span>{isBusy ? "直播中" : "对撞"}</span>
                                    </button>
                                  </div>
                                );
                              })}
                            </div>

                            {/* 可展开查看被知界自动拦截的吃瓜热榜（让评委直观看到降噪威力！） */}
                            {state.zhihu_hot.noise_items.length > 0 && (
                              <div>
                                <button
                                  type="button"
                                  onClick={() => setShowNoiseHot((v) => !v)}
                                  className="w-full py-1.5 px-3 rounded-full bg-slate-200/60 hover:bg-slate-200/90 text-[10.5px] font-medium text-slate-500 flex items-center justify-between transition"
                                >
                                  <span className="inline-flex items-center gap-1">
                                    <Filter className="w-3 h-3 text-slate-400" />
                                    已为你自动屏蔽 {state.zhihu_hot.noise_items.length} 条吃瓜与弱相关热榜
                                  </span>
                                  <ChevronDown
                                    className={`w-3.5 h-3.5 transition-transform ${
                                      showNoiseHot ? "rotate-180" : ""
                                    }`}
                                  />
                                </button>
                                {showNoiseHot && (
                                  <div className="mt-2 rounded-[18px] bg-white/70 border border-slate-200/70 p-3 space-y-1.5 app-sheet">
                                    {state.zhihu_hot.noise_items.slice(0, 6).map((n) => (
                                      <div
                                        key={n.id}
                                        className="flex items-center justify-between gap-2 text-[10.5px] text-slate-400"
                                      >
                                        <span className="truncate line-through">{n.title}</span>
                                        <span className="shrink-0 text-[9.5px] px-1.5 py-0.5 rounded bg-slate-100 text-slate-500">
                                          {n.category_tag}
                                        </span>
                                      </div>
                                    ))}
                                  </div>
                                )}
                              </div>
                            )}
                          </>
                        )}
                      </section>
                    )}

                    {/* 4. 核心王炸 B：已生成的「三方认知对撞卡」黑白撞色画廊 */}
                    {state.collisions.length > 0 && (
                      <section className="space-y-2.5">
                        <div className="flex items-center justify-between">
                          <h2 className="text-[13.5px] font-semibold text-[#0F172A] inline-flex items-center gap-1.5">
                            <Scale className="w-3.5 h-3.5 text-[#0066FF]" />
                            三方认知对撞卡
                          </h2>
                          <button
                            type="button"
                            onClick={() => setTab("passport")}
                            className="text-[11px] font-medium text-[#0066FF]"
                          >
                            卡包 ({state.collisions.length}) ›
                          </button>
                        </div>

                        <div className="flex gap-3 overflow-x-auto no-scrollbar -mx-5 px-5 pb-1.5 snap-x snap-mandatory">
                          {state.collisions.slice(0, 6).map((col, idx) => {
                            const isDark = idx === 0;
                            return (
                              <article
                                key={col.id}
                                onClick={() => handleOpenSavedCollision(col)}
                                className={`snap-start shrink-0 rounded-[24px] p-4 flex flex-col justify-between cursor-pointer select-none tactile-press group ${
                                  isDark
                                    ? "w-[214px] h-[196px] bg-gradient-to-br from-[#181D2B] via-[#111520] to-[#0A0C12] text-white shadow-[0_18px_36px_-14px_rgba(15,23,42,0.45)]"
                                    : "w-[202px] h-[196px] crystal-card-bright text-[#0F172A]"
                                }`}
                              >
                                <div className="flex items-center justify-between gap-1.5">
                                  <span
                                    className={`px-2 py-0.5 rounded-full text-[9.5px] font-semibold ${
                                      isDark
                                        ? "bg-amber-400/20 text-amber-300 border border-amber-300/30"
                                        : "bg-blue-50 text-[#0066FF] border border-blue-100"
                                    }`}
                                  >
                                    ⚡ {col.blindspot_tag}
                                  </span>
                                  <span
                                    className={`font-mono text-[9.5px] font-semibold ${
                                      isDark ? "text-sky-300" : "text-amber-600"
                                    }`}
                                  >
                                    {col.consensus_pct}/{col.contrarian_pct}
                                  </span>
                                </div>

                                <div className="space-y-1.5 my-auto pt-1.5">
                                  <h3
                                    className={`text-[12.5px] font-semibold leading-[1.38] line-clamp-2 ${
                                      isDark ? "text-white" : "text-[#0F172A]"
                                    }`}
                                  >
                                    {col.topic}
                                  </h3>
                                  <p
                                    className={`text-[10.5px] leading-[1.52] line-clamp-2 ${
                                      isDark ? "text-white/65" : "text-slate-500"
                                    }`}
                                  >
                                    “{col.insight_quote}”
                                  </p>
                                </div>

                                <div className="space-y-1.5">
                                  <div className="h-1.5 rounded-full bg-white/15 overflow-hidden flex">
                                    <div
                                      className="h-full bg-[#0066FF]"
                                      style={{ width: `${col.consensus_pct}%` }}
                                    />
                                    <div
                                      className="h-full bg-amber-400"
                                      style={{ width: `${col.contrarian_pct}%` }}
                                    />
                                  </div>
                                  <div className="flex items-center justify-between text-[9.5px]">
                                    <span className={isDark ? "text-white/50" : "text-slate-400"}>
                                      {col.split_label}
                                    </span>
                                    <span
                                      className={`font-semibold ${
                                        isDark ? "text-sky-300" : "text-[#0066FF]"
                                      }`}
                                    >
                                      查看三方 ›
                                    </span>
                                  </div>
                                </div>
                              </article>
                            );
                          })}
                        </div>
                      </section>
                    )}

                    {/* 5. 精选国内 + 国际双轨情报画廊 */}
                    {galleryBriefings.length > 0 && (
                      <section className="space-y-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <h2 className="text-[13.5px] font-semibold text-[#0F172A] shrink-0">
                            精选双轨信号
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
                                className={`snap-start shrink-0 rounded-[24px] p-4 flex flex-col justify-between cursor-pointer select-none tactile-press group ${
                                  isObsidianHero
                                    ? "w-[196px] h-[188px] bg-gradient-to-br from-[#1A1D26] via-[#12141B] to-[#0B0D12] text-white shadow-[0_18px_36px_-14px_rgba(15,23,42,0.45)]"
                                    : "w-[186px] h-[188px] crystal-card-bright text-[#0F172A]"
                                }`}
                              >
                                <div className="flex items-center justify-between gap-1.5">
                                  <span
                                    className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 ${accent.orb}`}
                                  >
                                    {renderCardIcon(b.urgency, cat, "w-3.5 h-3.5")}
                                  </span>
                                  <div className="flex items-center gap-1 min-w-0">
                                    <span
                                      className={`px-1.5 py-0.5 rounded-md text-[9px] font-semibold shrink-0 ${
                                        isGlobal
                                          ? isObsidianHero
                                            ? "bg-indigo-400/25 text-indigo-200"
                                            : "bg-indigo-50 text-indigo-600"
                                          : isObsidianHero
                                          ? "bg-emerald-400/20 text-emerald-200"
                                          : "bg-emerald-50 text-emerald-700"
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

                                <div className="space-y-1 my-auto pt-1.5">
                                  <h3
                                    className={`text-[12.5px] font-semibold leading-[1.38] line-clamp-2 ${
                                      isObsidianHero ? "text-white" : "text-[#0F172A]"
                                    }`}
                                  >
                                    {b.title}
                                  </h3>
                                  <p
                                    className={`text-[10.5px] leading-[1.52] line-clamp-2 ${
                                      isObsidianHero ? "text-white/65" : "text-slate-500"
                                    }`}
                                  >
                                    {sanitizeBrandCopy(b.fact_summary)}
                                  </p>
                                </div>

                                <div className="flex items-center justify-between pt-1">
                                  <span
                                    className={`text-[10px] truncate max-w-[112px] ${
                                      isObsidianHero ? "text-white/45" : "text-slate-400"
                                    }`}
                                  >
                                    {cleanSourceLabel(b.source_name)}
                                  </span>
                                  <span
                                    className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 ${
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
                      </section>
                    )}

                    {/* 6. 习惯感知名人名言激励卡（真 AI 实时生成 + 防重复换一句） */}
                    {activeQuote && (
                      <section>
                        <div className="crystal-card rounded-[22px] p-3.5 relative overflow-hidden">
                          <div className="absolute left-0 top-3.5 bottom-3.5 w-[3px] rounded-r-full bg-gradient-to-b from-[#0066FF] via-amber-500 to-orange-500" />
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
                              >
                                <RefreshCw className={`w-2.5 h-2.5 ${rotatingQuote ? "animate-spin" : ""}`} />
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

                    {/* 7. 权威官方直达 + 一键打开「真题与软件」实战宝典 */}
                    {state.authoritative_resources && state.authoritative_resources.length > 0 && (
                      <section className="space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <h2 className="text-[13.5px] font-semibold text-[#0F172A] shrink-0">
                              权威直达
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
                            className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-blue-50 text-[#0066FF] border border-blue-100 hover:bg-blue-100/80 text-[10.5px] font-semibold shrink-0 tactile-press"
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
                              <div className="text-[10px] text-slate-400 line-clamp-1">{res.desc}</div>
                            </a>
                          ))}
                        </div>
                      </section>
                    )}

                    {/* 8. 极简无框「今日行动」清单 */}
                    <section className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <h2 className="text-[13.5px] font-semibold text-[#0F172A]">今日微行动</h2>
                          <span className="font-mono text-[10.5px] text-slate-400">
                            {doneActionCount}/{state.briefings.length}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => setAddingQuickAction((v) => !v)}
                          className="inline-flex items-center gap-1 text-[11px] font-medium text-[#0066FF]"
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
                            placeholder="如：核对 1 条知乎高赞避坑贴 / 精听 1 套真题..."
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
                          {visibleBriefings.slice(0, 5).map((b) => {
                            const cat = cleanCategoryLabel(b.category_label, b.urgency);
                            const accent = getCategoryAccent(cat, b.urgency, false);
                            return (
                              <div key={b.id} className="py-3 flex items-center gap-3 group">
                                <button
                                  type="button"
                                  onClick={() =>
                                    void handleBriefingUpdate(b.id, { action_done: !b.action_done })
                                  }
                                  className={`w-[18px] h-[18px] rounded-[5.5px] border flex items-center justify-center shrink-0 transition tactile-press ${
                                    b.action_done
                                      ? "bg-[#111318] border-[#111318] text-white"
                                      : "border-slate-300 bg-white/80 hover:border-[#0066FF]"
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
                                      b.action_done ? "line-through text-slate-400" : "text-[#0F172A]"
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

                {/* ================= TAB 2: 深度探索定制 ================= */}
                {tab === "blueprint" && (
                  <BlueprintWizard
                    initialRawInput={state.user.raw_input}
                    onboardingDone={state.user.onboarding_done}
                    aiModelLabel={state.ai_config.effective_provider || state.ai_config.model_name}
                    isRealLlm={Boolean(state.ai_config.is_real_llm)}
                    onOpenAiSettings={() => openAiDrawer("model")}
                    onConfirmed={async () => {
                      await loadState();
                      setTab("briefing");
                    }}
                    onToast={showToast}
                  />
                )}

                {/* ================= TAB 3: 认知攻坚与 10 秒复盘 ================= */}
                {tab === "campaigns" && (
                  <CampaignsPanel
                    nickname={state.user.nickname}
                    profession={state.user.profession || "知识探索者"}
                    campaigns={state.campaigns}
                    onAskAiPlan={(prompt) => openAiDrawer("chat", prompt)}
                    onRefresh={() => loadState()}
                    onUpgradeNeeded={() => setTab("passport")}
                    onToast={showToast}
                  />
                )}

                {/* ================= TAB 4: 知界 · 个人认知护照（保留 V6 3D 扇形黑卡！） ================= */}
                {tab === "passport" && (
                  <CognitivePassportPanel
                    nickname={state.user.nickname}
                    profession={state.user.profession || "知识探索者"}
                    aiConfig={state.ai_config}
                    zhihuConfig={state.zhihu_config}
                    collisions={state.collisions}
                    tokenLogs={state.token_logs}
                    stats={state.stats}
                    webhookUrl={state.user.webhook_url}
                    webhookType={state.user.webhook_type}
                    pushSchedule={state.user.push_schedule}
                    onSelectCollision={handleOpenSavedCollision}
                    onOpenAiSettings={() => openAiDrawer("model")}
                    onRefresh={() => loadState()}
                    onToast={showToast}
                  />
                )}
              </motion.div>
            )}
          </main>

          {/* 实时多智能体检索 × 三方专家圆桌 SSE 直播剧场抽屉 */}
          <RoundtableTheaterDrawer
            open={theaterOpen}
            streamingTopic={theaterTopic}
            liveSteps={theaterSteps}
            liveSources={theaterSources}
            liveTurns={theaterTurns}
            streaming={theaterStreaming}
            collision={activeCollision}
            onClose={() => {
              if (!theaterStreaming) {
                setTheaterOpen(false);
              }
            }}
            onToggleAction={handleToggleCollisionAction}
            onAppendChallengeResult={(uTurn, aTurn, extraSrc) => {
              setTheaterTurns((prev) => [...prev, uTurn, aTurn]);
              if (extraSrc.length > 0) {
                setTheaterSources((prev) => {
                  const urls = new Set(prev.map((x) => x.url));
                  return [...prev, ...extraSrc.filter((s) => !urls.has(s.url))];
                });
              }
              void loadState();
            }}
            onToast={showToast}
          />

          {/* 精读简报悬浮抽屉 */}
          <Drawer.Root
            open={Boolean(activeBriefing)}
            onOpenChange={(open) => {
              if (!open) setActiveBriefingId(null);
            }}
          >
            <Drawer.Portal>
              <Drawer.Overlay className="fixed inset-0 z-50 bg-slate-900/35 backdrop-blur-sm" />
              <Drawer.Content className="fixed bottom-4 inset-x-0 mx-auto z-50 w-[calc(100%-24px)] max-w-[386px] max-h-[82dvh] rounded-[30px] bg-white/95 backdrop-blur-3xl border border-white shadow-[0_24px_64px_rgba(15,23,42,0.22)] outline-none flex flex-col overflow-hidden text-[#0F172A]">
                <div className="pt-3 pb-2 shrink-0 flex justify-center">
                  <div className="w-9 h-1 rounded-full bg-slate-300" />
                </div>

                {activeBriefing && (
                  <div className="overflow-y-auto px-5 pb-6 pt-1 space-y-4 no-scrollbar">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-500">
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
                      </span>
                      <button
                        type="button"
                        onClick={() => setActiveBriefingId(null)}
                        className="w-7 h-7 rounded-full bg-slate-100 flex items-center justify-center text-slate-500"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="space-y-1">
                      <Drawer.Title className="text-[16px] font-semibold leading-[1.38] text-[#0F172A]">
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
                      <div className="inline-flex items-center gap-1 text-[10.5px] font-semibold text-[#0066FF]">
                        <Sparkles className="w-3 h-3" /> 知界研判 · 与你相关
                      </div>
                      <p className="text-[12px] leading-[1.68] text-slate-700">
                        {sanitizeBrandCopy(activeBriefing.why_for_you)}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        const t = activeBriefing.title;
                        const u = activeBriefing.source_url;
                        setActiveBriefingId(null);
                        void handleRunCollision({ topic: t, source_type: "custom_query", hot_url: u });
                      }}
                      className="w-full py-2.5 rounded-full bg-[#0066FF] hover:bg-[#0052CC] text-white text-[12px] font-semibold inline-flex items-center justify-center gap-1.5 tactile-press"
                    >
                      <Zap className="w-3.5 h-3.5 text-amber-300" />
                      <span>对该情报发起「三方认知对撞」</span>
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
                          className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full text-[11px] font-medium ${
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
                          className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full text-[11px] font-medium ${
                            activeBriefing.feedback === -1
                              ? "bg-rose-50 text-rose-600 border border-rose-200"
                              : "bg-slate-100 text-slate-500"
                          }`}
                        >
                          <ThumbsDown className="w-3 h-3" /> 屏蔽
                        </button>
                      </div>

                      {activeBriefing.source_url && (
                        <a
                          href={activeBriefing.source_url}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full apple-white-cta text-[11.5px] font-semibold shrink-0"
                        >
                          原信源直达 <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </div>
                  </div>
                )}
              </Drawer.Content>
            </Drawer.Portal>
          </Drawer.Root>

          {/* 专属领域「真题与软件」实战宝典悬浮抽屉 */}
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
                      <Drawer.Description className="text-[10.5px] text-slate-400">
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
                      className="w-7 h-7 rounded-full bg-slate-100 flex items-center justify-center text-slate-500 shrink-0"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="overflow-y-auto px-5 py-4 space-y-5 no-scrollbar">
                    {state.practical_advice?.length > 0 && (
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
                              <p className="text-[11px] leading-[1.6] text-slate-600">{adv.detail}</p>
                            </div>
                          ))}
                        </div>
                      </section>
                    )}

                    {state.recommended_creators && state.recommended_creators.length > 0 && (
                      <section className="space-y-2">
                        <h3 className="text-[12.5px] font-semibold text-[#0F172A] inline-flex items-center gap-1.5">
                          <Globe className="w-3.5 h-3.5 text-[#0066FF]" />
                          国内外平台与高口碑博主推荐
                        </h3>
                        <div className="space-y-2">
                          {state.recommended_creators.map((c, idx) => (
                            <a
                              key={c.name + idx}
                              href={c.url}
                              target="_blank"
                              rel="noreferrer"
                              className="block rounded-[18px] bg-slate-50 border border-slate-200/70 p-3 space-y-1 hover:bg-slate-100/80 transition"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <div className="flex items-center gap-1.5 min-w-0">
                                  <span
                                    className={`px-1 py-0.5 rounded text-[8.5px] font-semibold shrink-0 ${
                                      c.region === "global"
                                        ? "bg-indigo-50 text-indigo-600"
                                        : "bg-emerald-50 text-emerald-700"
                                    }`}
                                  >
                                    {c.region === "global" ? "国外" : "国内"}
                                  </span>
                                  <span className="px-1.5 py-0.5 rounded bg-white border border-slate-200 text-[9px] font-semibold text-slate-700 shrink-0">
                                    {c.platform}
                                  </span>
                                  <span className="text-[11.5px] font-semibold text-[#0F172A] truncate">
                                    {c.name}
                                  </span>
                                </div>
                                <ExternalLink className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                              </div>
                              <div className="text-[10.5px] font-medium text-[#0052CC]">
                                {c.specialty}
                              </div>
                              <div className="text-[10px] text-slate-600 leading-relaxed">
                                {c.why_trust}
                              </div>
                            </a>
                          ))}
                        </div>
                      </section>
                    )}

                    {state.past_papers?.length > 0 && (
                      <section className="space-y-2">
                        <h3 className="text-[12.5px] font-semibold text-[#0F172A] inline-flex items-center gap-1.5">
                          <BookOpen className="w-3.5 h-3.5 text-[#0066FF]" />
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
                                <p className="text-[10.5px] text-slate-500 leading-relaxed">{paper.desc}</p>
                              </div>
                              <ExternalLink className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                            </a>
                          ))}
                        </div>
                      </section>
                    )}

                    {state.popular_apps?.length > 0 && (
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
                  </div>
                </Drawer.Content>
              </Drawer.Portal>
            </Drawer.Root>
          )}

          {/* 知界 AI 参谋室 & 多模型引擎配置悬浮抽屉 */}
          {state && (
            <AiAdvisorDrawer
              open={aiDrawerOpen}
              initialMode={aiDrawerMode}
              initialPrompt={aiInitialPrompt}
              onOpenChange={setAiDrawerOpen}
              aiConfig={state.ai_config}
              aiPresets={state.ai_presets}
              messages={state.ai_messages}
              onRefresh={() => loadState()}
              onAdopted={async () => {
                await loadState();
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
