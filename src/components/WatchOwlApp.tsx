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
  SavedBlueprintRecord,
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
  saved_blueprints?: SavedBlueprintRecord[];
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

function getCategoryAccent(_label: string, urgency: BriefingView["urgency"], onDarkCard: boolean) {
  if (urgency === "red_alert") {
    return {
      orb: onDarkCard
        ? "bg-white text-[#141416]"
        : "bg-[#141416] text-white",
      text: onDarkCard ? "text-white/70" : "text-[#141416]",
      dot: "bg-[#141416]",
    };
  }
  return {
    orb: onDarkCard
      ? "bg-white/15 text-white"
      : "bg-[#F4F4F5] text-[#141416] border border-black/[0.05]",
    text: onDarkCard ? "text-white/60" : "text-zinc-500",
    dot: "bg-zinc-400",
  };
}

function getResourceBadgeStyle(_badge: string): string {
  return "bg-[#F4F4F5] text-zinc-700 border border-black/[0.05]";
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
  const [quickExplorePrompt, setQuickExplorePrompt] = useState<string>("");
  const [blueprintAnalyzing, setBlueprintAnalyzing] = useState(false);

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
    if (theaterStreaming) {
      setTheaterOpen(true);
      showToast("当前已有圆桌对撞进行中，已为你切回现场");
      return;
    }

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

      {/* 钛黑真机框 + Apple 极简黑白画布 */}
      <div className="relative w-full sm:w-[404px] h-[100dvh] sm:h-[min(808px,calc(100dvh-2.5rem))] sm:rounded-[48px] sm:p-[9px] sm:bg-gradient-to-b sm:from-[#363A44] sm:via-[#1B1E25] sm:to-[#0E1015] sm:titanium-chassis flex">
        <div className="relative flex-1 panther-canvas sm:rounded-[39px] flex flex-col overflow-hidden text-[#141416]">
          {/* 自适应状态栏 */}
          <div
            className={`hidden sm:flex items-center justify-between px-7 pt-2.5 pb-1 text-[10.5px] font-medium shrink-0 select-none transition-colors ${
              darkStatusBar ? "bg-[#141416] text-white/90" : "bg-transparent text-[#141416]/80"
            }`}
          >
            <span className="font-mono">{clockText}</span>
            <div className="w-[82px] h-[19px] rounded-full bg-[#0B0D12]" />
            <span className="inline-flex items-center gap-1.5 font-mono text-[10px]">
              <span>5G</span>
              <span
                className={`w-[18px] h-[9px] rounded-[2.5px] border p-[1.2px] inline-flex items-center ${
                  darkStatusBar ? "border-white/50" : "border-black/45"
                }`}
              >
                <span
                  className={`h-full rounded-[1px] ${darkStatusBar ? "bg-white" : "bg-[#141416]"}`}
                  style={{ width: "86%" }}
                />
              </span>
            </span>
          </div>

          {/* 非首页极简黑白顶栏 */}
          {tab !== "briefing" && (
            <header className="px-5 pt-2.5 pb-2 flex items-center justify-between shrink-0 z-20">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-full crystal-orb flex items-center justify-center shrink-0">
                  <ZhiJieMark className="w-4 h-4" />
                </div>
                <div className="min-w-0 leading-tight">
                  <div className="text-[14px] font-semibold tracking-[-0.02em] text-[#141416] truncate">
                    知界 <span className="font-normal text-zinc-400 text-[10.5px] ml-1 font-mono">ZHIJIE</span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => openAiDrawer("chat")}
                  className="h-8 px-3 rounded-full crystal-orb inline-flex items-center gap-1 text-[11px] font-medium text-[#141416] tactile-press"
                  title="打开 AI 参谋室"
                >
                  <Sparkles className="w-3 h-3" />
                  <span>AI</span>
                </button>
                {installPrompt && (
                  <button
                    type="button"
                    onClick={() => void installPrompt.prompt()}
                    className="w-8 h-8 rounded-full crystal-orb flex items-center justify-center text-[#141416] tactile-press"
                    title="安装到主屏幕"
                  >
                    <Smartphone className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </header>
          )}

          {/* 后台进行中任务状态浮条（切页或收起圆桌绝不中断，点击随时返回） */}
          {((blueprintAnalyzing && tab !== "blueprint") || (theaterStreaming && !theaterOpen)) && (
            <div className="px-5 pt-2 shrink-0 z-30 flex flex-col gap-1.5">
              {blueprintAnalyzing && tab !== "blueprint" && (
                <button
                  type="button"
                  onClick={() => setTab("blueprint")}
                  className="w-full rounded-full bg-[#141416] text-white px-3.5 py-2 text-[11px] font-medium flex items-center justify-between gap-2 shadow-md tactile-press"
                >
                  <span className="inline-flex items-center gap-2 truncate">
                    <span className="w-1.5 h-1.5 rounded-full bg-white animate-ping shrink-0" />
                    正在后台生成专属方案与计划（完成后自动保存）
                  </span>
                  <span className="text-[10.5px] text-white/70 shrink-0">查看 →</span>
                </button>
              )}
              {theaterStreaming && !theaterOpen && (
                <button
                  type="button"
                  onClick={() => setTheaterOpen(true)}
                  className="w-full rounded-full bg-[#141416] text-white px-3.5 py-2 text-[11px] font-medium flex items-center justify-between gap-2 shadow-md tactile-press"
                >
                  <span className="inline-flex items-center gap-2 truncate">
                    <span className="w-1.5 h-1.5 rounded-full bg-white animate-ping shrink-0" />
                    圆桌对撞后台进行中：{theaterTopic.slice(0, 14)}
                  </span>
                  <span className="text-[10.5px] text-white/70 shrink-0">返回 →</span>
                </button>
              )}
            </div>
          )}

          {/* 主内容滚动区（四页常驻挂载，切页零丢失生成状态与输入草稿） */}
          <main
            ref={mainRef}
            className={`flex-1 overflow-y-auto px-5 pb-32 no-scrollbar ${
              tab === "briefing" ? "pt-0" : "pt-2"
            }`}
          >
            {!state ? (
              <div className="h-full flex flex-col items-center justify-center gap-3 text-zinc-400">
                <ZhiJieMark className="w-10 h-10 animate-pulse" />
                <span className="text-[11px] tracking-[0.16em] uppercase font-mono">ZHIJIE</span>
              </div>
            ) : (
              <div>
                {/* ================= TAB 1: 知界 · 极简黑白主页 ================= */}
                <div className={tab === "briefing" ? "block" : "hidden"}>
                  <div className="space-y-5">
                    {/* 1. 极简曜黑丝纹顶冠 + 纯白悬浮搜索框（精准对标黑白高定参考） */}
                    <div>
                      <div className="relative -mx-5 px-5 pt-4 pb-9 bg-[#141416] rounded-b-[28px] overflow-hidden">
                        <SilkWavePattern />
                        <div className="relative z-10 flex items-start justify-between gap-3">
                          <div className="min-w-0 space-y-1.5">
                            <button
                              type="button"
                              onClick={() => openAiDrawer("model")}
                              className="text-[11px] text-white/55 hover:text-white/80 transition truncate block text-left"
                              title="点击切换 AI 模型引擎"
                            >
                              {greetingText}，{state.user.nickname}
                            </button>
                            <h1 className="text-[21px] font-semibold leading-[1.28] tracking-[-0.025em] text-white">
                              发现真相，
                              <br />
                              先看反面
                            </h1>
                          </div>

                          <div className="flex items-center gap-2 shrink-0 pt-0.5">
                            <button
                              type="button"
                              onClick={() => openAiDrawer("chat")}
                              className="w-9 h-9 rounded-full crystal-orb-dark flex items-center justify-center text-white/85 hover:text-white tactile-press"
                              title="AI 参谋室"
                              aria-label="AI 参谋室"
                            >
                              <Sparkles className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setTab("passport")}
                              className="w-9 h-9 rounded-full bg-white flex items-center justify-center tactile-press"
                              title="个人认知护照"
                            >
                              <ZhiJieMark className="w-5 h-5" />
                            </button>
                          </div>
                        </div>
                      </div>

                      {/* 跨界纯白悬浮搜索框 */}
                      <div className="-mt-5 relative z-20 space-y-2.5">
                        <div className="h-11 rounded-ios-md bg-white border border-black/[0.06] px-3.5 flex items-center gap-2 shadow-[0_12px_28px_-12px_rgba(0,0,0,0.14)]">
                          <Search className="w-4 h-4 text-zinc-400 shrink-0" />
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
                            placeholder="搜索或输入任意问题..."
                            className="flex-1 min-w-0 bg-transparent text-[12.5px] text-[#141416] placeholder:text-zinc-400 focus:outline-none"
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
                              className="px-3 py-1 rounded-full bg-[#141416] hover:bg-black text-white text-[11px] font-medium shrink-0 tactile-press disabled:opacity-50"
                            >
                              对撞
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setShowRadarsDrawer((v) => !v)}
                              className={`w-7 h-7 rounded-ios-sm flex items-center justify-center shrink-0 tactile-press ${
                                showRadarsDrawer
                                  ? "bg-zinc-200 text-[#141416]"
                                  : "bg-[#141416] text-white hover:bg-black"
                              }`}
                              title="雷达与过滤管理"
                            >
                              <LayoutGrid className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>

                        {/* 一键零门槛快捷入口：不打字直接体验 3 大高光场景 */}
                        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                          <button
                            type="button"
                            onClick={() => {
                              setQuickExplorePrompt(
                                "我想系统提升服装搭配和日常审美，请区分国内平台（知乎/B站/小红书）和国外平台（YouTube/Pinterest/Instagram），给我推荐高口碑不恰饭的国内外博主、穿搭工具软件与避坑建议。"
                              );
                              setTab("blueprint");
                            }}
                            className="shrink-0 px-3 py-1 rounded-full bg-white border border-black/[0.06] text-[10.5px] text-zinc-600 hover:text-[#141416] hover:border-black/20 transition tactile-press"
                          >
                            服装搭配 · 国内外博主
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setQuickExplorePrompt(
                                "我想系统学好英语口语和听力，请区分国内外平台给我推荐最靠谱的英语博主（B站/知乎 vs YouTube/Podcast）、热门学习软件排行和历年真题。"
                              );
                              setTab("blueprint");
                            }}
                            className="shrink-0 px-3 py-1 rounded-full bg-white border border-black/[0.06] text-[10.5px] text-zinc-600 hover:text-[#141416] hover:border-black/20 transition tactile-press"
                          >
                            学英语 · 宝藏博主
                          </button>
                          {state.zhihu_hot?.signal_items?.[0] && (
                            <button
                              type="button"
                              disabled={theaterStreaming}
                              onClick={() => {
                                const top = state.zhihu_hot.signal_items[0];
                                void handleRunCollision({
                                  topic: top.title,
                                  source_type: "zhihu_hot",
                                  hot_excerpt: top.excerpt,
                                  hot_url: top.url,
                                });
                              }}
                              className="shrink-0 px-3 py-1 rounded-full bg-white border border-black/[0.06] text-[10.5px] text-zinc-600 hover:text-[#141416] hover:border-black/20 transition tactile-press disabled:opacity-45"
                            >
                              热榜第一直接对撞
                            </button>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* 可折叠追踪雷达管理 */}
                    {showRadarsDrawer && (
                      <div className="crystal-card rounded-ios-lg p-4 space-y-3 app-sheet">
                        <div className="flex items-center justify-between">
                          <span className="text-[12.5px] font-semibold text-[#141416]">
                            追踪信源 · {state.radars.filter((r) => r.enabled).length}/{state.radars.length}
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              setShowRadarsDrawer(false);
                              setTab("blueprint");
                            }}
                            className="text-[11px] text-zinc-500 hover:text-[#141416]"
                          >
                            定制 ›
                          </button>
                        </div>

                        <div className="divide-y divide-black/[0.05]">
                          {state.radars.map((r) => (
                            <div key={r.id} className="py-2 flex items-center justify-between gap-2">
                              <span className="text-[12px] text-zinc-700 truncate">{r.title}</span>
                              <button
                                type="button"
                                onClick={() => void handleToggleRadar(r.id, !r.enabled)}
                                className={`w-9 h-5 rounded-full p-0.5 transition-colors shrink-0 ${
                                  r.enabled ? "bg-[#141416]" : "bg-zinc-200"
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

                        <div className="pt-2 border-t border-black/[0.05] flex gap-1.5">
                          <input
                            value={customUrlTitle}
                            onChange={(e) => setCustomUrlTitle(e.target.value)}
                            placeholder="名称"
                            className="w-16 rounded-full bg-zinc-100 px-2.5 py-1.5 text-[11px] text-[#141416] placeholder:text-zinc-400 focus:outline-none"
                          />
                          <input
                            value={customUrl}
                            onChange={(e) => setCustomUrl(e.target.value)}
                            placeholder="https://..."
                            className="flex-1 min-w-0 rounded-full bg-zinc-100 px-3 py-1.5 text-[11px] text-[#141416] placeholder:text-zinc-400 focus:outline-none"
                          />
                          <button
                            type="button"
                            onClick={() => void handleAddUrlRadar()}
                            className="px-3 py-1.5 rounded-full apple-white-cta text-[11px] font-medium shrink-0 tactile-press"
                          >
                            追踪
                          </button>
                        </div>
                      </div>
                    )}

                    {/* 2. 极简黑白半圆仪表卡（精准对标参考图左下 21°c 留白美学 + 苹果弹簧切页） */}
                    <section className="crystal-card rounded-ios-xl px-5 pt-4 pb-4 space-y-3">
                      <div className="relative p-1 rounded-full bg-[#F2F2F4] grid grid-cols-2">
                        <button
                          type="button"
                          onClick={() => setDialMode("purity")}
                          className={`relative z-10 py-1.5 rounded-full text-[11.5px] font-medium transition-colors ${
                            !showSplitOnDial ? "text-white" : "text-zinc-500 hover:text-[#141416]"
                          }`}
                        >
                          {!showSplitOnDial && (
                            <motion.span
                              layoutId="appleDialPill"
                              transition={{ type: "spring", stiffness: 460, damping: 34 }}
                              className="absolute inset-0 rounded-full bg-[#141416] shadow-sm -z-10"
                            />
                          )}
                          热榜去水
                        </button>
                        <button
                          type="button"
                          disabled={!latestCollision}
                          onClick={() => setDialMode("split")}
                          className={`relative z-10 py-1.5 rounded-full text-[11.5px] font-medium transition-colors disabled:opacity-40 ${
                            showSplitOnDial ? "text-white" : "text-zinc-500 hover:text-[#141416]"
                          }`}
                        >
                          {showSplitOnDial && (
                            <motion.span
                              layoutId="appleDialPill"
                              transition={{ type: "spring", stiffness: 460, damping: 34 }}
                              className="absolute inset-0 rounded-full bg-[#141416] shadow-sm -z-10"
                            />
                          )}
                          观点分歧
                        </button>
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
                            ? "亲历者反面提醒"
                            : "已滤掉吃瓜水文"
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
                          className="w-full pt-2.5 border-t border-black/[0.05] flex items-center justify-between gap-2 text-left tactile-press"
                        >
                          <div className="min-w-0">
                            <div className="text-[11.5px] font-medium text-[#141416] truncate">
                              {latestCollision.topic}
                            </div>
                            <div className="text-[10.5px] text-zinc-400 mt-0.5 font-mono">
                              支持 {latestCollision.consensus_pct}% · 反对 {latestCollision.contrarian_pct}%
                            </div>
                          </div>
                          <ChevronRight className="w-4 h-4 text-zinc-400 shrink-0" />
                        </button>
                      ) : (
                        <div className="pt-2.5 border-t border-black/[0.05] flex items-center justify-between px-2">
                          <div>
                            <div className="text-[10px] text-zinc-400">已拦吃瓜</div>
                            <div className="font-mono text-[16px] font-semibold text-[#141416]">
                              {hotNoiseCount}
                              <span className="text-[11px] font-normal text-zinc-400 ml-0.5">/{totalHotFetched}</span>
                            </div>
                          </div>
                          <div className="text-right">
                            <div className="text-[10px] text-zinc-400">精选干货</div>
                            <div className="font-mono text-[16px] font-semibold text-[#141416]">
                              {hotSignalCount}
                              <span className="text-[11px] font-normal text-zinc-400 ml-0.5">条</span>
                            </div>
                          </div>
                        </div>
                      )}
                    </section>

                    {/* 3. 极简探索区：热榜 · 好问 · 星图（克制标题，零彩色噪音） */}
                    {state.zhihu_hot && state.zhihu_hot.connected && (
                      <section className="space-y-3">
                        <div className="flex items-center justify-between gap-2 px-0.5">
                          <div className="flex items-baseline gap-4">
                            {(
                              [
                                { id: "hot" as const, label: "热榜" },
                                { id: "discover" as const, label: "好问" },
                                { id: "starmap" as const, label: "星图" },
                              ] as const
                            ).map((t) => (
                              <button
                                key={t.id}
                                type="button"
                                onClick={() => {
                                  setHomeViewMode(t.id);
                                  if (t.id === "discover" && discoverItems.length === 0 && !loadingDiscover) {
                                    void loadDiscoverQuestions(false);
                                  }
                                }}
                                className={`relative pb-1 transition ${
                                  homeViewMode === t.id
                                    ? "text-[15px] font-semibold text-[#141416]"
                                    : "text-[13px] font-normal text-zinc-400 hover:text-zinc-600"
                                }`}
                              >
                                {t.label}
                                {homeViewMode === t.id && (
                                  <motion.span
                                    layoutId="homeFeedLine"
                                    transition={{ type: "spring", stiffness: 460, damping: 34 }}
                                    className="absolute left-0 right-0 -bottom-0.5 h-[2px] rounded-full bg-[#141416]"
                                  />
                                )}
                              </button>
                            ))}
                          </div>

                          <div className="flex items-center gap-2.5 text-[11px] text-zinc-400">
                            {homeViewMode === "hot" && (
                              <button
                                type="button"
                                disabled={aiRankingHot}
                                onClick={() => void handleAiRankHotList()}
                                className="hover:text-[#141416] font-medium transition disabled:opacity-45"
                              >
                                {aiRankingHot ? "筛选中..." : "AI 筛榜"}
                              </button>
                            )}
                            <button
                              type="button"
                              disabled={refreshingHot || loadingDiscover}
                              onClick={() => {
                                if (homeViewMode === "discover") void loadDiscoverQuestions(true);
                                else void handleRefreshHotList();
                              }}
                              className="hover:text-[#141416] transition"
                              aria-label="刷新"
                            >
                              <RefreshCw
                                className={`w-3.5 h-3.5 ${
                                  refreshingHot || loadingDiscover ? "animate-spin text-[#141416]" : ""
                                }`}
                              />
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
                          <div className="crystal-card rounded-ios-lg px-4 py-2 divide-y divide-black/[0.05]">
                            {loadingDiscover && discoverItems.length === 0 ? (
                              <div className="py-8 text-center text-[12px] text-zinc-400">
                                正在拉取知乎蓝海好问题...
                              </div>
                            ) : (
                              discoverItems.slice(0, 4).map((q, idx) => (
                                <div
                                  key={q.id}
                                  className="py-3 flex items-center justify-between gap-3"
                                >
                                  <div className="min-w-0 flex-1 space-y-1">
                                    <a
                                      href={q.url}
                                      target="_blank"
                                      rel="noreferrer"
                                      className="block text-[13px] font-medium leading-[1.42] text-[#141416] hover:underline line-clamp-2"
                                    >
                                      <span className="font-mono text-[11px] text-zinc-400 mr-1.5">
                                        0{idx + 1}
                                      </span>
                                      {q.title}
                                    </a>
                                    <div className="text-[10.5px] text-zinc-400 truncate">
                                      {q.answer_count > 0 ? `${q.answer_count} 回答 · ` : ""}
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
                                    className="px-3 py-1.5 rounded-full bg-[#141416] hover:bg-black text-white text-[11px] font-medium shrink-0 tactile-press disabled:opacity-45"
                                  >
                                    拆解
                                  </button>
                                </div>
                              ))
                            )}
                          </div>
                        ) : (
                          <>
                            <div className="crystal-card rounded-ios-lg px-4 py-2 divide-y divide-black/[0.05]">
                              {state.zhihu_hot.signal_items.slice(0, 4).map((item, idx) => {
                                const isBusy = collidingTopic === item.title;
                                return (
                                  <div
                                    key={item.id}
                                    className="py-3 flex items-center justify-between gap-3"
                                  >
                                    <div className="min-w-0 flex-1 space-y-1">
                                      <a
                                        href={item.url}
                                        target="_blank"
                                        rel="noreferrer"
                                        className="block text-[13px] font-medium leading-[1.42] text-[#141416] hover:underline line-clamp-2"
                                      >
                                        <span className="font-mono text-[11px] text-zinc-400 mr-1.5">
                                          0{idx + 1}
                                        </span>
                                        {item.title}
                                      </a>
                                      <div className="text-[10.5px] text-zinc-400 truncate">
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
                                      className={`px-3 py-1.5 rounded-full text-[11px] font-medium shrink-0 tactile-press transition ${
                                        isBusy
                                          ? "bg-zinc-200 text-[#141416]"
                                          : "bg-[#141416] hover:bg-black text-white"
                                      } disabled:opacity-50`}
                                    >
                                      {isBusy ? "进行中" : "对撞"}
                                    </button>
                                  </div>
                                );
                              })}
                            </div>

                            {state.zhihu_hot.noise_items.length > 0 && (
                              <div>
                                <button
                                  type="button"
                                  onClick={() => setShowNoiseHot((v) => !v)}
                                  className="w-full py-1.5 px-1 text-[11px] text-zinc-400 hover:text-zinc-600 flex items-center justify-between transition"
                                >
                                  <span>已隐藏 {state.zhihu_hot.noise_items.length} 条吃瓜与弱相关热榜</span>
                                  <ChevronDown
                                    className={`w-3.5 h-3.5 transition-transform ${
                                      showNoiseHot ? "rotate-180" : ""
                                    }`}
                                  />
                                </button>
                                {showNoiseHot && (
                                  <div className="mt-1.5 rounded-ios-md bg-white border border-black/[0.05] p-3 space-y-1.5 app-sheet">
                                    {state.zhihu_hot.noise_items.slice(0, 6).map((n) => (
                                      <div
                                        key={n.id}
                                        className="flex items-center justify-between gap-2 text-[11px] text-zinc-400"
                                      >
                                        <span className="truncate line-through">{n.title}</span>
                                        <span className="shrink-0 text-[10px] text-zinc-400">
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

                    {/* 4. 黑白撞色「对撞」画廊（严格对标参考图左上 Project 一黑一白卡片！） */}
                    {state.collisions.length > 0 && (
                      <section className="space-y-3">
                        <div className="flex items-center justify-between px-0.5">
                          <h2 className="text-[15px] font-semibold text-[#141416]">对撞</h2>
                          <button
                            type="button"
                            onClick={() => setTab("passport")}
                            className="text-[11.5px] text-zinc-400 hover:text-[#141416]"
                          >
                            全部 ({state.collisions.length})
                          </button>
                        </div>

                        <div className="flex gap-3 overflow-x-auto no-scrollbar -mx-5 px-5 scroll-pl-5 pb-1 snap-x snap-mandatory">
                          {state.collisions.slice(0, 6).map((col, idx) => {
                            const isDark = idx === 0;
                            return (
                              <article
                                key={col.id}
                                onClick={() => handleOpenSavedCollision(col)}
                                className={`snap-start shrink-0 rounded-ios-lg p-4 flex flex-col justify-between cursor-pointer select-none tactile-press relative overflow-hidden ${
                                  isDark
                                    ? "w-[208px] h-[192px] bg-[#141416] text-white obsidian-sheen shadow-[0_18px_36px_-16px_rgba(0,0,0,0.45)]"
                                    : "w-[196px] h-[192px] crystal-card-bright text-[#141416]"
                                }`}
                              >
                                <div className="flex items-center justify-between gap-2">
                                  <span
                                    className={`text-[10px] font-medium truncate ${
                                      isDark ? "text-white/55" : "text-zinc-400"
                                    }`}
                                  >
                                    {col.blindspot_tag}
                                  </span>
                                  <span
                                    className={`font-mono text-[10px] shrink-0 ${
                                      isDark ? "text-white/70" : "text-zinc-500"
                                    }`}
                                  >
                                    {col.consensus_pct}/{col.contrarian_pct}
                                  </span>
                                </div>

                                <div className="space-y-1.5 my-auto pt-1">
                                  <h3
                                    className={`text-[13.5px] font-semibold leading-[1.38] line-clamp-2 ${
                                      isDark ? "text-white" : "text-[#141416]"
                                    }`}
                                  >
                                    {col.topic}
                                  </h3>
                                  <p
                                    className={`text-[11px] leading-[1.55] line-clamp-2 ${
                                      isDark ? "text-white/60" : "text-zinc-500"
                                    }`}
                                  >
                                    {col.insight_quote}
                                  </p>
                                </div>

                                <div className="flex items-center justify-between pt-2">
                                  <div
                                    className={`h-1 flex-1 mr-3 rounded-full overflow-hidden ${
                                      isDark ? "bg-white/15" : "bg-zinc-200"
                                    }`}
                                  >
                                    <div
                                      className={`h-full rounded-full ${
                                        isDark ? "bg-white" : "bg-[#141416]"
                                      }`}
                                      style={{ width: `${col.contrarian_pct}%` }}
                                    />
                                  </div>
                                  <span
                                    className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 ${
                                      isDark
                                        ? "bg-white text-[#141416]"
                                        : "bg-[#141416] text-white"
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

                    {/* 5. 极简无框「待办」清单 + 一行直达资料与博主宝典（精准对标参考图左下 Tasks！） */}
                    <section className="space-y-2.5">
                      <div className="flex items-center justify-between px-0.5">
                        <h2 className="text-[15px] font-semibold text-[#141416]">待办</h2>
                        <div className="flex items-center gap-3 text-[11.5px] text-zinc-400">
                          <button
                            type="button"
                            onClick={() => setShowPlaybookDrawer(true)}
                            className="hover:text-[#141416]"
                          >
                            宝典与博主
                          </button>
                          <button
                            type="button"
                            onClick={() => setAddingQuickAction((v) => !v)}
                            className="hover:text-[#141416]"
                          >
                            {addingQuickAction ? "收起" : "+ 记一条"}
                          </button>
                        </div>
                      </div>

                      {addingQuickAction && (
                        <div className="crystal-card rounded-full pl-3.5 pr-1.5 py-1 flex items-center gap-2 app-sheet">
                          <input
                            value={quickActionText}
                            onChange={(e) => setQuickActionText(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === "Enter") void handleAddQuickAction();
                            }}
                            placeholder="写下今天要验证的一件小事..."
                            className="flex-1 min-w-0 bg-transparent text-[12px] text-[#141416] placeholder:text-zinc-400 focus:outline-none"
                          />
                          <button
                            type="button"
                            onClick={() => void handleAddQuickAction()}
                            className="px-3 py-1 rounded-full apple-white-cta text-[11px] font-medium shrink-0"
                          >
                            加入
                          </button>
                        </div>
                      )}

                      {visibleBriefings.length > 0 && (
                        <div className="crystal-card rounded-ios-lg px-4 py-1.5 divide-y divide-black/[0.05]">
                          {visibleBriefings.slice(0, 4).map((b) => (
                            <div key={b.id} className="py-3 flex items-center gap-3">
                              <button
                                type="button"
                                onClick={() =>
                                  void handleBriefingUpdate(b.id, { action_done: !b.action_done })
                                }
                                className={`w-[18px] h-[18px] rounded-[5px] border flex items-center justify-center shrink-0 transition tactile-press ${
                                  b.action_done
                                    ? "bg-[#141416] border-[#141416] text-white"
                                    : "border-zinc-300 bg-white hover:border-[#141416]"
                                }`}
                                aria-label="完成行动"
                              >
                                {b.action_done && <Check className="w-3 h-3 stroke-[2.8]" />}
                              </button>

                              <button
                                type="button"
                                onClick={() => setActiveBriefingId(b.id)}
                                className="flex-1 min-w-0 text-left"
                              >
                                <div
                                  className={`text-[12.5px] leading-[1.45] font-medium line-clamp-1 ${
                                    b.action_done ? "line-through text-zinc-400" : "text-[#141416]"
                                  }`}
                                >
                                  {sanitizeBrandCopy(b.action_item)}
                                </div>
                              </button>

                              <span
                                className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                                  b.action_done ? "bg-zinc-200" : "bg-[#141416]"
                                }`}
                              />
                            </div>
                          ))}
                        </div>
                      )}
                    </section>

                    {/* 6. 静谧极简每日一句（无彩色边框装饰） */}
                    {activeQuote && (
                      <section className="crystal-card rounded-ios-lg p-4 space-y-2">
                        <p className="text-[12.5px] leading-[1.7] text-[#141416]">
                          “{activeQuote.quote}”
                        </p>
                        <div className="flex items-center justify-between gap-2 text-[10.5px] text-zinc-400">
                          <span className="truncate">—— {activeQuote.author}</span>
                          <button
                            type="button"
                            disabled={rotatingQuote}
                            onClick={() => void handleRotateQuote()}
                            className="hover:text-[#141416] shrink-0 transition disabled:opacity-45"
                          >
                            {rotatingQuote ? "生成中..." : "换一句"}
                          </button>
                        </div>
                      </section>
                    )}
                  </div>
                </div>

                {/* ================= TAB 2: 深度探索定制（常驻挂载，切页不中断生成） ================= */}
                <div className={tab === "blueprint" ? "block" : "hidden"}>
                  <BlueprintWizard
                    initialRawInput={state.user.raw_input}
                    savedBlueprints={state.saved_blueprints || []}
                    autoTriggerPrompt={quickExplorePrompt}
                    onAutoTriggerConsumed={() => setQuickExplorePrompt("")}
                    onboardingDone={state.user.onboarding_done}
                    aiModelLabel={state.ai_config.effective_provider || state.ai_config.model_name}
                    isRealLlm={Boolean(state.ai_config.is_real_llm)}
                    onOpenAiSettings={() => openAiDrawer("model")}
                    onAnalyzingChange={setBlueprintAnalyzing}
                    onAnalyzed={loadState}
                    onJumpToPlans={() => setTab("campaigns")}
                    onConfirmed={async () => {
                      await loadState();
                      setTab("campaigns");
                    }}
                    onToast={showToast}
                  />
                </div>

                {/* ================= TAB 3: 行动计划与 10 秒复盘（常驻挂载，保留草稿） ================= */}
                <div className={tab === "campaigns" ? "block" : "hidden"}>
                  <CampaignsPanel
                    nickname={state.user.nickname}
                    profession={state.user.profession || "知识探索者"}
                    campaigns={state.campaigns}
                    onAskAiPlan={(prompt) => openAiDrawer("chat", prompt)}
                    onRefresh={() => loadState()}
                    onUpgradeNeeded={() => setTab("passport")}
                    onToast={showToast}
                  />
                </div>

                {/* ================= TAB 4: 知界 · 个人认知护照 ================= */}
                <div className={tab === "passport" ? "block" : "hidden"}>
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
                </div>
              </div>
            )}
          </main>

          {/* 实时多智能体检索 × 三方专家圆桌 SSE 直播剧场抽屉（支持后台运行收起） */}
          <RoundtableTheaterDrawer
            open={theaterOpen}
            streamingTopic={theaterTopic}
            liveSteps={theaterSteps}
            liveSources={theaterSources}
            liveTurns={theaterTurns}
            streaming={theaterStreaming}
            collision={activeCollision}
            onClose={() => {
              setTheaterOpen(false);
              if (theaterStreaming) {
                showToast("圆桌对撞已转入后台，完成后自动保存并可从顶部返回");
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
              <Drawer.Overlay className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm" />
              <Drawer.Content className="fixed bottom-4 inset-x-0 mx-auto z-50 w-[calc(100%-24px)] max-w-[386px] max-h-[82dvh] rounded-ios-xl bg-white border border-black/[0.06] shadow-[0_24px_64px_rgba(0,0,0,0.22)] outline-none flex flex-col overflow-hidden text-[#141416]">
                <div className="pt-3 pb-2 shrink-0 flex justify-center">
                  <div className="w-9 h-1 rounded-full bg-zinc-300" />
                </div>

                {activeBriefing && (
                  <div className="overflow-y-auto px-5 pb-6 pt-1 space-y-4 no-scrollbar">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-zinc-500">
                        <span className="px-1.5 py-0.5 rounded-md text-[9.5px] font-medium bg-[#F4F4F5] text-[#141416]">
                          {isGlobalBriefing(activeBriefing) ? "国外" : "国内"}
                        </span>
                        {cleanCategoryLabel(activeBriefing.category_label, activeBriefing.urgency)}
                      </span>
                      <button
                        type="button"
                        onClick={() => setActiveBriefingId(null)}
                        className="w-7 h-7 rounded-full bg-[#F4F4F5] flex items-center justify-center text-zinc-500 hover:text-[#141416]"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="space-y-1">
                      <Drawer.Title className="text-[16px] font-semibold leading-[1.38] text-[#141416]">
                        {activeBriefing.title}
                      </Drawer.Title>
                      <Drawer.Description className="text-[11px] text-zinc-400">
                        {cleanSourceLabel(activeBriefing.source_name)}
                      </Drawer.Description>
                    </div>

                    <p className="text-[12.5px] leading-[1.75] text-zinc-600">
                      {sanitizeBrandCopy(activeBriefing.fact_summary)}
                    </p>

                    <div className="rounded-ios-lg bg-[#F6F6F7] border border-black/[0.05] p-3.5 space-y-1">
                      <div className="text-[10.5px] font-semibold text-[#141416]">知界研判</div>
                      <p className="text-[12px] leading-[1.68] text-zinc-600">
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
                      className="w-full py-2.5 rounded-full apple-white-cta text-[12px] font-medium inline-flex items-center justify-center gap-1.5 tactile-press"
                    >
                      <span>发起三方认知对撞</span>
                    </button>

                    <div className="pt-2 border-t border-black/[0.05] flex flex-wrap items-center justify-between gap-2">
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
                              : "bg-[#F4F4F5] text-zinc-700"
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
                              ? "bg-[#141416] text-white"
                              : "bg-[#F4F4F5] text-zinc-500"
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
                          className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full apple-white-cta text-[11.5px] font-medium shrink-0"
                        >
                          原信源 <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </div>
                  </div>
                )}
              </Drawer.Content>
            </Drawer.Portal>
          </Drawer.Root>

          {/* 专属领域「宝典与博主」极简黑白悬浮抽屉 */}
          {state && (
            <Drawer.Root open={showPlaybookDrawer} onOpenChange={setShowPlaybookDrawer}>
              <Drawer.Portal>
                <Drawer.Overlay className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm" />
                <Drawer.Content className="fixed bottom-4 inset-x-0 mx-auto z-50 w-[calc(100%-24px)] max-w-[386px] max-h-[84dvh] rounded-ios-xl bg-white border border-black/[0.06] shadow-[0_24px_64px_rgba(0,0,0,0.22)] outline-none flex flex-col overflow-hidden text-[#141416]">
                  <div className="pt-3 pb-2 shrink-0 flex justify-center">
                    <div className="w-9 h-1 rounded-full bg-zinc-300" />
                  </div>

                  <div className="px-5 pb-3 flex items-center justify-between gap-2 shrink-0 border-b border-black/[0.06]">
                    <div className="min-w-0">
                      <Drawer.Title className="text-[15px] font-semibold text-[#141416] truncate">
                        {state.user.sub_focus || state.user.profession || "专属"} · 宝典与博主
                      </Drawer.Title>
                      <Drawer.Description className="text-[10.5px] text-zinc-400">
                        {state.dossier_meta?.is_live_ai ? (
                          <span className="inline-flex items-center gap-1 text-zinc-600 font-mono text-[9.5px] font-medium">
                            <span className="w-1.5 h-1.5 rounded-full bg-[#141416]" />
                            AI 实时生成 · {state.dossier_meta.ai_provider}
                          </span>
                        ) : (
                          <span>国内外平台博主 · 避坑建议 · 高口碑工具</span>
                        )}
                      </Drawer.Description>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowPlaybookDrawer(false)}
                      className="w-7 h-7 rounded-full bg-[#F4F4F5] flex items-center justify-center text-zinc-500 hover:text-[#141416] shrink-0"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="overflow-y-auto px-5 py-4 space-y-5 no-scrollbar">
                    {state.recommended_creators && state.recommended_creators.length > 0 && (
                      <section className="space-y-2">
                        <h3 className="text-[12.5px] font-semibold text-[#141416] inline-flex items-center gap-1.5">
                          <Globe className="w-3.5 h-3.5 text-[#141416]" />
                          国内外平台与博主
                        </h3>
                        <div className="space-y-2">
                          {state.recommended_creators.map((c, idx) => (
                            <a
                              key={c.name + idx}
                              href={c.url}
                              target="_blank"
                              rel="noreferrer"
                              className="block rounded-ios-md bg-[#F6F6F7] border border-black/[0.05] p-3 space-y-1 hover:bg-zinc-200/60 transition"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <div className="flex items-center gap-1.5 min-w-0">
                                  <span
                                    className={`px-1.5 py-0.5 rounded text-[8.5px] font-medium shrink-0 ${
                                      c.region === "global"
                                        ? "bg-[#141416] text-white"
                                        : "bg-white text-zinc-700 border border-black/[0.06]"
                                    }`}
                                  >
                                    {c.region === "global" ? "国外" : "国内"}
                                  </span>
                                  <span className="px-1.5 py-0.5 rounded bg-white border border-black/[0.06] text-[9px] font-medium text-zinc-700 shrink-0">
                                    {c.platform}
                                  </span>
                                  <span className="text-[11.5px] font-semibold text-[#141416] truncate">
                                    {c.name}
                                  </span>
                                </div>
                                <ExternalLink className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                              </div>
                              <div className="text-[10.5px] font-medium text-[#141416]">
                                {c.specialty}
                              </div>
                              <div className="text-[10px] text-zinc-500 leading-relaxed">
                                {c.why_trust}
                              </div>
                            </a>
                          ))}
                        </div>
                      </section>
                    )}

                    {state.practical_advice?.length > 0 && (
                      <section className="space-y-2">
                        <h3 className="text-[12.5px] font-semibold text-[#141416] inline-flex items-center gap-1.5">
                          <Lightbulb className="w-3.5 h-3.5 text-[#141416]" />
                          实战与避坑建议
                        </h3>
                        <div className="space-y-2">
                          {state.practical_advice.map((adv, idx) => (
                            <div
                              key={adv.title + idx}
                              className="rounded-ios-md bg-[#F6F6F7] border border-black/[0.05] p-3 space-y-1"
                            >
                              <div className="flex items-center gap-1.5">
                                <span className="px-1.5 py-0.5 rounded-md bg-white border border-black/[0.06] text-[#141416] text-[9.5px] font-medium shrink-0">
                                  {adv.tag}
                                </span>
                                <span className="text-[12px] font-semibold text-[#141416]">
                                  {adv.title}
                                </span>
                              </div>
                              <p className="text-[11px] leading-[1.6] text-zinc-600">{adv.detail}</p>
                            </div>
                          ))}
                        </div>
                      </section>
                    )}

                    {state.past_papers?.length > 0 && (
                      <section className="space-y-2">
                        <h3 className="text-[12.5px] font-semibold text-[#141416] inline-flex items-center gap-1.5">
                          <BookOpen className="w-3.5 h-3.5 text-[#141416]" />
                          官方样卷与资料
                        </h3>
                        <div className="space-y-2">
                          {state.past_papers.map((paper) => (
                            <a
                              key={paper.url + paper.title}
                              href={paper.url}
                              target="_blank"
                              rel="noreferrer"
                              className="flex items-start justify-between gap-2.5 rounded-ios-md bg-[#F6F6F7] border border-black/[0.05] px-3 py-2.5 hover:bg-zinc-200/60 transition"
                            >
                              <div className="min-w-0 space-y-0.5">
                                <div className="flex items-center gap-1.5">
                                  <span
                                    className={`px-1.5 py-0.5 rounded text-[8.5px] font-medium ${
                                      paper.region === "global"
                                        ? "bg-[#141416] text-white"
                                        : "bg-white text-zinc-700 border border-black/[0.06]"
                                    }`}
                                  >
                                    {paper.region === "global" ? "国际" : "国内"}
                                  </span>
                                  <span className="text-[11.5px] font-semibold text-[#141416] truncate">
                                    {paper.title}
                                  </span>
                                </div>
                                <p className="text-[10.5px] text-zinc-500 leading-relaxed">{paper.desc}</p>
                              </div>
                              <ExternalLink className="w-3.5 h-3.5 text-zinc-400 shrink-0 mt-0.5" />
                            </a>
                          ))}
                        </div>
                      </section>
                    )}

                    {state.popular_apps?.length > 0 && (
                      <section className="space-y-2">
                        <h3 className="text-[12.5px] font-semibold text-[#141416] inline-flex items-center gap-1.5">
                          <Smartphone className="w-3.5 h-3.5 text-[#141416]" />
                          高口碑软件排行
                        </h3>
                        <div className="space-y-2">
                          {state.popular_apps.map((app, idx) => (
                            <a
                              key={app.name + idx}
                              href={app.url}
                              target="_blank"
                              rel="noreferrer"
                              className="block rounded-ios-md bg-[#F6F6F7] border border-black/[0.05] p-3 space-y-1.5 hover:bg-zinc-200/60 transition"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <div className="flex items-center gap-1.5 min-w-0">
                                  <span className="w-4 h-4 rounded-full bg-[#141416] text-white font-mono text-[9.5px] font-semibold flex items-center justify-center shrink-0">
                                    {idx + 1}
                                  </span>
                                  <span className="text-[12px] font-semibold text-[#141416] truncate">
                                    {app.name}
                                  </span>
                                </div>
                                <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-white border border-black/[0.06] text-[#141416] text-[9.5px] font-medium shrink-0">
                                  <Award className="w-2.5 h-2.5" />
                                  {app.users_scale}
                                </span>
                              </div>
                              <div className="text-[10.5px] text-zinc-500">{app.best_for}</div>
                              <div className="text-[10.5px] leading-[1.55] text-zinc-700">
                                <span className="font-semibold text-[#141416]">用法：</span>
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
                setTab("campaigns");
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
