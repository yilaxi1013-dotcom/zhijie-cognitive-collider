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
  Moon,
  Plus,
  Quote,
  Radar,
  RefreshCw,
  Scale,
  Search,
  ShieldAlert,
  Smartphone,
  Sparkles,
  Sun,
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
import { CognitiveColliderGlobe } from "./CognitiveColliderGlobe";
import { CognitivePassportPanel, type TokenLogView } from "./CognitivePassportPanel";
import { CognitiveStarMap } from "./CognitiveStarMap";
import { SilkWavePattern } from "./Instruments";
import { LuxeDock, type LuxeTabId } from "./LuxeDock";
import { SpotlightCard, StackedColorDeck } from "./MotionPrimitives";
import { OnboardingTour, TUTORIAL_STORAGE_KEY } from "./OnboardingTour";
import { RoundtableTheaterDrawer } from "./RoundtableTheaterDrawer";
import { useAppTheme } from "./ThemeContext";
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
  daily_digest?: {
    date_key: string;
    date_label: string;
    fetched_at: string;
    live_count: number;
    sources_active: string[];
    items: Array<{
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
    }>;
  };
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
        ? "bg-[#FB7185]/20 text-[#FDA4AF] border border-[#FB7185]/35"
        : "bg-[#FB7185]/20 text-[#FDA4AF] border border-[#FB7185]/35",
      text: "text-[#FDA4AF]",
      dot: "bg-[#FB7185]",
    };
  }
  return {
    orb: "bg-[#3B82F6]/15 text-[#93C5FD] border border-[#60A5FA]/25",
    text: "text-white/60",
    dot: "bg-[#60A5FA]",
  };
}

function getResourceBadgeStyle(_badge: string): string {
  return "bg-[#3B82F6]/20 text-[#93C5FD] border border-[#60A5FA]/25";
}

function isGlobalBriefing(b: BriefingView): boolean {
  return /【国际】|国际|BBC|Hacker News|Runner's World|World Athletics|IELTS|Cambridge|ETS|arXiv|OpenAI|GitHub|MIT|Strava|delfdalf\.fr|france-education/i.test(
    `${b.title} ${b.source_name} ${b.category_label}`
  );
}

export function WatchOwlApp() {
  const { isDark, toggleTheme } = useAppTheme();
  const [state, setState] = useState<AppStateDTO | null>(null);
  const [loadingSlow, setLoadingSlow] = useState(false);
  const [tab, setTab] = useState<LuxeTabId>("briefing");
  const [tourMode, setTourMode] = useState<"hidden" | "welcome" | "tour">("hidden");
  const [preferredGlobeChannel, setPreferredGlobeChannel] = useState<
    "all" | "opc" | "zhihu" | "growth" | undefined
  >(undefined);
  const [topicQuery, setTopicQuery] = useState("");
  const [regionFilter, setRegionFilter] = useState<"all" | "domestic" | "global">("all");
  const [dialMode, setDialMode] = useState<"globe" | "filter">("globe");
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
  const [refreshingDrawerCreators, setRefreshingDrawerCreators] = useState(false);
  const [replacingDrawerCreatorIdx, setReplacingDrawerCreatorIdx] = useState<number | null>(null);
  const [seenDrawerCreators, setSeenDrawerCreators] = useState<string[]>([]);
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
  const feedSectionRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (mainRef.current) mainRef.current.scrollTop = 0;
  }, [tab]);

  // 初次进入软件时自动弹出「刘看山迎宾 + 4 步交互新手教学」
  useEffect(() => {
    if (!state) return;
    try {
      const done = window.localStorage.getItem(TUTORIAL_STORAGE_KEY);
      if (done !== "1") {
        setTourMode((cur) => (cur === "hidden" ? "welcome" : cur));
      }
    } catch {
      // ignore storage failure
    }
  }, [state]);

  const showToast = useCallback((msg: string) => {
    toast(msg);
  }, []);

  const handleEnterApp = useCallback(
    (startTour: boolean, channelId: "opc" | "zhihu" | "growth" | "all") => {
      setPreferredGlobeChannel(channelId);
      try {
        window.localStorage.setItem("zhijie_globe_channel_v1", channelId);
      } catch {
        // ignore
      }
      if (startTour) {
        setTourMode("tour");
      } else {
        try {
          window.localStorage.setItem(TUTORIAL_STORAGE_KEY, "1");
        } catch {
          // ignore
        }
        setTourMode("hidden");
        setTab("briefing");
        setDialMode("globe");
        showToast("已为你加载专属频道，随时可在「我的」页重温新手引导");
      }
    },
    [showToast]
  );

  const handleFinishTour = useCallback(() => {
    try {
      window.localStorage.setItem(TUTORIAL_STORAGE_KEY, "1");
    } catch {
      // ignore
    }
    setTourMode("hidden");
    setTab("briefing");
    setDialMode("globe");
    showToast("新手引导已完成，点击顶部日/夜按钮或地球城市即刻体验");
  }, [showToast]);

  const handleRefreshDrawerCreators = useCallback(
    async (replaceIdx?: number) => {
      if (!state || refreshingDrawerCreators || replacingDrawerCreatorIdx !== null) return;
      const isSingle = typeof replaceIdx === "number";
      const currentList = state.recommended_creators || [];
      const exclude = Array.from(
        new Set([...seenDrawerCreators, ...currentList.map((c) => c.name)])
      );
      if (isSingle) setReplacingDrawerCreatorIdx(replaceIdx);
      else setRefreshingDrawerCreators(true);
      try {
        const res = await fetch("/api/blueprint/refresh-creators", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            topic: state.user.raw_input || state.user.sub_focus || state.user.profession,
            domain_track: state.user.domain_track,
            scope: "dual",
            exclude_names: exclude,
            replace_index: isSingle ? replaceIdx : undefined,
            preferred_region: isSingle ? currentList[replaceIdx]?.region : undefined,
            current_creators: currentList,
          }),
        });
        const data = await res.json();
        if (!res.ok || !data.ok || !Array.isArray(data.creators)) {
          showToast(data.error || "重新查找博主失败，请稍后重试");
          return;
        }
        const nextCreators = data.creators as CreatorPlatformRec[];
        setState((prev) => (prev ? { ...prev, recommended_creators: nextCreators } : prev));
        setSeenDrawerCreators((prev) =>
          Array.from(
            new Set([...prev, ...currentList.map((c) => c.name), ...nextCreators.map((c) => c.name)])
          )
        );
        showToast(
          isSingle && data.replaced_creator?.name
            ? `已更换为新博主：${data.replaced_creator.name}`
            : `已重新查找 ${nextCreators.length} 位新博主`
        );
      } catch {
        showToast("网络波动，重新查找博主失败");
      } finally {
        setRefreshingDrawerCreators(false);
        setReplacingDrawerCreatorIdx(null);
      }
    },
    [state, refreshingDrawerCreators, replacingDrawerCreatorIdx, seenDrawerCreators, showToast]
  );

  const openAiDrawer = useCallback((mode: "chat" | "model" = "chat", prompt = "") => {
    setAiDrawerMode(mode);
    setAiInitialPrompt(prompt);
    setAiDrawerOpen(true);
  }, []);

  const loadState = useCallback(async () => {
    const slowTimer = window.setTimeout(() => setLoadingSlow(true), 4200);
    try {
      for (let attempt = 0; attempt < 5; attempt++) {
        const ctrl = new AbortController();
        const reqTimeout = window.setTimeout(() => ctrl.abort(), 4500);
        try {
          const res = await fetch("/api/state", { cache: "no-store", signal: ctrl.signal });
          window.clearTimeout(reqTimeout);
          if (!res.ok) {
            await new Promise((r) => setTimeout(r, 450 * (attempt + 1)));
            continue;
          }
          const data = await res.json();
          if (data.ok) {
            const dto = data as AppStateDTO;
            setState(dto);
            setLoadingSlow(false);
            if (dto.daily_quote) {
              setActiveQuote(dto.daily_quote);
              setQuoteOffset(0);
            }
            // 首屏秒开后错峰静默补齐今日实时新闻与知乎热榜（绝不堵塞首屏与并发限流）
            if (!dto.daily_digest || dto.daily_digest.items.length === 0) {
              window.setTimeout(() => {
                fetch("/api/daily-digest", { cache: "no-store" })
                  .then((r) => (r.ok ? r.json() : null))
                  .then((d) => {
                    if (d?.ok && d.digest?.items?.length > 0) {
                      setState((prev) => (prev ? { ...prev, daily_digest: d.digest } : prev));
                    }
                  })
                  .catch(() => {});
              }, 350);
            }
            if (!dto.zhihu_hot?.connected || dto.zhihu_hot.signal_items.length === 0) {
              window.setTimeout(() => {
                fetch("/api/zhihu/hot-radar", { cache: "no-store" })
                  .then((r) => (r.ok ? r.json() : null))
                  .then((d) => {
                    if (d?.ok && d.hot_radar) {
                      setState((prev) => (prev ? { ...prev, zhihu_hot: d.hot_radar } : prev));
                    }
                  })
                  .catch(() => {});
              }, 950);
            }
            return;
          }
        } catch {
          window.clearTimeout(reqTimeout);
          await new Promise((r) => setTimeout(r, 450 * (attempt + 1)));
        }
      }
      setLoadingSlow(true);
    } finally {
      window.clearTimeout(slowTimer);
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

    let completed = false;
    try {
      const res = await fetch("/api/zhihu/debate-stream", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (res.ok && res.body) {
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
              completed = true;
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
      }

      // 若云函数流式连接超时被截断，自动无缝切至高速 /api/zhihu/collide 补完三方对撞档案
      if (!completed) {
        const fbRes = await fetch("/api/zhihu/collide", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        const fbData = await fbRes.json().catch(() => ({}));
        if (fbRes.ok && fbData.ok && fbData.collision) {
          const created = fbData.collision as CognitiveCollisionView;
          completed = true;
          if (Array.isArray(created.sources) && created.sources.length > 0) {
            setTheaterSources(created.sources);
          }
          if (Array.isArray(created.roundtable) && created.roundtable.length > 0) {
            setTheaterTurns(created.roundtable);
          }
          setActiveCollision(created);
          setTopicQuery("");
          showToast(`三方圆桌对撞完成（共识 ${created.consensus_pct}% / 反共识 ${created.contrarian_pct}%）`);
          void loadState();
        } else {
          showToast("圆桌连接超时，请稍后重试");
        }
      }
    } catch {
      if (!completed) showToast("网络连接异常，请重试");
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
        fetch("/api/daily-digest?refresh=1", { cache: "no-store" }).catch(() => null),
      ]);
      const data = await patrolRes.json();
      if (!patrolRes.ok || !data.ok) {
        showToast(data.error || "同步失败");
        return;
      }
      showToast(`知界同步完成：已刷新今日实时全球新闻与知乎热榜，并滤除 ${data.noise_filtered} 条水文`);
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
  const darkStatusBar = tab === "briefing";

  return (
    <div className="min-h-[100dvh] w-full flex items-center justify-center sm:py-5 sm:px-4">
      <Toaster
        position="top-center"
        toastOptions={{
          style: isDark
            ? {
                background: "rgba(18, 20, 27, 0.96)",
                backdropFilter: "blur(24px)",
                color: "#EDF0F5",
                border: "1px solid rgba(255, 255, 255, 0.12)",
                borderRadius: "999px",
                fontSize: "11.5px",
                padding: "8px 15px",
                maxWidth: "348px",
                boxShadow: "0 14px 32px rgba(0, 0, 0, 0.48)",
              }
            : {
                background: "rgba(14, 16, 22, 0.94)",
                backdropFilter: "blur(24px)",
                color: "#FFFFFF",
                border: "1px solid rgba(255, 255, 255, 0.16)",
                borderRadius: "999px",
                fontSize: "11.5px",
                padding: "8px 15px",
                maxWidth: "348px",
                boxShadow: "0 14px 32px rgba(15, 23, 42, 0.24)",
              },
        }}
      />

      {/* 双主题真机框（黑夜哑光深钛 / 白天拉丝原钛） */}
      <div
        className={`relative w-full sm:w-[404px] h-[100dvh] sm:h-[min(812px,calc(100dvh-2.2rem))] sm:rounded-[48px] sm:p-[9px] sm:bg-gradient-to-b sm:titanium-chassis flex transition-colors duration-300 ${
          isDark
            ? "sm:from-[#2C303A] sm:via-[#171920] sm:to-[#0A0C10]"
            : "sm:from-[#DCE1EA] sm:via-[#BFC6D4] sm:to-[#A4ADBE]"
        }`}
      >
        <div className="relative flex-1 panther-canvas sm:rounded-[39px] flex flex-col overflow-hidden">
          {/* 状态栏 */}
          <div
            className={`hidden sm:flex items-center justify-between px-7 pt-2.5 pb-1 text-[10.5px] font-medium shrink-0 select-none ${
              isDark ? "text-white/75" : "text-[#0E1016]/80"
            }`}
          >
            <span className="font-mono">{clockText}</span>
            <div className="w-[82px] h-[19px] rounded-full bg-[#06070B] border border-white/[0.06]" />
            <span className="inline-flex items-center gap-1.5 font-mono text-[10px]">
              <span>5G</span>
              <span
                className={`w-[18px] h-[9px] rounded-[2.5px] border p-[1.2px] inline-flex items-center ${
                  isDark ? "border-white/40" : "border-[#0E1016]/40"
                }`}
              >
                <span
                  className={`h-full rounded-[1px] ${isDark ? "bg-[#8FA89B]" : "bg-[#22C58B]"}`}
                  style={{ width: "86%" }}
                />
              </span>
            </span>
          </div>

          {/* 非首页极简顶栏 */}
          {tab !== "briefing" && (
            <header className="px-5 pt-2 pb-1 flex items-center justify-between shrink-0 z-20">
              <div className="flex items-center gap-2 min-w-0">
                <ZhiJieMark className="w-5 h-5 shrink-0" inverted={isDark} />
                <span
                  className={`text-[13.5px] font-bold tracking-[-0.02em] ${
                    isDark ? "text-[#EDF0F5]" : "text-[#0E1016]"
                  }`}
                >
                  知界
                </span>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={toggleTheme}
                  className="w-8 h-8 rounded-full crystal-orb flex items-center justify-center tactile-press"
                  title={isDark ? "切换到白天鲜活版" : "切换到黑夜静谧版"}
                  aria-label="切换白天黑夜模式"
                >
                  {isDark ? (
                    <Sun className="w-3.5 h-3.5 text-[#D8D0C0]" />
                  ) : (
                    <Moon className="w-3.5 h-3.5 text-[#181A20]" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => openAiDrawer("chat")}
                  className={`relative w-9 h-9 rounded-full flex items-center justify-center tactile-press ${
                    isDark
                      ? "bg-[#191D28] border border-white/15 shadow-sm"
                      : "bg-gradient-to-br from-[#23293A] to-[#121520] border border-black/15 shadow-[0_6px_14px_-6px_rgba(15,23,42,0.45)]"
                  }`}
                  title="看山 AI 参谋"
                  aria-label="看山 AI 参谋"
                >
                  <img
                    src="/images/kanshan-hero.png"
                    alt="刘看山 AI"
                    className="w-7 h-7 object-contain"
                  />
                  <span
                    className={`absolute -bottom-0.5 -right-0.5 w-2 h-2 rounded-full border ${
                      isDark
                        ? "bg-[#8FA89B] border-[#08090C]"
                        : "bg-[#22C58B] border-white"
                    }`}
                  />
                </button>
                {installPrompt && (
                  <button
                    type="button"
                    onClick={() => void installPrompt.prompt()}
                    className="w-8 h-8 rounded-full crystal-orb flex items-center justify-center tactile-press"
                    title="安装到主屏幕"
                  >
                    <Smartphone className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </header>
          )}

          {/* 后台进行中任务状态浮条 */}
          {((blueprintAnalyzing && tab !== "blueprint") || (theaterStreaming && !theaterOpen)) && (
            <div className="px-5 pt-2 shrink-0 z-30 flex flex-col gap-1.5">
              {blueprintAnalyzing && tab !== "blueprint" && (
                <button
                  type="button"
                  onClick={() => setTab("blueprint")}
                  className={`w-full rounded-full text-white px-3.5 py-2 text-[11px] font-medium flex items-center justify-between gap-2 tactile-press ${
                    isDark
                      ? "bg-[#2D384C] border border-white/[0.12] shadow-lg"
                      : "bg-gradient-to-r from-[#2563EB] to-[#4F46E5] shadow-[0_10px_24px_-6px_rgba(59,130,246,0.55)]"
                  }`}
                >
                  <span className="inline-flex items-center gap-2 truncate">
                    <span className="w-1.5 h-1.5 rounded-full bg-white animate-ping shrink-0" />
                    正在后台生成专属方案与计划（完成后自动保存）
                  </span>
                  <span className="text-[10.5px] text-white/85 shrink-0">查看 →</span>
                </button>
              )}
              {theaterStreaming && !theaterOpen && (
                <button
                  type="button"
                  onClick={() => setTheaterOpen(true)}
                  className={`w-full rounded-full text-white px-3.5 py-2 text-[11px] font-medium flex items-center justify-between gap-2 tactile-press ${
                    isDark
                      ? "bg-[#4A2E36] border border-white/[0.12] shadow-lg"
                      : "bg-gradient-to-r from-[#E11D48] to-[#FB7185] shadow-[0_10px_24px_-6px_rgba(244,63,94,0.5)]"
                  }`}
                >
                  <span className="inline-flex items-center gap-2 truncate">
                    <span className="w-1.5 h-1.5 rounded-full bg-white animate-ping shrink-0" />
                    圆桌对撞后台进行中：{theaterTopic.slice(0, 14)}
                  </span>
                  <span className="text-[10.5px] text-white/85 shrink-0">返回 →</span>
                </button>
              )}
            </div>
          )}

          {/* 主内容滚动区（四页常驻挂载，切页零丢失生成状态与输入草稿） */}
          <main
            ref={mainRef}
            className={`flex-1 overflow-y-auto px-5 pb-32 no-scrollbar ${
              tab === "briefing" ? "pt-2.5" : "pt-2"
            }`}
          >
            {!state ? (
              <div
                className={`h-full min-h-[540px] flex flex-col items-center justify-center gap-5 px-6 text-center ${
                  isDark ? "text-white/80" : "text-[#0E1016]"
                }`}
              >
                <div className="relative w-24 h-24 flex items-center justify-center">
                  {/* 外圈光轨 */}
                  <div
                    className={`absolute inset-0 rounded-full border-2 ${
                      isDark
                        ? "border-blue-400/15 border-t-blue-400 border-r-indigo-400/70"
                        : "border-[#3B82F6]/15 border-t-[#3B82F6] border-r-[#6366F1]"
                    } animate-spin`}
                    style={{ animationDuration: "2.2s" }}
                  />
                  {/* 内圈反向轨道 */}
                  <div
                    className={`absolute inset-2.5 rounded-full border border-dashed ${
                      isDark ? "border-cyan-300/35" : "border-[#0EA5E9]/45"
                    } animate-spin`}
                    style={{ animationDuration: "4.6s", animationDirection: "reverse" }}
                  />
                  {/* 中心柔光徽章 */}
                  <div
                    className={`relative w-14 h-14 rounded-2xl flex items-center justify-center shadow-lg ${
                      isDark
                        ? "bg-gradient-to-br from-[#1C2438] to-[#111626] border border-white/15"
                        : "bg-gradient-to-br from-white via-[#F0F6FF] to-[#E0EDFF] border border-[#3B82F6]/20 shadow-[#3B82F6]/15"
                    }`}
                  >
                    <ZhiJieMark className="w-8 h-8 animate-pulse" inverted={isDark} />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-center gap-2">
                    <span className="text-[17px] font-bold tracking-[-0.02em]">知界 · 认知对撞机</span>
                  </div>
                  <p
                    className={`text-[12px] font-medium ${
                      isDark ? "text-white/55" : "text-[#475569]"
                    }`}
                  >
                    {loadingSlow
                      ? "云端节点冷启动唤醒中，马上就好..."
                      : "正在连接知乎热榜、全球日报与 3D 认知地球..."}
                  </p>
                </div>

                {/* 流动进度光条 */}
                <div
                  className={`w-44 h-1.5 rounded-full overflow-hidden ${
                    isDark ? "bg-white/10" : "bg-[#3B82F6]/12"
                  }`}
                >
                  <div
                    className="h-full w-1/2 rounded-full bg-gradient-to-r from-[#38BDF8] via-[#3B82F6] to-[#6366F1] animate-pulse"
                    style={{
                      animation: "zhijieLoadSlide 1.35s ease-in-out infinite",
                    }}
                  />
                </div>
                <style>{`@keyframes zhijieLoadSlide { 0% { transform: translateX(-100%); } 50% { transform: translateX(100%); } 100% { transform: translateX(220%); } }`}</style>

                {loadingSlow && (
                  <button
                    type="button"
                    onClick={() => {
                      setLoadingSlow(false);
                      void loadState();
                    }}
                    className={`mt-1 px-4 py-1.5 rounded-full text-[12px] font-semibold transition active:scale-95 ${
                      isDark
                        ? "bg-white/12 text-white hover:bg-white/20"
                        : "bg-[#3B82F6] text-white shadow-sm shadow-[#3B82F6]/25 hover:bg-[#2563EB]"
                    }`}
                  >
                    点击立即重试连接
                  </button>
                )}
              </div>
            ) : (
              <div>
                {/* ================= TAB 1: 知界 · 双主题极简高互动混合主页 ================= */}
                <div className={tab === "briefing" ? "block" : "hidden"}>
                  <div className="space-y-4">
                    {/* 1. 极简无废话顶栏 + 日夜一键切换 + 搜索舱 */}
                    <section className="space-y-3">
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <ZhiJieMark className="w-6 h-6 shrink-0" inverted={isDark} />
                          <h1
                            className={`text-[20px] font-bold leading-none tracking-[-0.03em] ${
                              isDark ? "text-[#EDF0F5]" : "text-[#0E1016]"
                            }`}
                          >
                            知界
                          </h1>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={toggleTheme}
                            className="w-9 h-9 rounded-full crystal-orb flex items-center justify-center tactile-press"
                            title={isDark ? "切换到白天鲜活版" : "切换到黑夜静谧版"}
                            aria-label="切换白天黑夜模式"
                          >
                            {isDark ? (
                              <Sun className="w-4 h-4 text-[#D8D0C0]" />
                            ) : (
                              <Moon className="w-4 h-4 text-[#181A20]" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => openAiDrawer("chat")}
                            className={`relative w-10 h-10 rounded-full flex items-center justify-center tactile-press group ${
                              isDark
                                ? "bg-[#191D28] border border-white/15 shadow-sm"
                                : "bg-gradient-to-br from-[#23293A] to-[#121520] border border-black/15 shadow-[0_8px_18px_-6px_rgba(15,23,42,0.45)]"
                            }`}
                            title="问刘看山 AI 参谋"
                            aria-label="问刘看山 AI 参谋"
                          >
                            <img
                              src="/images/kanshan-hero.png"
                              alt="刘看山 AI"
                              className="w-8 h-8 object-contain group-hover:scale-110 transition-transform"
                            />
                            <span
                              className={`absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full border-2 ${
                                isDark
                                  ? "bg-[#8FA89B] border-[#08090C]"
                                  : "bg-[#22C58B] border-white"
                              }`}
                            />
                          </button>
                          <button
                            type="button"
                            onClick={() => setShowRadarsDrawer((v) => !v)}
                            className={`w-9 h-9 rounded-full flex items-center justify-center tactile-press transition ${
                              showRadarsDrawer
                                ? isDark
                                  ? "bg-[#E5E8EF] text-[#090B10]"
                                  : "bg-[#0E1016] text-white"
                                : "crystal-orb"
                            }`}
                            title="信源雷达"
                            aria-label="信源雷达"
                          >
                            <LayoutGrid className="w-4 h-4" />
                          </button>
                        </div>
                      </div>

                      {/* 极简搜索舱 */}
                      <div
                        className={`h-11 rounded-full pl-3.5 pr-1.5 flex items-center gap-2 transition-colors ${
                          isDark
                            ? "bg-[#12141C] border border-white/10 shadow-[0_12px_26px_-14px_rgba(0,0,0,0.72)] focus-within:border-white/25"
                            : "bg-white border border-black/[0.08] shadow-[0_10px_24px_-14px_rgba(15,23,42,0.16)] focus-within:border-[#2563EB]/45"
                        }`}
                      >
                        <Search
                          className={`w-4 h-4 shrink-0 ${
                            isDark ? "text-white/40" : "text-[#8C93A3]"
                          }`}
                        />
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
                          placeholder="输入议题，直接三方对撞..."
                          className={`flex-1 min-w-0 bg-transparent text-[12.5px] focus:outline-none ${
                            isDark
                              ? "text-[#EDF0F5] placeholder:text-white/35"
                              : "text-[#0E1016] placeholder:text-[#8C93A3]"
                          }`}
                        />
                        {topicQuery.trim().length >= 2 && (
                          <button
                            type="button"
                            disabled={Boolean(collidingTopic)}
                            onClick={() =>
                              void handleRunCollision({
                                topic: topicQuery.trim(),
                                source_type: "custom_query",
                              })
                            }
                            className={`px-3.5 py-1.5 rounded-full text-[11px] font-bold shrink-0 tactile-press disabled:opacity-50 ${
                              isDark
                                ? "bg-[#E5E8EF] text-[#090B10]"
                                : "bg-[#22C58B] text-[#062318]"
                            }`}
                          >
                            对撞
                          </button>
                        )}
                      </div>
                    </section>

                    {/* 可折叠追踪雷达管理 */}
                    {showRadarsDrawer && (
                      <div className="crystal-card rounded-ios-lg p-4 space-y-3 app-sheet light-adapt">
                        <div className="flex items-center justify-between">
                          <span className="text-[12.5px] font-semibold text-white">
                            追踪信源 · {state.radars.filter((r) => r.enabled).length}/{state.radars.length}
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              setShowRadarsDrawer(false);
                              setTab("blueprint");
                            }}
                            className={`text-[11px] font-medium ${
                              isDark ? "text-[#A7B6C8] hover:text-white" : "text-[#2563EB]"
                            }`}
                          >
                            定制 ›
                          </button>
                        </div>

                        <div className="divide-y divide-white/[0.06]">
                          {state.radars.map((r) => (
                            <div key={r.id} className="py-2 flex items-center justify-between gap-2">
                              <span className="text-[12px] text-white/80 truncate">{r.title}</span>
                              <button
                                type="button"
                                onClick={() => void handleToggleRadar(r.id, !r.enabled)}
                                className={`w-9 h-5 rounded-full p-0.5 transition-colors shrink-0 ${
                                  r.enabled
                                    ? isDark
                                      ? "bg-[#7E9E90]"
                                      : "bg-[#22C58B]"
                                    : isDark
                                    ? "bg-white/15"
                                    : "bg-black/15"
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

                        <div className="pt-2 border-t border-white/[0.06] flex gap-1.5">
                          <input
                            value={customUrlTitle}
                            onChange={(e) => setCustomUrlTitle(e.target.value)}
                            placeholder="名称"
                            className="w-16 rounded-full bg-white/[0.07] border border-white/10 px-2.5 py-1.5 text-[11px] text-white placeholder:text-white/35 focus:outline-none"
                          />
                          <input
                            value={customUrl}
                            onChange={(e) => setCustomUrl(e.target.value)}
                            placeholder="https://..."
                            className="flex-1 min-w-0 rounded-full bg-white/[0.07] border border-white/10 px-3 py-1.5 text-[11px] text-white placeholder:text-white/35 focus:outline-none"
                          />
                          <button
                            type="button"
                            onClick={() => void handleAddUrlRadar()}
                            className={`px-3 py-1.5 rounded-full text-[11px] font-bold shrink-0 tactile-press ${
                              isDark
                                ? "bg-[#E5E8EF] text-[#090B10]"
                                : "bg-[#0E1016] text-white keep-dark"
                            }`}
                          >
                            追踪
                          </button>
                        </div>
                      </div>
                    )}

                    {/* 2. 像素 LED 物理拨动开关 + 可定制 3D 全球地理知识日报 / 热榜去水斜纹柱 */}
                    <CognitiveColliderGlobe
                      mode={dialMode}
                      onModeChange={setDialMode}
                      preferredChannel={preferredGlobeChannel}
                      liveDigest={state.daily_digest?.items ?? []}
                      briefings={state.briefings.map((b) => ({
                        id: b.id,
                        title: b.title,
                        summary: sanitizeBrandCopy(b.fact_summary),
                        sourceName: cleanSourceLabel(b.source_name),
                        category: b.category_label,
                        url: b.source_url,
                      }))}
                      hotItems={(state.zhihu_hot?.signal_items ?? []).map((h) => ({
                        id: h.id,
                        title: h.title,
                        summary: h.excerpt || h.relevance_reason,
                        sourceName: "知乎热榜",
                        category: h.category_tag,
                        url: h.url,
                      }))}
                      onCollideTopic={(topic, excerpt, url) =>
                        void handleRunCollision({
                          topic,
                          source_type: "custom_query",
                          hot_excerpt: excerpt,
                          hot_url: url,
                        })
                      }
                      onToast={showToast}
                      topicTitle={latestCollision?.topic}
                      consensusPct={latestCollision?.consensus_pct ?? 46}
                      contrarianPct={latestCollision?.contrarian_pct ?? 54}
                      blindspotTag={latestCollision?.blindspot_tag}
                      insightQuote={latestCollision?.insight_quote}
                      evidenceGrade={latestCollision?.evidence_audit?.grade}
                      onOpenCollision={() => {
                        if (latestCollision) handleOpenSavedCollision(latestCollision);
                      }}
                      filteredHotPct={filteredHotPct}
                      hotNoiseCount={hotNoiseCount}
                      totalHotFetched={totalHotFetched}
                      hotSignalCount={hotSignalCount}
                    />

                    {/* 3. 多巴胺色彩物理叠层手风琴卡（参考图 1 下排：点卡弹簧展开真实预览，点圆钮直达功能！） */}
                    <StackedColorDeck
                      items={[
                        {
                          id: "hot-top1",
                          title: "热榜头条秒辩",
                          tag: "TOP 1",
                          preview:
                            state.zhihu_hot?.signal_items?.[0]?.title ||
                            "实时拉取知乎热榜高价值议题，一键启动三方 AI 圆桌对撞",
                          actionLabel: "进圆桌",
                          tone: "lime",
                          icon: <Zap className="w-3.5 h-3.5 stroke-[2.3]" />,
                          disabled: theaterStreaming || !state.zhihu_hot?.signal_items?.[0],
                          onAction: () => {
                            const top = state.zhihu_hot?.signal_items?.[0];
                            if (!top) return;
                            void handleRunCollision({
                              topic: top.title,
                              source_type: "zhihu_hot",
                              hot_excerpt: top.excerpt,
                              hot_url: top.url,
                            });
                          },
                        },
                        {
                          id: "fashion-creators",
                          title: "服装搭配博主榜",
                          tag: "国内外",
                          preview:
                            "知乎 / B站 / 小红书 × YouTube / Pinterest 高口碑不恰饭穿搭博主与工具清单",
                          actionLabel: "去生成",
                          tone: "coral",
                          icon: <Flame className="w-3.5 h-3.5 stroke-[2.2]" />,
                          onAction: () => {
                            setQuickExplorePrompt(
                              "我想系统提升服装搭配和日常审美，请区分国内平台（知乎/B站/小红书）和国外平台（YouTube/Pinterest/Instagram），给我推荐高口碑不恰饭的国内外博主、穿搭工具软件与避坑建议。"
                            );
                            setTab("blueprint");
                          },
                        },
                        {
                          id: "blue-ocean",
                          title: "蓝海高潜好问",
                          tag: discoverItems.length > 0 ? `${discoverItems.length} 题` : "直达",
                          preview:
                            discoverItems[0]?.title ||
                            "发掘高关注低回答的知乎高潜好问题，用三方证据抢先输出深度回答",
                          actionLabel: "看榜单",
                          tone: "mint",
                          icon: <Compass className="w-3.5 h-3.5 stroke-[2.2]" />,
                          onAction: () => {
                            setHomeViewMode("discover");
                            if (discoverItems.length === 0 && !loadingDiscover) {
                              void loadDiscoverQuestions(false);
                            }
                            feedSectionRef.current?.scrollIntoView({
                              behavior: "smooth",
                              block: "start",
                            });
                          },
                        },
                        {
                          id: "english-dual",
                          title: "英语口语与听力",
                          tag: "双语",
                          preview:
                            "对照 B站/知乎 × YouTube/Podcast 宝藏英语博主、软件排行与每日打卡节奏",
                          actionLabel: "去生成",
                          tone: "violet",
                          icon: <Globe className="w-3.5 h-3.5 stroke-[2.2]" />,
                          onAction: () => {
                            setQuickExplorePrompt(
                              "我想系统学好英语口语和听力，请区分国内外平台给我推荐最靠谱的英语博主（B站/知乎 vs YouTube/Podcast）、热门学习软件排行和历年真题。"
                            );
                            setTab("blueprint");
                          },
                        },
                      ]}
                    />

                    {/* 4. 瑞士实体打孔「认知通票」横滑画廊 */}
                    {state.collisions.length > 0 && (
                      <section className="space-y-2.5">
                        <div className="flex items-center justify-between px-0.5">
                          <h2
                            className={`text-[14.5px] font-bold ${
                              isDark ? "text-[#EDF0F5]" : "text-[#0E1016]"
                            }`}
                          >
                            认知通票
                          </h2>
                          <button
                            type="button"
                            onClick={() => setTab("passport")}
                            className={`text-[11px] transition ${
                              isDark
                                ? "text-white/50 hover:text-white"
                                : "text-[#747C8C] hover:text-[#0E1016]"
                            }`}
                          >
                            全部 {state.collisions.length} ›
                          </button>
                        </div>

                        <div className="flex gap-3 overflow-x-auto no-scrollbar -mx-5 px-5 scroll-pl-5 pb-1 snap-x snap-mandatory">
                          {state.collisions.slice(0, 6).map((col, idx) => {
                            const isFeatured = idx === 0;
                            const cardOnDark = isDark || isFeatured;
                            const grade = col.evidence_audit?.grade;
                            return (
                              <SpotlightCard
                                key={col.id}
                                onClick={() => handleOpenSavedCollision(col)}
                                spotlightColor={
                                  isDark
                                    ? "rgba(210, 220, 238, 0.12)"
                                    : isFeatured
                                    ? "rgba(124, 239, 183, 0.22)"
                                    : "rgba(37, 99, 235, 0.1)"
                                }
                                className={`snap-start shrink-0 rounded-[22px] p-4 flex flex-col justify-between cursor-pointer select-none tactile-press w-[228px] h-[196px] ${
                                  isFeatured
                                    ? isDark
                                      ? "bg-gradient-to-br from-[#191C26] via-[#13151D] to-[#0D0F15] border border-white/[0.14] obsidian-sheen"
                                      : "obsidian-glass keep-dark obsidian-sheen"
                                    : isDark
                                    ? "crystal-card-bright"
                                    : "bg-white border border-black/[0.08] shadow-[0_14px_28px_-16px_rgba(15,23,42,0.14)]"
                                }`}
                              >
                                <div className="relative z-10 flex items-center justify-between gap-2">
                                  <span
                                    className={`px-2 py-0.5 rounded-full text-[9.5px] font-semibold truncate ${
                                      isDark
                                        ? isFeatured
                                          ? "bg-white/10 text-[#C2D1C9]"
                                          : "bg-white/[0.08] text-[#B8C0D0]"
                                        : isFeatured
                                        ? "bg-[#7CEFB7]/20 text-[#7CEFB7]"
                                        : "bg-[#B89EFF]/20 text-[#6D28D9]"
                                    }`}
                                  >
                                    {col.blindspot_tag}
                                  </span>
                                  <div className="flex items-center gap-1.5 shrink-0">
                                    {grade && (
                                      <span
                                        className={`px-1.5 py-0.5 rounded font-mono text-[9.5px] font-semibold ${
                                          cardOnDark
                                            ? "bg-white/[0.12] text-white"
                                            : "bg-black/[0.06] text-[#0E1016]"
                                        }`}
                                      >
                                        {grade}
                                      </span>
                                    )}
                                    <span
                                      className={`font-mono text-[10px] ${
                                        cardOnDark ? "text-white/60" : "text-[#747C8C]"
                                      }`}
                                    >
                                      {col.consensus_pct}/{col.contrarian_pct}
                                    </span>
                                  </div>
                                </div>

                                <div className="relative z-10 space-y-1.5 my-auto pt-1">
                                  <h3
                                    className={`text-[13.5px] font-semibold leading-[1.36] line-clamp-2 ${
                                      cardOnDark ? "text-white" : "text-[#0E1016]"
                                    }`}
                                  >
                                    {col.topic}
                                  </h3>
                                  <p
                                    className={`text-[10.5px] leading-[1.52] line-clamp-2 ${
                                      cardOnDark ? "text-white/55" : "text-[#5A6170]"
                                    }`}
                                  >
                                    “{col.insight_quote}”
                                  </p>
                                </div>

                                {/* 实体打孔切口（严丝合缝匹配双主题画布底色） */}
                                <div className="relative z-10 -mx-4 px-4 pt-2.5 mt-1">
                                  <span
                                    className={`pointer-events-none absolute -left-2 top-0 w-4 h-4 rounded-full ${
                                      isDark ? "bg-[#08090C]" : "bg-[#F4F5F9]"
                                    }`}
                                    style={{ transform: "translateY(-50%)" }}
                                  />
                                  <span
                                    className={`pointer-events-none absolute -right-2 top-0 w-4 h-4 rounded-full ${
                                      isDark ? "bg-[#08090C]" : "bg-[#F4F5F9]"
                                    }`}
                                    style={{ transform: "translateY(-50%)" }}
                                  />
                                  <div
                                    className={`border-t border-dashed mb-2.5 -mt-2.5 ${
                                      cardOnDark ? "border-white/15" : "border-black/15"
                                    }`}
                                  />

                                  <div className="flex items-center justify-between gap-2">
                                    <div className="flex-1 space-y-1">
                                      <div className="flex items-center justify-between font-mono text-[9px]">
                                        <span
                                          className={
                                            isDark
                                              ? "text-[#9EB0C9]"
                                              : cardOnDark
                                              ? "text-[#93C5FD]"
                                              : "text-[#2563EB]"
                                          }
                                        >
                                          主流 {col.consensus_pct}%
                                        </span>
                                        <span
                                          className={`font-semibold ${
                                            isDark
                                              ? "text-[#C68D98]"
                                              : cardOnDark
                                              ? "text-[#FDA4AF]"
                                              : "text-[#E11D48]"
                                          }`}
                                        >
                                          反面 {col.contrarian_pct}%
                                        </span>
                                      </div>
                                      <div
                                        className={`h-1.5 rounded-full overflow-hidden flex ${
                                          cardOnDark ? "bg-white/10" : "bg-black/[0.08]"
                                        }`}
                                      >
                                        <div
                                          className={
                                            isDark
                                              ? "bg-[#7A90AE]"
                                              : "bg-gradient-to-r from-[#3B82F6] to-[#60A5FA]"
                                          }
                                          style={{ width: `${col.consensus_pct}%` }}
                                        />
                                        <div
                                          className={
                                            isDark
                                              ? "bg-[#AD727E]"
                                              : "bg-gradient-to-r from-[#FB7185] to-[#E11D48]"
                                          }
                                          style={{ width: `${col.contrarian_pct}%` }}
                                        />
                                      </div>
                                    </div>
                                    <span
                                      className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 ${
                                        cardOnDark
                                          ? "bg-white text-[#08090C]"
                                          : "bg-[#0E1016] text-white"
                                      }`}
                                    >
                                      <ChevronRight className="w-3.5 h-3.5 stroke-[2.4]" />
                                    </span>
                                  </div>
                                </div>
                              </SpotlightCard>
                            );
                          })}
                        </div>
                      </section>
                    )}

                    {/* 5. 探索流：干货热榜 · 蓝海好问 · 认知星图 */}
                    {state.zhihu_hot && state.zhihu_hot.connected && (
                      <section ref={feedSectionRef} className="space-y-3 light-adapt">
                        <div className="flex items-center justify-between gap-2 px-0.5">
                          <div className="flex items-baseline gap-4">
                            {(
                              [
                                { id: "hot" as const, label: "干货热榜" },
                                { id: "discover" as const, label: "蓝海好问" },
                                { id: "starmap" as const, label: "认知星图" },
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
                                    ? "text-[14.5px] font-semibold text-white"
                                    : "text-[12.5px] font-normal text-white/45 hover:text-white/80"
                                }`}
                              >
                                {t.label}
                                {homeViewMode === t.id && (
                                  <motion.span
                                    layoutId="homeFeedLine"
                                    transition={{ type: "spring", stiffness: 460, damping: 34 }}
                                    className={`absolute left-0 right-0 -bottom-0.5 h-[2px] rounded-full ${
                                      isDark
                                        ? "bg-[#C7CEDB]"
                                        : "bg-gradient-to-r from-[#3B82F6] to-[#22C58B]"
                                    }`}
                                  />
                                )}
                              </button>
                            ))}
                          </div>

                          <div className="flex items-center gap-2.5 text-[11px] text-white/50">
                            {homeViewMode === "hot" && (
                              <button
                                type="button"
                                disabled={aiRankingHot}
                                onClick={() => void handleAiRankHotList()}
                                className={`font-medium transition disabled:opacity-45 ${
                                  isDark
                                    ? "text-[#A7B7CC] hover:text-white"
                                    : "text-[#2563EB] hover:text-[#1D4ED8]"
                                }`}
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
                              className="hover:text-white transition"
                              aria-label="刷新"
                            >
                              <RefreshCw
                                className={`w-3.5 h-3.5 ${
                                  refreshingHot || loadingDiscover
                                    ? isDark
                                      ? "animate-spin text-[#A7B7CC]"
                                      : "animate-spin text-[#2563EB]"
                                    : ""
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
                          <div className="crystal-card rounded-ios-lg px-4 py-2 divide-y divide-white/[0.06]">
                            {loadingDiscover && discoverItems.length === 0 ? (
                              <div className="py-8 text-center text-[12px] text-white/45">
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
                                      className="block text-[13px] font-medium leading-[1.42] text-white line-clamp-2 transition"
                                    >
                                      <span
                                        className={`inline-flex items-center justify-center px-1.5 py-0.5 rounded font-mono text-[10px] mr-1.5 ${
                                          isDark
                                            ? "bg-white/[0.08] text-[#A8BFB4]"
                                            : "bg-[#22C58B]/15 text-[#059669]"
                                        }`}
                                      >
                                        0{idx + 1}
                                      </span>
                                      {q.title}
                                    </a>
                                    <div className="text-[10.5px] text-white/45 truncate">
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
                                    className={`px-3 py-1.5 rounded-full border text-[11px] font-medium shrink-0 tactile-press transition disabled:opacity-45 ${
                                      isDark
                                        ? "bg-white/[0.08] border-white/[0.12] text-[#E6EAEF] hover:bg-white/15"
                                        : "bg-[#0E1016] border-[#0E1016] text-white keep-dark hover:bg-[#1E2230]"
                                    }`}
                                  >
                                    拆解
                                  </button>
                                </div>
                              ))
                            )}
                          </div>
                        ) : (
                          <>
                            <div className="crystal-card rounded-ios-lg px-4 py-2 divide-y divide-white/[0.06]">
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
                                        className="block text-[13px] font-medium leading-[1.42] text-white line-clamp-2 transition"
                                      >
                                        <span
                                          className={`inline-flex items-center justify-center px-1.5 py-0.5 rounded font-mono text-[10px] mr-1.5 ${
                                            idx === 0
                                              ? isDark
                                                ? "bg-white/[0.12] text-[#CFD8E6]"
                                                : "bg-[#2563EB]/15 text-[#2563EB]"
                                              : "bg-white/[0.08] text-white/60"
                                          }`}
                                        >
                                          0{idx + 1}
                                        </span>
                                        {item.title}
                                      </a>
                                      <div className="text-[10.5px] text-white/45 truncate">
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
                                          ? "bg-white text-[#090B12]"
                                          : "apple-white-cta"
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
                                  className="w-full py-1.5 px-1 text-[11px] text-white/40 hover:text-white/75 flex items-center justify-between transition"
                                >
                                  <span>已自动过滤 {state.zhihu_hot.noise_items.length} 条吃瓜与水文热榜</span>
                                  <ChevronDown
                                    className={`w-3.5 h-3.5 transition-transform ${
                                      showNoiseHot ? "rotate-180" : ""
                                    }`}
                                  />
                                </button>
                                {showNoiseHot && (
                                  <div className="mt-1.5 rounded-ios-md bg-white/[0.04] border border-white/[0.08] p-3 space-y-1.5 app-sheet">
                                    {state.zhihu_hot.noise_items.slice(0, 6).map((n) => (
                                      <div
                                        key={n.id}
                                        className="flex items-center justify-between gap-2 text-[11px] text-white/40"
                                      >
                                        <span className="truncate line-through">{n.title}</span>
                                        <span
                                          className={`shrink-0 text-[10px] ${
                                            isDark ? "text-[#B8848F]" : "text-[#E11D48]/80"
                                          }`}
                                        >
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

                    {/* 6. 紧凑收尾：今日微行动 + 专属宝典直达 + 每日金句 */}
                    <section className="space-y-2.5 light-adapt">
                      <div className="flex items-center justify-between px-0.5">
                        <h2 className="text-[14.5px] font-semibold text-white">微行动与宝典</h2>
                        <div className="flex items-center gap-3 text-[11.5px]">
                          <button
                            type="button"
                            onClick={() => setShowPlaybookDrawer(true)}
                            className={`transition ${
                              isDark
                                ? "text-[#A7BDB3] hover:text-white"
                                : "text-[#059669] hover:text-[#047857]"
                            }`}
                          >
                            宝典与博主 ›
                          </button>
                          <button
                            type="button"
                            onClick={() => setAddingQuickAction((v) => !v)}
                            className="text-white/50 hover:text-white transition"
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
                            className="flex-1 min-w-0 bg-transparent text-[12px] text-white placeholder:text-white/40 focus:outline-none"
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
                        <div className="crystal-card rounded-ios-lg px-4 py-1.5 divide-y divide-white/[0.06]">
                          {visibleBriefings.slice(0, 3).map((b) => (
                            <div key={b.id} className="py-2.5 flex items-center gap-3">
                              <button
                                type="button"
                                onClick={() =>
                                  void handleBriefingUpdate(b.id, { action_done: !b.action_done })
                                }
                                className={`w-[18px] h-[18px] rounded-[5px] border flex items-center justify-center shrink-0 transition tactile-press ${
                                  b.action_done
                                    ? isDark
                                      ? "bg-[#7E9E90] border-[#7E9E90] text-[#08090C]"
                                      : "bg-[#22C58B] border-[#22C58B] text-[#062318]"
                                    : isDark
                                    ? "border-white/30 bg-white/[0.05] hover:border-white/60"
                                    : "border-black/25 bg-black/[0.03] hover:border-[#2563EB]"
                                }`}
                                aria-label="完成行动"
                              >
                                {b.action_done && <Check className="w-3 h-3 stroke-[3]" />}
                              </button>

                              <button
                                type="button"
                                onClick={() => setActiveBriefingId(b.id)}
                                className="flex-1 min-w-0 text-left"
                              >
                                <div
                                  className={`text-[12.5px] leading-[1.45] font-medium line-clamp-1 ${
                                    b.action_done ? "line-through text-white/35" : "text-white/90"
                                  }`}
                                >
                                  {sanitizeBrandCopy(b.action_item)}
                                </div>
                              </button>

                              <span
                                className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                                  b.action_done
                                    ? isDark
                                      ? "bg-white/15"
                                      : "bg-black/15"
                                    : isDark
                                    ? "bg-[#8FA4C2]"
                                    : "bg-[#2563EB]"
                                }`}
                              />
                            </div>
                          ))}
                        </div>
                      )}

                      {activeQuote && (
                        <div
                          className={`rounded-ios-lg p-4 space-y-2 border ${
                            isDark
                              ? "bg-[#13151D] border-white/[0.08]"
                              : "bg-gradient-to-br from-[#FFFBEB] via-white to-[#FFF7ED] border-[#F59E0B]/25 shadow-[0_10px_24px_-16px_rgba(245,158,11,0.22)]"
                          }`}
                        >
                          <p
                            className={`text-[12.5px] leading-[1.7] ${
                              isDark ? "text-[#E4E8F0]" : "text-[#1E222E]"
                            }`}
                          >
                            “{activeQuote.quote}”
                          </p>
                          <div className="flex items-center justify-between gap-2 text-[10.5px]">
                            <span
                              className={`truncate ${
                                isDark ? "text-[#B8A582]" : "text-[#B45309]"
                              }`}
                            >
                              —— {activeQuote.author}
                            </span>
                            <button
                              type="button"
                              disabled={rotatingQuote}
                              onClick={() => void handleRotateQuote()}
                              className={`shrink-0 transition disabled:opacity-45 ${
                                isDark
                                  ? "text-white/45 hover:text-white"
                                  : "text-[#747C8C] hover:text-[#0E1016]"
                              }`}
                            >
                              {rotatingQuote ? "生成中..." : "换一句"}
                            </button>
                          </div>
                        </div>
                      )}
                    </section>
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
                    onReplayTour={() => setTourMode("welcome")}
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
              <Drawer.Overlay className="fixed inset-0 z-50 bg-black/55 backdrop-blur-md" />
              <Drawer.Content className="fixed bottom-4 inset-x-0 mx-auto z-50 w-[calc(100%-24px)] max-w-[386px] max-h-[82dvh] rounded-ios-xl aurora-drawer light-adapt outline-none flex flex-col overflow-hidden">
                <div className="pt-3 pb-2 shrink-0 flex justify-center">
                  <div className={`w-9 h-1 rounded-full ${isDark ? "bg-white/20" : "bg-black/15"}`} />
                </div>

                {activeBriefing && (
                  <div className="overflow-y-auto px-5 pb-6 pt-1 space-y-4 no-scrollbar">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-white/55">
                        <span className="px-1.5 py-0.5 rounded-md text-[9.5px] font-medium bg-[#3B82F6]/20 text-[#93C5FD]">
                          {isGlobalBriefing(activeBriefing) ? "国外" : "国内"}
                        </span>
                        {cleanCategoryLabel(activeBriefing.category_label, activeBriefing.urgency)}
                      </span>
                      <button
                        type="button"
                        onClick={() => setActiveBriefingId(null)}
                        className="w-7 h-7 rounded-full bg-white/10 flex items-center justify-center text-white/60 hover:text-white"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="space-y-1">
                      <Drawer.Title className="text-[16px] font-semibold leading-[1.38] text-white">
                        {activeBriefing.title}
                      </Drawer.Title>
                      <Drawer.Description className="text-[11px] text-white/45">
                        {cleanSourceLabel(activeBriefing.source_name)}
                      </Drawer.Description>
                    </div>

                    <p className="text-[12.5px] leading-[1.75] text-white/75">
                      {sanitizeBrandCopy(activeBriefing.fact_summary)}
                    </p>

                    <div className="rounded-ios-lg bg-white/[0.05] border border-white/10 p-3.5 space-y-1">
                      <div className="text-[10.5px] font-semibold text-[#93C5FD]">知界研判</div>
                      <p className="text-[12px] leading-[1.68] text-white/75">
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

                    <div className="pt-2 border-t border-white/10 flex flex-wrap items-center justify-between gap-2">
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
                              : "bg-white/10 text-white/75"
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
                              ? "bg-[#FB7185] text-white"
                              : "bg-white/10 text-white/60"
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

          {/* 专属领域「宝典与博主」深空玻璃悬浮抽屉 */}
          {state && (
            <Drawer.Root open={showPlaybookDrawer} onOpenChange={setShowPlaybookDrawer}>
              <Drawer.Portal>
                <Drawer.Overlay className="fixed inset-0 z-50 bg-black/55 backdrop-blur-md" />
                <Drawer.Content className="fixed bottom-4 inset-x-0 mx-auto z-50 w-[calc(100%-24px)] max-w-[386px] max-h-[84dvh] rounded-ios-xl aurora-drawer light-adapt outline-none flex flex-col overflow-hidden">
                  <div className="pt-3 pb-2 shrink-0 flex justify-center">
                    <div className={`w-9 h-1 rounded-full ${isDark ? "bg-white/20" : "bg-black/15"}`} />
                  </div>

                  <div className="px-5 pb-3 flex items-center justify-between gap-2 shrink-0 border-b border-white/10">
                    <div className="min-w-0">
                      <Drawer.Title className="text-[15px] font-semibold text-white truncate">
                        {state.user.sub_focus || state.user.profession || "专属"} · 宝典与博主
                      </Drawer.Title>
                      <Drawer.Description className="text-[10.5px] text-white/45">
                        {state.dossier_meta?.is_live_ai ? (
                          <span className="inline-flex items-center gap-1 text-[#6EE7B7] font-mono text-[9.5px] font-medium">
                            <span className="w-1.5 h-1.5 rounded-full bg-[#34D399]" />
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
                      className="w-7 h-7 rounded-full bg-white/10 flex items-center justify-center text-white/60 hover:text-white shrink-0"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="overflow-y-auto px-5 py-4 space-y-5 no-scrollbar">
                    {state.recommended_creators && state.recommended_creators.length > 0 && (
                      <section className="space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <h3 className="text-[12.5px] font-semibold text-white inline-flex items-center gap-1.5">
                            <Globe className="w-3.5 h-3.5 text-[#60A5FA]" />
                            国内外平台与博主
                          </h3>
                          <button
                            type="button"
                            disabled={refreshingDrawerCreators || replacingDrawerCreatorIdx !== null}
                            onClick={() => void handleRefreshDrawerCreators()}
                            className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-white/10 hover:bg-white/15 border border-white/10 text-[10px] font-medium text-[#93C5FD] transition tactile-press disabled:opacity-50"
                          >
                            <RefreshCw
                              className={`w-2.5 h-2.5 ${refreshingDrawerCreators ? "animate-spin" : ""}`}
                            />
                            <span>{refreshingDrawerCreators ? "查找中..." : "换一批"}</span>
                          </button>
                        </div>
                        <div className="space-y-2">
                          {state.recommended_creators.map((c, idx) => {
                            const isSwapping = replacingDrawerCreatorIdx === idx;
                            return (
                              <div
                                key={`${c.name}-${idx}`}
                                className="rounded-ios-md bg-white/[0.05] border border-white/[0.08] p-3 space-y-1 transition"
                              >
                                <div className="flex items-center justify-between gap-2">
                                  <a
                                    href={c.url}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="flex items-center gap-1.5 min-w-0 flex-1"
                                  >
                                    <span
                                      className={`px-1.5 py-0.5 rounded text-[8.5px] font-medium shrink-0 ${
                                        c.region === "global"
                                          ? "bg-[#3B82F6]/25 text-[#93C5FD]"
                                          : "bg-[#34D399]/20 text-[#6EE7B7]"
                                      }`}
                                    >
                                      {c.region === "global" ? "国外" : "国内"}
                                    </span>
                                    <span className="px-1.5 py-0.5 rounded bg-white/10 text-[9px] font-medium text-white/80 shrink-0">
                                      {c.platform}
                                    </span>
                                    <span className="text-[11.5px] font-semibold text-white truncate">
                                      {c.name}
                                    </span>
                                  </a>
                                  <div className="flex items-center gap-1.5 shrink-0">
                                    <button
                                      type="button"
                                      disabled={refreshingDrawerCreators || replacingDrawerCreatorIdx !== null}
                                      onClick={() => void handleRefreshDrawerCreators(idx)}
                                      className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-white/10 hover:bg-white/15 text-[9px] text-white/75 transition tactile-press disabled:opacity-50"
                                    >
                                      <RefreshCw
                                        className={`w-2.5 h-2.5 ${isSwapping ? "animate-spin" : ""}`}
                                      />
                                      <span>{isSwapping ? "查找" : "更换"}</span>
                                    </button>
                                    <a
                                      href={c.url}
                                      target="_blank"
                                      rel="noreferrer"
                                      aria-label={`打开 ${c.name}`}
                                      className="text-white/40 hover:text-white transition"
                                    >
                                      <ExternalLink className="w-3.5 h-3.5" />
                                    </a>
                                  </div>
                                </div>
                                <a href={c.url} target="_blank" rel="noreferrer" className="block space-y-0.5">
                                  <div className="text-[10.5px] font-medium text-[#93C5FD]">
                                    {c.specialty}
                                  </div>
                                  <div className="text-[10px] text-white/60 leading-relaxed">
                                    {c.why_trust}
                                  </div>
                                </a>
                              </div>
                            );
                          })}
                        </div>
                      </section>
                    )}

                    {state.practical_advice?.length > 0 && (
                      <section className="space-y-2">
                        <h3 className="text-[12.5px] font-semibold text-white inline-flex items-center gap-1.5">
                          <Lightbulb className="w-3.5 h-3.5 text-[#FBBF24]" />
                          实战与避坑建议
                        </h3>
                        <div className="space-y-2">
                          {state.practical_advice.map((adv, idx) => (
                            <div
                              key={adv.title + idx}
                              className="rounded-ios-md bg-white/[0.05] border border-white/[0.08] p-3 space-y-1"
                            >
                              <div className="flex items-center gap-1.5">
                                <span className="px-1.5 py-0.5 rounded-md bg-[#FBBF24]/20 text-[#FDE68A] text-[9.5px] font-medium shrink-0">
                                  {adv.tag}
                                </span>
                                <span className="text-[12px] font-semibold text-white">
                                  {adv.title}
                                </span>
                              </div>
                              <p className="text-[11px] leading-[1.6] text-white/65">{adv.detail}</p>
                            </div>
                          ))}
                        </div>
                      </section>
                    )}

                    {state.past_papers?.length > 0 && (
                      <section className="space-y-2">
                        <h3 className="text-[12.5px] font-semibold text-white inline-flex items-center gap-1.5">
                          <BookOpen className="w-3.5 h-3.5 text-[#60A5FA]" />
                          官方样卷与资料
                        </h3>
                        <div className="space-y-2">
                          {state.past_papers.map((paper) => (
                            <a
                              key={paper.url + paper.title}
                              href={paper.url}
                              target="_blank"
                              rel="noreferrer"
                              className="flex items-start justify-between gap-2.5 rounded-ios-md bg-white/[0.05] border border-white/[0.08] px-3 py-2.5 hover:bg-white/[0.09] transition"
                            >
                              <div className="min-w-0 space-y-0.5">
                                <div className="flex items-center gap-1.5">
                                  <span
                                    className={`px-1.5 py-0.5 rounded text-[8.5px] font-medium ${
                                      paper.region === "global"
                                        ? "bg-[#3B82F6]/25 text-[#93C5FD]"
                                        : "bg-[#34D399]/20 text-[#6EE7B7]"
                                    }`}
                                  >
                                    {paper.region === "global" ? "国际" : "国内"}
                                  </span>
                                  <span className="text-[11.5px] font-semibold text-white truncate">
                                    {paper.title}
                                  </span>
                                </div>
                                <p className="text-[10.5px] text-white/55 leading-relaxed">{paper.desc}</p>
                              </div>
                              <ExternalLink className="w-3.5 h-3.5 text-white/40 shrink-0 mt-0.5" />
                            </a>
                          ))}
                        </div>
                      </section>
                    )}

                    {state.popular_apps?.length > 0 && (
                      <section className="space-y-2">
                        <h3 className="text-[12.5px] font-semibold text-white inline-flex items-center gap-1.5">
                          <Smartphone className="w-3.5 h-3.5 text-[#34D399]" />
                          高口碑软件排行
                        </h3>
                        <div className="space-y-2">
                          {state.popular_apps.map((app, idx) => (
                            <a
                              key={app.name + idx}
                              href={app.url}
                              target="_blank"
                              rel="noreferrer"
                              className="block rounded-ios-md bg-white/[0.05] border border-white/[0.08] p-3 space-y-1.5 hover:bg-white/[0.09] transition"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <div className="flex items-center gap-1.5 min-w-0">
                                  <span className="w-4 h-4 rounded-full bg-[#3B82F6] text-white font-mono text-[9.5px] font-semibold flex items-center justify-center shrink-0">
                                    {idx + 1}
                                  </span>
                                  <span className="text-[12px] font-semibold text-white truncate">
                                    {app.name}
                                  </span>
                                </div>
                                <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-white/10 text-[#FDE68A] text-[9.5px] font-medium shrink-0">
                                  <Award className="w-2.5 h-2.5" />
                                  {app.users_scale}
                                </span>
                              </div>
                              <div className="text-[10.5px] text-white/55">{app.best_for}</div>
                              <div className="text-[10.5px] leading-[1.55] text-white/75">
                                <span className="font-semibold text-white">用法：</span>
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

          {/* 初次进入软件迎宾状态 + 刘看山 4 步交互式新手教学 */}
          <OnboardingTour
            mode={tourMode}
            onEnterApp={handleEnterApp}
            onFinishTour={handleFinishTour}
            onNavigateTab={setTab}
            onSwitchGlobeMode={setDialMode}
          />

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
