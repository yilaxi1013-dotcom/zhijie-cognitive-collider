"use client";

import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  ArrowRight,
  Award,
  BookOpen,
  Check,
  Compass,
  Cpu,
  ExternalLink,
  Flame,
  Globe,
  History,
  Lightbulb,
  Plus,
  RefreshCw,
  Scale,
  ShieldAlert,
  Smartphone,
  Sparkles,
  X,
  Zap,
} from "lucide-react";
import type { BlueprintDraft, CoachTone, SavedBlueprintRecord } from "@/lib/types";
import { SpotlightCard, TactileGlowIntensityControl } from "./MotionPrimitives";
import { useAppTheme } from "./ThemeContext";

const PERSONA_PRESETS = [
  {
    tag: "服装搭配·国内外",
    text: "我想系统提升服装搭配和日常审美，请区分国内平台（知乎/B站/小红书）和国外平台（YouTube/Pinterest/Instagram），给我推荐高口碑不恰饭的国内外博主、穿搭工具软件、避坑建议与每周练习计划。",
  },
  {
    tag: "环球路径·海外机会",
    text: "我想了解中国大陆护照合法可申的海外工作、打工度假（澳洲462/新西兰WHS）、德国机会卡和数字游民路径，请帮我核验官方政策硬门槛、资金与语言要求、防黑中介警示和往年回本经验。",
  },
  {
    tag: "学英语·宝藏博主",
    text: "我想系统学好英语口语和听力，请区分国内外平台给我推荐最靠谱的英语博主（B站/知乎 vs YouTube/Podcast）、大学生使用最多的软件排行、历年真题和避开哑巴英语的实战建议。",
  },
  {
    tag: "大湾区 AI 开发",
    text: "我是粤港澳大湾区独立开发者，正在打造 AI Agent 产品并参加知乎黑客松 S3，请结合知乎高赞实战经验与海外 Hacker News / GitHub / YouTube 原版博主，给我避坑建议、热门开发工具排行和每周推进计划。",
  },
  {
    tag: "法语 DELF B2",
    text: "我准备冲刺法语 DELF B2 考试，每天投入 1-2 小时，请结合知乎法语高赞亲历者经验与法国官方一手资料，给我国内外法语博主推荐、提分避坑建议、历年真题入口和热门学习软件排行。",
  },
  {
    tag: "考研 408",
    text: "我是计算机大三学生，准备考 408 考研，请帮我对照知乎高赞上岸复盘与研招网/MIT 公开课等国内外权威资料，给出反共识避坑建议、往年真题、热门复习软件排行与分阶段计划。",
  },
  {
    tag: "雅思 7.5",
    text: "我在备考雅思 A 类学术目标 7.5 分，请结合知乎高分亲历者避坑经验与剑桥/YouTube 原版雅思博主，给出官方样题、热门备考软件排行和听说读写周计划。",
  },
  {
    tag: "10K 精英赛 PB",
    text: "我热爱中长跑竞速，准备冲击 10 公里精英赛刷新 PB，请彻底区分短跑与全马！结合知乎跑圈实测与海外配速科学，给我推国内外跑步博主、10K 赛事日历、主流跑步软件对比与间歇计划。",
  },
];

const SCHEDULE_SLOTS = ["07:30", "08:00", "12:30", "21:00"];

const TONE_OPTIONS: Array<{ id: CoachTone; title: string }> = [
  { id: "calm_strategist", title: "冷静军师" },
  { id: "sharp_coach", title: "犀利督学" },
  { id: "warm_ally", title: "克制伙伴" },
];

type NewsScope = "dual" | "domestic" | "global";
type StudyIntensity = "light" | "standard" | "sprint";
type DossierTab = "guide" | "plan" | "radar";

const NEWS_SCOPE_OPTIONS: Array<{ id: NewsScope; label: string }> = [
  { id: "dual", label: "国内+国际双轨" },
  { id: "domestic", label: "侧重国内" },
  { id: "global", label: "侧重国际" },
];

const INTENSITY_OPTIONS: Array<{ id: StudyIntensity; label: string }> = [
  { id: "light", label: "轻量 30m" },
  { id: "standard", label: "标准 1-2h" },
  { id: "sprint", label: "冲刺 3h+" },
];

function getAdviceTagStyle(_tag: string): string {
  return "bg-[#3B82F6]/20 text-[#93C5FD] border border-[#60A5FA]/25";
}

function RegionPill({ region }: { region?: "domestic" | "global" }) {
  const isGlobal = region === "global";
  return (
    <span
      className={`px-1.5 py-0.5 rounded-md text-[9px] font-medium shrink-0 border ${
        isGlobal
          ? "bg-[#3B82F6]/20 text-[#93C5FD] border-[#60A5FA]/30"
          : "bg-[#34D399]/15 text-[#6EE7B7] border-[#34D399]/25"
      }`}
    >
      {isGlobal ? "国外" : "国内"}
    </span>
  );
}

export function BlueprintWizard({
  initialRawInput,
  savedBlueprints = [],
  autoTriggerPrompt,
  onAutoTriggerConsumed,
  onboardingDone,
  aiModelLabel,
  isRealLlm,
  onOpenAiSettings,
  onAnalyzingChange,
  onAnalyzed,
  onJumpToPlans,
  onConfirmed,
  onToast,
}: {
  initialRawInput?: string;
  savedBlueprints?: SavedBlueprintRecord[];
  autoTriggerPrompt?: string;
  onAutoTriggerConsumed?: () => void;
  onboardingDone: boolean;
  aiModelLabel?: string;
  isRealLlm?: boolean;
  onOpenAiSettings?: () => void;
  onAnalyzingChange?: (analyzing: boolean) => void;
  onAnalyzed?: () => Promise<void>;
  onJumpToPlans?: () => void;
  onConfirmed: () => Promise<void>;
  onToast: (msg: string) => void;
}) {
  const { isDark } = useAppTheme();
  const [rawInput, setRawInput] = useState(initialRawInput || "");
  const [newsScope, setNewsScope] = useState<NewsScope>("dual");
  const [intensity, setIntensity] = useState<StudyIntensity>("standard");
  const [dossierTab, setDossierTab] = useState<DossierTab>("guide");
  const [analyzing, setAnalyzing] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [blueprint, setBlueprint] = useState<BlueprintDraft | null>(
    savedBlueprints[0]?.blueprint ?? null
  );
  const [activeSavedId, setActiveSavedId] = useState<string>(savedBlueprints[0]?.id ?? "");
  const [newNoise, setNewNoise] = useState("");
  const [newRadarTitle, setNewRadarTitle] = useState("");
  const [refreshingCreators, setRefreshingCreators] = useState(false);
  const [replacingCreatorIdx, setReplacingCreatorIdx] = useState<number | null>(null);
  const [seenCreatorNames, setSeenCreatorNames] = useState<string[]>([]);

  // 刷新或首次加载数据后，自动恢复最近一次已保存的方案，确保方案绝不丢失
  useEffect(() => {
    if (!blueprint && savedBlueprints.length > 0) {
      setBlueprint(savedBlueprints[0].blueprint);
      setActiveSavedId(savedBlueprints[0].id);
      if (!rawInput && savedBlueprints[0].raw_input) {
        setRawInput(savedBlueprints[0].raw_input);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [savedBlueprints]);

  useEffect(() => {
    const prompt = autoTriggerPrompt?.trim();
    if (!prompt) return;
    setRawInput(prompt);
    onAutoTriggerConsumed?.();
    void handleAnalyze(prompt);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoTriggerPrompt]);

  const handleAnalyze = async (overrideText?: string) => {
    if (analyzing) {
      onToast("当前已有方案正在后台生成，切页不会中断，请稍候");
      return;
    }
    const baseText = (overrideText ?? rawInput).trim();
    if (baseText.length < 4) {
      onToast("请先用一句大白话交代你的目标或细分领域");
      return;
    }
    const scopeLabel = NEWS_SCOPE_OPTIONS.find((x) => x.id === newsScope)?.label || "国内+国际双轨";
    const intensityLabel = INTENSITY_OPTIONS.find((x) => x.id === intensity)?.label || "标准 1-2h";
    const enrichedPrompt = `${baseText}\n（定制偏好：资讯视野=${scopeLabel}；每日投入=${intensityLabel}）`;

    setAnalyzing(true);
    onAnalyzingChange?.(true);
    try {
      const res = await fetch("/api/blueprint/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ raw_input: enrichedPrompt }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        onToast(data.error || "解析失败，请稍后重试");
        return;
      }
      const bp = data.blueprint as BlueprintDraft;
      setBlueprint(bp);
      setSeenCreatorNames((bp.recommended_creators || []).map((c) => c.name));
      if (data.saved_blueprint?.id) {
        setActiveSavedId(String(data.saved_blueprint.id));
      }
      setDossierTab("guide");
      await onAnalyzed?.();
      onToast(
        bp.is_live_ai
          ? `方案已生成并自动保存（${bp.ai_provider} · 联网 ${bp.live_sources_count ?? 0} 源），已同步至「计划」`
          : "方案已生成并自动保存，已同步至「历史方案」与「计划」"
      );
    } catch {
      onToast("网络连接异常，请重试");
    } finally {
      setAnalyzing(false);
      onAnalyzingChange?.(false);
    }
  };

  const handleRefreshCreators = async (replaceIdx?: number) => {
    if (!blueprint || refreshingCreators || replacingCreatorIdx !== null) return;
    const isSingle = typeof replaceIdx === "number";
    const currentList = blueprint.recommended_creators || [];
    const exclude = Array.from(
      new Set([...seenCreatorNames, ...currentList.map((c) => c.name)])
    );

    if (isSingle) setReplacingCreatorIdx(replaceIdx);
    else setRefreshingCreators(true);

    try {
      const res = await fetch("/api/blueprint/refresh-creators", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          topic: rawInput.trim() || blueprint.sub_focus || blueprint.profession,
          domain_track: blueprint.domain_track,
          scope: newsScope,
          exclude_names: exclude,
          replace_index: isSingle ? replaceIdx : undefined,
          preferred_region: isSingle ? currentList[replaceIdx]?.region : undefined,
          saved_blueprint_id: activeSavedId || undefined,
          current_creators: currentList,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok || !Array.isArray(data.creators)) {
        onToast(data.error || "重新查找博主失败，请稍后重试");
        return;
      }
      const nextCreators = data.creators;
      setBlueprint((prev) => (prev ? { ...prev, recommended_creators: nextCreators } : prev));
      setSeenCreatorNames((prev) =>
        Array.from(
          new Set([...prev, ...currentList.map((c) => c.name), ...nextCreators.map((c: { name: string }) => c.name)])
        )
      );
      await onAnalyzed?.();
      onToast(
        isSingle && data.replaced_creator?.name
          ? `已更换为新博主：${data.replaced_creator.name}`
          : `已重新查找 ${nextCreators.length} 位新博主`
      );
    } catch {
      onToast("网络波动，重新查找博主失败");
    } finally {
      setRefreshingCreators(false);
      setReplacingCreatorIdx(null);
    }
  };

  const handleDeleteSaved = async (id: string) => {
    try {
      const res = await fetch(`/api/blueprint/analyze?id=${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      if (!res.ok) return;
      const remaining = savedBlueprints.filter((item) => item.id !== id);
      if (activeSavedId === id) {
        const next = remaining[0] ?? null;
        setBlueprint(next ? next.blueprint : null);
        setActiveSavedId(next ? next.id : "");
      }
      onToast("已移除该历史方案");
      await onAnalyzed?.();
    } catch {
      onToast("移除失败，请重试");
    }
  };

  const handleConfirm = async () => {
    if (!blueprint) return;
    setConfirming(true);
    try {
      const res = await fetch("/api/blueprint/confirm", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ raw_input: rawInput, blueprint }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        onToast(data.error || "保存方案失败");
        return;
      }
      onToast(`知界引擎已上岗：拦截 ${data.noise_filtered} 条噪音并沉淀首张认知对撞卡`);
      await onConfirmed();
    } catch {
      onToast("确认失败，请重试");
    } finally {
      setConfirming(false);
    }
  };

  const domesticResCount =
    blueprint?.recommended_resources?.filter((r) => r.region !== "global").length ?? 0;
  const globalResCount =
    blueprint?.recommended_resources?.filter((r) => r.region === "global").length ?? 0;

  return (
    <div className="space-y-5 light-adapt">
      {/* 极简无废话顶栏 */}
      <div className="flex items-center justify-between gap-2 pt-0.5">
        <h1 className="text-[22px] font-bold leading-tight tracking-[-0.03em] text-white">
          探索
        </h1>
        {onOpenAiSettings && (
          <button
            type="button"
            onClick={onOpenAiSettings}
            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full crystal-orb font-mono text-[10px] text-white/80 hover:text-white tactile-press"
          >
            <Cpu className={`w-3 h-3 shrink-0 ${isDark ? "text-[#8EB3A4]" : "text-[#059669]"}`} />
            <span className="max-w-[130px] truncate">
              {isRealLlm ? "云端引擎" : "配置模型"}
            </span>
          </button>
        )}
      </div>

      {/* 横滑场景胶囊 */}
      <div className="flex gap-2 overflow-x-auto no-scrollbar -mx-5 px-5 pb-1">
        {PERSONA_PRESETS.map((p) => (
          <button
            key={p.tag}
            type="button"
            onClick={() => {
              setRawInput(p.text);
              void handleAnalyze(p.text);
            }}
            className="shrink-0 px-3.5 py-1.5 rounded-full crystal-orb text-[11.5px] font-medium text-white/85 transition tactile-press"
          >
            {p.tag}
          </button>
        ))}
      </div>

      {/* 磨砂玻璃输入卡 + 物理调光强度控台 */}
      <div className="crystal-card rounded-[24px] p-4 space-y-3">
        <textarea
          value={rawInput}
          onChange={(e) => setRawInput(e.target.value)}
          rows={3}
          placeholder="输入想探索的方向（如：服装搭配国内外博主 / 英语口语 / 雅思 / 考研）..."
          className="w-full resize-none bg-transparent text-[12.5px] leading-[1.65] text-white placeholder:text-white/40 focus:outline-none no-scrollbar"
        />

        {/* 视野切换胶囊 */}
        <div className="flex items-center justify-between gap-2 pt-2 border-t border-white/[0.08]">
          <span className="text-[10.5px] font-medium text-white/55 inline-flex items-center gap-1 shrink-0">
            <Globe className="w-3 h-3 text-[#60A5FA]" />
            视野
          </span>
          <div className="flex items-center gap-1">
            {NEWS_SCOPE_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setNewsScope(opt.id)}
                className={`px-2.5 py-1 rounded-full text-[10px] font-medium transition tactile-press ${
                  newsScope === opt.id
                    ? "bg-white text-[#06070A] font-bold shadow-sm"
                    : "bg-white/[0.07] border border-white/[0.06] text-white/60 hover:text-white"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* 触控发光灯柱强度档位控制 */}
        <TactileGlowIntensityControl value={intensity} onChange={setIntensity} />

        <button
          type="button"
          disabled={analyzing}
          onClick={() => void handleAnalyze()}
          className={`w-full py-2.5 rounded-full text-[13px] font-bold tactile-press flex items-center justify-center gap-1.5 disabled:opacity-60 keep-dark ${
            isDark
              ? "bg-[#E4E7EE] text-[#090B10]"
              : "bg-gradient-to-r from-[#7CEFB7] via-[#5BD99E] to-[#3AC286] text-[#06070A] shadow-[0_12px_26px_-8px_rgba(91,217,158,0.55)]"
          }`}
        >
          <Sparkles className={`w-3.5 h-3.5 ${analyzing ? "animate-spin" : ""}`} />
          <span>
            {analyzing
              ? isRealLlm
                ? "正在联网检索 + AI 实时分析..."
                : "正在生成专属方案..."
              : "生成国内外方案与博主"}
          </span>
        </button>

        {analyzing && (
          <div className="rounded-ios-md bg-[#3B82F6]/15 border border-[#60A5FA]/30 px-3 py-2 text-[10.5px] leading-[1.6] text-white/85 flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-[#60A5FA] animate-ping shrink-0" />
            <span>
              正在并行检索国内 / 海外一手资料，由{" "}
              <span className="font-mono font-semibold text-[#93C5FD]">{aiModelLabel || "云端 AI 引擎"}</span>{" "}
              推理中（切换页面不会中断，完成后自动保存至方案库与「计划」）...
            </span>
          </div>
        )}
      </div>

      {/* 已保存历史方案库（随时切换回看，刷新/切页绝不丢失） */}
      {savedBlueprints.length > 0 && (
        <div className="space-y-2">
          <div className="flex items-center justify-between px-0.5">
            <span className="text-[11.5px] font-semibold text-white">
              已保存方案（{savedBlueprints.length}）
            </span>
            {onJumpToPlans && (
              <button
                type="button"
                onClick={onJumpToPlans}
                className="text-[11px] text-[#60A5FA] hover:text-[#93C5FD] transition"
              >
                去「计划」查看进度 →
              </button>
            )}
          </div>
          <div className="flex gap-2 overflow-x-auto no-scrollbar -mx-5 px-5 pb-0.5">
            {savedBlueprints.map((item) => {
              const isSelected = activeSavedId === item.id;
              const label = (item.blueprint.sub_focus || item.blueprint.profession || "专属方案").slice(
                0,
                16
              );
              return (
                <div
                  key={item.id}
                  className={`shrink-0 inline-flex items-center gap-1.5 pl-3 pr-2 py-1.5 rounded-full text-[11px] font-medium transition ${
                    isSelected
                      ? "apple-white-cta"
                      : "crystal-orb text-white/75 hover:text-white"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      setBlueprint(item.blueprint);
                      setActiveSavedId(item.id);
                      if (item.raw_input) setRawInput(item.raw_input);
                      setDossierTab("guide");
                    }}
                    className="truncate max-w-[140px]"
                  >
                    {label}
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleDeleteSaved(item.id)}
                    aria-label="删除该历史方案"
                    className={`w-4 h-4 rounded-full flex items-center justify-center transition ${
                      isSelected
                        ? "text-white/70 hover:text-white hover:bg-white/20"
                        : "text-white/45 hover:text-[#FB7185] hover:bg-white/10"
                    }`}
                  >
                    <X className="w-2.5 h-2.5" />
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 方案审阅（深空三段弹簧切换） */}
      {blueprint && (
        <div className="space-y-4 app-sheet">
          {/* 曜黑光学专属方案总览卡 */}
          <SpotlightCard
            spotlightColor="rgba(96, 165, 250, 0.18)"
            className="rounded-ios-lg obsidian-glass p-4 space-y-2.5 text-white obsidian-sheen"
          >
            <div className="relative z-10 flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 min-w-0">
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9.5px] font-mono font-medium shrink-0 bg-white/[0.12] text-white/90 border border-white/15">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#34D399] shadow-[0_0_6px_#34D399]" />
                  {blueprint.is_live_ai ? `AI · ${blueprint.ai_provider}` : "云端方案"}
                </span>
                {typeof blueprint.live_sources_count === "number" &&
                  blueprint.live_sources_count > 0 && (
                    <span className="text-[9.5px] font-mono text-white/60 whitespace-nowrap shrink-0">
                      联网 {blueprint.live_sources_count} 源
                    </span>
                  )}
              </div>
              <input
                value={blueprint.nickname}
                onChange={(e) => setBlueprint({ ...blueprint, nickname: e.target.value })}
                aria-label="专属呼号"
                className="w-20 text-right bg-white/10 border border-white/15 rounded-full px-2 py-0.5 text-[10.5px] text-white focus:outline-none shrink-0"
              />
            </div>
            <div className="space-y-0.5">
              <div className="text-[10.5px] text-white/55 font-medium truncate">
                {blueprint.sub_focus ? blueprint.sub_focus : "专属蓝图"}
              </div>
              <div className="text-[15.5px] font-semibold tracking-[-0.02em] text-white">
                {blueprint.profession}
              </div>
            </div>
            <p className="text-[11.5px] leading-[1.6] text-white/70">{blueprint.ai_rationale}</p>

            {/* 方案信息密度总览 */}
            <div className="grid grid-cols-4 gap-1.5 pt-1">
              <div className="rounded-xl bg-white/[0.08] border border-white/10 px-2 py-1.5 text-center">
                <div className="font-mono text-[13px] font-semibold text-white">
                  {blueprint.recommended_creators?.length ?? blueprint.practical_advice?.length ?? 0}
                </div>
                <div className="text-[9.5px] text-white/55">
                  {blueprint.recommended_creators?.length ? "宝藏博主" : "避坑建议"}
                </div>
              </div>
              <div className="rounded-xl bg-white/[0.08] border border-white/10 px-2 py-1.5 text-center">
                <div className="font-mono text-[13px] font-semibold text-white">
                  {blueprint.practical_advice?.length ?? 0}
                </div>
                <div className="text-[9.5px] text-white/55">实战建议</div>
              </div>
              <div className="rounded-xl bg-white/[0.08] border border-white/10 px-2 py-1.5 text-center">
                <div className="font-mono text-[13px] font-semibold text-white">
                  {blueprint.popular_apps?.length ?? 0}
                </div>
                <div className="text-[9.5px] text-white/55">口碑软件</div>
              </div>
              <div className="rounded-xl bg-white/[0.08] border border-white/10 px-2 py-1.5 text-center">
                <div className="font-mono text-[13px] font-semibold text-white">
                  {blueprint.recommended_resources?.length ?? 0}
                </div>
                <div className="text-[9.5px] text-white/55">权威入口</div>
              </div>
            </div>
          </SpotlightCard>

          {/* 3 段式 Apple 弹簧滑块导航条 */}
          <div className="relative p-1 rounded-full bg-white/[0.07] border border-white/10 grid grid-cols-3">
            {[
              { id: "guide" as const, label: "博主与工具" },
              { id: "plan" as const, label: "官网与计划" },
              { id: "radar" as const, label: "雷达与偏好" },
            ].map((seg) => (
              <button
                key={seg.id}
                type="button"
                onClick={() => setDossierTab(seg.id)}
                className={`relative z-10 py-1.5 rounded-full text-[11.5px] transition-colors ${
                  dossierTab === seg.id
                    ? "text-[#090B12] font-semibold"
                    : "text-white/60 hover:text-white"
                }`}
              >
                {dossierTab === seg.id && (
                  <motion.span
                    layoutId="blueprintDossierPill"
                    transition={{ type: "spring", stiffness: 460, damping: 34 }}
                    className="absolute inset-0 rounded-full bg-white shadow-sm -z-10"
                  />
                )}
                {seg.label}
              </button>
            ))}
          </div>

          {/* ================= 子页 1：观点对撞 + 国内外博主 + 实战建议 + 真题 + 热门软件 ================= */}
          {dossierTab === "guide" && (
            <div className="space-y-4 app-sheet">
              {/* 0. 国内外宝藏平台与博主（支持「换一批」与单卡「更换」重新查找新博主） */}
              {blueprint.recommended_creators && blueprint.recommended_creators.length > 0 && (
                <section className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-[13.5px] font-semibold text-white inline-flex items-center gap-1.5">
                      <Globe className="w-3.5 h-3.5 text-[#60A5FA]" />
                      国内外平台与博主
                    </h2>
                    <button
                      type="button"
                      disabled={refreshingCreators || replacingCreatorIdx !== null}
                      onClick={() => void handleRefreshCreators()}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/[0.08] hover:bg-white/[0.14] border border-white/[0.12] text-[10.5px] font-medium text-[#93C5FD] transition tactile-press disabled:opacity-50"
                    >
                      <RefreshCw
                        className={`w-3 h-3 ${refreshingCreators ? "animate-spin" : ""}`}
                      />
                      <span>{refreshingCreators ? "查找中..." : "换一批"}</span>
                    </button>
                  </div>
                  <div className="space-y-2">
                    {blueprint.recommended_creators.map((c, idx) => {
                      const isSwapping = replacingCreatorIdx === idx;
                      return (
                        <div
                          key={`${c.name}-${idx}`}
                          className="rounded-ios-md crystal-card p-3.5 space-y-1.5 transition"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <a
                              href={c.url}
                              target="_blank"
                              rel="noreferrer"
                              className="flex items-center gap-1.5 min-w-0 flex-1 group"
                            >
                              <RegionPill region={c.region} />
                              <span className="px-1.5 py-0.5 rounded-md bg-white/10 text-white/80 font-medium text-[9.5px] shrink-0">
                                {c.platform}
                              </span>
                              <span className="text-[12.5px] font-semibold text-white truncate group-hover:underline">
                                {c.name}
                              </span>
                            </a>
                            <div className="flex items-center gap-1.5 shrink-0">
                              <button
                                type="button"
                                disabled={refreshingCreators || replacingCreatorIdx !== null}
                                onClick={() => void handleRefreshCreators(idx)}
                                className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full bg-white/[0.08] hover:bg-white/15 border border-white/10 text-[9.5px] font-medium text-white/75 transition tactile-press disabled:opacity-50"
                                title="更换此博主并查找新的推荐"
                              >
                                <RefreshCw
                                  className={`w-2.5 h-2.5 ${isSwapping ? "animate-spin" : ""}`}
                                />
                                <span>{isSwapping ? "查找中" : "更换"}</span>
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
                          <a
                            href={c.url}
                            target="_blank"
                            rel="noreferrer"
                            className="block space-y-1"
                          >
                            <div className="text-[11px] font-medium text-[#93C5FD]">
                              {c.specialty}
                            </div>
                            <p className="text-[10.5px] leading-[1.58] text-white/60">
                              {c.why_trust}
                            </p>
                          </a>
                        </div>
                      );
                    })}
                  </div>
                </section>
              )}

              {/* 1. 三方认知对撞 · 避坑先看 */}
              {blueprint.viewpoint_collision && (
                <section className="space-y-2">
                  <div className="flex items-center justify-between">
                    <h2 className="text-[13.5px] font-semibold text-white inline-flex items-center gap-1.5">
                      <Zap className="w-3.5 h-3.5 text-[#FB7185]" />
                      三方认知对撞
                    </h2>
                    <span className="text-[10px] text-white/45">
                      主流 × 反共识 × 海外
                    </span>
                  </div>
                  <div className="crystal-card rounded-ios-lg p-3.5 space-y-2">
                    <div className="rounded-ios-md bg-[#3B82F6]/15 border border-[#60A5FA]/25 px-3 py-2.5 space-y-0.5">
                      <div className="text-[10px] font-semibold text-[#93C5FD] inline-flex items-center gap-1">
                        <Scale className="w-3 h-3 text-[#60A5FA]" /> 主流共识
                      </div>
                      <p className="text-[11.5px] leading-[1.6] text-white/85">
                        {blueprint.viewpoint_collision.mainstream}
                      </p>
                    </div>
                    <div className="rounded-ios-md bg-[#FB7185]/15 border border-[#FB7185]/30 px-3 py-2.5 space-y-0.5">
                      <div className="text-[10px] font-semibold text-[#FDA4AF] inline-flex items-center gap-1">
                        <Flame className="w-3 h-3 text-[#FB7185]" /> 亲历者反共识避坑
                      </div>
                      <p className="text-[11.5px] leading-[1.6] text-white/90">
                        {blueprint.viewpoint_collision.contrarian}
                      </p>
                    </div>
                    <div className="rounded-ios-md bg-[#34D399]/15 border border-[#34D399]/25 px-3 py-2.5 space-y-0.5">
                      <div className="text-[10px] font-semibold text-[#6EE7B7] inline-flex items-center gap-1">
                        <Globe className="w-3 h-3 text-[#34D399]" /> 国际一手对照
                      </div>
                      <p className="text-[11.5px] leading-[1.6] text-white/85">
                        {blueprint.viewpoint_collision.global_gap}
                      </p>
                    </div>
                  </div>
                </section>
              )}

              {/* 2. 实战避坑建议 */}
              {blueprint.practical_advice && blueprint.practical_advice.length > 0 && (
                <section className="space-y-2">
                  <div className="flex items-center justify-between">
                    <h2 className="text-[13.5px] font-semibold text-white inline-flex items-center gap-1.5">
                      <Lightbulb className="w-3.5 h-3.5 text-[#FBBF24]" />
                      实战与避坑建议
                    </h2>
                    <span className="text-[10.5px] text-white/45">直击重点</span>
                  </div>
                  <div className="space-y-2">
                    {blueprint.practical_advice.map((adv, idx) => (
                      <div
                        key={adv.title + idx}
                        className="crystal-card rounded-ios-lg p-3.5 space-y-1.5"
                      >
                        <div className="flex items-center gap-1.5">
                          <span
                            className={`px-1.5 py-0.5 rounded-md text-[9.5px] font-medium shrink-0 ${getAdviceTagStyle(
                              adv.tag
                            )}`}
                          >
                            {adv.tag}
                          </span>
                          <span className="text-[12.5px] font-semibold text-white leading-snug">
                            {adv.title}
                          </span>
                        </div>
                        <p className="text-[11px] leading-[1.65] text-white/65">{adv.detail}</p>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {/* 2.5 最新政策、国标与硬性门槛（官方溯源 + 防骗警示） */}
              {blueprint.policy_rules && blueprint.policy_rules.length > 0 && (
                <section className="space-y-2">
                  <div className="flex items-center justify-between">
                    <h2 className="text-[13.5px] font-semibold text-white inline-flex items-center gap-1.5">
                      <ShieldAlert className="w-3.5 h-3.5 text-[#60A5FA]" />
                      政策规范与硬门槛
                    </h2>
                    <span className="font-mono text-[10px] text-white/45">官方溯源</span>
                  </div>
                  <div className="space-y-2">
                    {blueprint.policy_rules.map((rule, idx) => {
                      const isWarning = /警示|防骗|暂不适用|红线|⚠️/.test(
                        `${rule.badge} ${rule.title}`
                      );
                      return (
                        <a
                          key={rule.title + idx}
                          href={rule.url}
                          target="_blank"
                          rel="noreferrer"
                          className="block rounded-ios-lg crystal-card p-3.5 space-y-2 transition tactile-press"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex items-center flex-wrap gap-1.5 min-w-0">
                              <RegionPill region={rule.region} />
                              <span
                                className={`px-1.5 py-0.5 rounded-md text-[9.5px] font-semibold border shrink-0 ${
                                  isWarning
                                    ? "bg-[#FB7185]/20 text-[#FDA4AF] border-[#FB7185]/35"
                                    : "bg-[#3B82F6]/20 text-[#93C5FD] border-[#60A5FA]/30"
                                }`}
                              >
                                {rule.badge}
                              </span>
                            </div>
                            <ExternalLink className="w-3.5 h-3.5 text-white/40 shrink-0 mt-0.5" />
                          </div>
                          <div className="text-[12.5px] font-semibold text-white leading-snug">
                            {rule.title}
                          </div>
                          <div className="rounded-ios-sm bg-white/[0.06] border border-white/[0.08] px-2.5 py-1.5 text-[10.5px] font-medium text-[#93C5FD] leading-snug">
                            硬条件：{rule.threshold}
                          </div>
                          <p className="text-[11px] leading-[1.62] text-white/65">{rule.detail}</p>
                        </a>
                      );
                    })}
                  </div>
                </section>
              )}

              {/* 2.8 往年亲历经验、ROI 账本与避坑复盘 */}
              {blueprint.past_experiences && blueprint.past_experiences.length > 0 && (
                <section className="space-y-2">
                  <div className="flex items-center justify-between">
                    <h2 className="text-[13.5px] font-semibold text-white inline-flex items-center gap-1.5">
                      <History className="w-3.5 h-3.5 text-[#34D399]" />
                      往年亲历经验与复盘
                    </h2>
                    <span className="text-[10.5px] text-white/45">过来人真话</span>
                  </div>
                  <div className="space-y-2">
                    {blueprint.past_experiences.map((exp, idx) => (
                      <div
                        key={exp.title + idx}
                        className="crystal-card rounded-ios-lg p-3.5 space-y-2"
                      >
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="px-1.5 py-0.5 rounded-md bg-[#34D399]/15 border border-[#34D399]/25 text-[#6EE7B7] text-[9.5px] font-medium shrink-0">
                            {exp.year_tag}
                          </span>
                          <span className="text-[12.5px] font-semibold text-white leading-snug">
                            {exp.title}
                          </span>
                        </div>
                        <p className="text-[11px] leading-[1.65] text-white/70">{exp.takeaway}</p>
                        {exp.pitfall_warning && (
                          <div className="rounded-ios-sm bg-[#FB7185]/10 border border-[#FB7185]/25 px-2.5 py-1.5 text-[10.5px] leading-[1.58] text-[#FDA4AF]">
                            <span className="font-semibold">避坑提醒：</span>
                            {exp.pitfall_warning}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {/* 3. 往年真题 / 权威资料与标准库直达（按赛道自动区分名称，穿搭/生活不再误标“官方样卷”） */}
              {blueprint.past_papers && blueprint.past_papers.length > 0 && (
                <section className="space-y-2">
                  <div className="flex items-center justify-between">
                    <h2 className="text-[13.5px] font-semibold text-white inline-flex items-center gap-1.5">
                      <BookOpen className="w-3.5 h-3.5 text-[#34D399]" />
                      {["kaoyan_408", "kaoyan_general", "ielts", "toefl", "cet46", "kaogong"].includes(
                        blueprint.domain_track || ""
                      )
                        ? "官方样卷与真题"
                        : "权威资料与标准库"}
                    </h2>
                    <span className="font-mono text-[10px] text-white/45">
                      核验直达
                    </span>
                  </div>
                  <div className="space-y-2">
                    {blueprint.past_papers.map((paper) => (
                      <a
                        key={paper.url + paper.title}
                        href={paper.url}
                        target="_blank"
                        rel="noreferrer"
                        className="flex items-start justify-between gap-2.5 rounded-ios-md crystal-card px-3.5 py-3 transition tactile-press"
                      >
                        <div className="min-w-0 space-y-1">
                          <div className="flex items-center flex-wrap gap-1.5">
                            <RegionPill region={paper.region} />
                            <span className="px-1.5 py-0.5 rounded-md bg-white/10 text-white/75 text-[9.5px] font-medium">
                              {paper.badge}
                            </span>
                          </div>
                          <div className="text-[12px] font-semibold text-white leading-snug">
                            {paper.title}
                          </div>
                          <p className="text-[10.5px] text-white/55 leading-relaxed">
                            {paper.desc}
                          </p>
                        </div>
                        <ExternalLink className="w-3.5 h-3.5 text-white/40 shrink-0 mt-1" />
                      </a>
                    ))}
                  </div>
                </section>
              )}

              {/* 4. 高口碑工具与软件排行 */}
              {blueprint.popular_apps && blueprint.popular_apps.length > 0 && (
                <section className="space-y-2">
                  <div className="flex items-center justify-between">
                    <h2 className="text-[13.5px] font-semibold text-white inline-flex items-center gap-1.5">
                      <Smartphone className="w-3.5 h-3.5 text-[#60A5FA]" />
                      高口碑工具与软件
                    </h2>
                    <span className="text-[10.5px] text-white/45">按真实口碑排序</span>
                  </div>
                  <div className="space-y-2.5">
                    {blueprint.popular_apps.map((app, idx) => (
                      <a
                        key={app.name + idx}
                        href={app.url}
                        target="_blank"
                        rel="noreferrer"
                        className="block rounded-ios-lg crystal-card p-3.5 space-y-2 transition tactile-press"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="w-5 h-5 rounded-full bg-gradient-to-br from-[#60A5FA] to-[#4F46E5] text-white font-mono text-[10px] font-semibold flex items-center justify-center shrink-0">
                              {idx + 1}
                            </span>
                            <span className="text-[12.5px] font-semibold text-white truncate">
                              {app.name}
                            </span>
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            <RegionPill region={app.region} />
                            <ExternalLink className="w-3 h-3 text-white/40" />
                          </div>
                        </div>

                        <div className="flex items-center flex-wrap gap-1.5">
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#FBBF24]/15 border border-[#FBBF24]/25 text-[#FDE68A] text-[10px] font-medium">
                            <Award className="w-2.5 h-2.5" />
                            {app.users_scale}
                          </span>
                          <span className="text-[10.5px] text-white/60">{app.best_for}</span>
                        </div>

                        <div className="rounded-ios-sm bg-white/[0.06] border border-white/[0.08] px-2.5 py-2 text-[10.5px] leading-[1.6] text-white/70">
                          <span className="font-semibold text-white">用法建议：</span>
                          {app.tip}
                        </div>
                      </a>
                    ))}
                  </div>
                </section>
              )}
            </div>
          )}

          {/* ================= 子页 2：国内外权威官网直达 + 阶段化计划路线 ================= */}
          {dossierTab === "plan" && (
            <div className="space-y-4 app-sheet">
              {blueprint.recommended_resources && blueprint.recommended_resources.length > 0 && (
                <section className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-[13.5px] font-semibold text-white">
                      国内外权威官网
                    </h2>
                    <span className="font-mono text-[10px] text-white/45">
                      国内 {domesticResCount} · 国际 {globalResCount}
                    </span>
                  </div>
                  <div className="space-y-2">
                    {blueprint.recommended_resources.map((res) => (
                      <a
                        key={res.url}
                        href={res.url}
                        target="_blank"
                        rel="noreferrer"
                        className="flex items-center justify-between gap-2.5 rounded-ios-md crystal-card px-3.5 py-2.5 transition tactile-press"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <RegionPill region={res.region} />
                            <span className="text-[12px] font-semibold text-white truncate">
                              {res.title}
                            </span>
                            <span className="px-1.5 py-0.5 rounded-md bg-white/10 text-white/75 text-[9.5px] font-medium shrink-0">
                              {res.badge}
                            </span>
                          </div>
                          <p className="text-[10.5px] text-white/55 truncate mt-0.5">{res.desc}</p>
                        </div>
                        <ExternalLink className="w-3.5 h-3.5 text-white/40 shrink-0" />
                      </a>
                    ))}
                  </div>
                </section>
              )}

              {blueprint.weekly_plan && blueprint.weekly_plan.length > 0 && (
                <section className="space-y-2">
                  <div className="flex items-center justify-between">
                    <h2 className="text-[13.5px] font-semibold text-white">阶段化计划</h2>
                    <span className="px-2 py-0.5 rounded-full bg-[#34D399]/15 border border-[#34D399]/25 text-[10px] font-medium text-[#6EE7B7]">
                      {INTENSITY_OPTIONS.find((x) => x.id === intensity)?.label}
                    </span>
                  </div>
                  <div className="crystal-card rounded-ios-lg p-3.5 divide-y divide-white/[0.08]">
                    {blueprint.weekly_plan.map((wp) => (
                      <div key={wp.phase} className="py-2.5 first:pt-0 last:pb-0 space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[12px] font-semibold text-white">{wp.phase}</span>
                          <span className="text-[10px] text-[#93C5FD] font-medium truncate max-w-[160px]">
                            {wp.focus}
                          </span>
                        </div>
                        <div className="text-[11px] text-white/65 leading-relaxed">
                          节奏：{wp.weekly_cadence}
                        </div>
                        <div className="text-[10.5px] text-[#34D399] font-medium">
                          验收：{wp.deliverable}
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              )}
            </div>
          )}

          {/* ================= 子页 3：每日巡检雷达 + 自动拆解计划 + 噪音与送达偏好 ================= */}
          {dossierTab === "radar" && (
            <div className="space-y-4 app-sheet">
              <section className="space-y-2">
                <div className="flex items-center justify-between">
                  <h2 className="text-[13.5px] font-semibold text-white">每日巡检雷达</h2>
                  <span className="font-mono text-[11px] text-white/45">
                    {blueprint.radars.filter((r) => r.enabled).length}/{blueprint.radars.length}
                  </span>
                </div>

                <div className="crystal-card rounded-ios-lg px-3.5 divide-y divide-white/[0.08]">
                  {blueprint.radars.map((r, idx) => (
                    <div
                      key={r.id}
                      onClick={() => {
                        const next = [...blueprint.radars];
                        next[idx] = { ...r, enabled: !r.enabled };
                        setBlueprint({ ...blueprint, radars: next });
                      }}
                      className="py-3 flex items-start justify-between gap-3 cursor-pointer"
                    >
                      <div className="space-y-1 min-w-0">
                        <div
                          className={`text-[12.5px] font-medium leading-snug ${
                            r.enabled ? "text-white" : "text-white/35 line-through"
                          }`}
                        >
                          {r.title}
                        </div>
                        <p className="text-[11px] text-white/60 leading-relaxed">
                          {r.why_it_matters}
                        </p>
                        {r.target_url && (
                          <div className="font-mono text-[10px] text-white/40 truncate">
                            {r.target_url}
                          </div>
                        )}
                      </div>
                      <div
                        className={`w-9 h-5 rounded-full p-0.5 transition-colors shrink-0 mt-0.5 ${
                          r.enabled
                            ? "bg-[#3B82F6] shadow-[0_0_10px_rgba(59,130,246,0.5)]"
                            : "bg-white/15"
                        }`}
                      >
                        <div
                          className={`w-4 h-4 rounded-full bg-white shadow-sm transition-transform ${
                            r.enabled ? "translate-x-4" : "translate-x-0"
                          }`}
                        />
                      </div>
                    </div>
                  ))}
                </div>

                <div className="flex items-center gap-2 pt-1">
                  <input
                    value={newRadarTitle}
                    onChange={(e) => setNewRadarTitle(e.target.value)}
                    placeholder="补充想盯的主题..."
                    className="flex-1 rounded-full bg-white/[0.07] border border-white/10 px-3.5 py-1.5 text-[11.5px] text-white placeholder:text-white/40 focus:outline-none focus:border-[#60A5FA]/50"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const t = newRadarTitle.trim();
                      if (!t) return;
                      setBlueprint({
                        ...blueprint,
                        radars: [
                          ...blueprint.radars,
                          {
                            id: `r_custom_${Date.now()}`,
                            title: t,
                            category: "custom",
                            keywords: t.split(/\s+/).slice(0, 3),
                            why_it_matters: "自定义补充蹲点雷达",
                            frequency: "daily",
                            enabled: true,
                          },
                        ],
                      });
                      setNewRadarTitle("");
                    }}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full crystal-orb text-[11px] font-medium text-white"
                  >
                    <Plus className="w-3 h-3" /> 添加
                  </button>
                </div>
              </section>

              {blueprint.campaigns.length > 0 && (
                <section className="space-y-2">
                  <h2 className="text-[13.5px] font-semibold text-white">自动拆解计划</h2>
                  {blueprint.campaigns.map((camp, cIdx) => (
                    <div
                      key={camp.title + cIdx}
                      className="crystal-card rounded-ios-lg p-3.5 space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[12.5px] font-semibold text-white">
                          {camp.title}
                        </span>
                        <input
                          type="date"
                          value={camp.target_date}
                          onChange={(e) => {
                            const next = [...blueprint.campaigns];
                            next[cIdx] = { ...camp, target_date: e.target.value };
                            setBlueprint({ ...blueprint, campaigns: next });
                          }}
                          className="rounded-full bg-white/[0.07] border border-white/10 px-2.5 py-0.5 font-mono text-[10.5px] text-white [color-scheme:dark]"
                        />
                      </div>
                      <div className="space-y-1">
                        {camp.milestones.map((m, mIdx) => (
                          <div
                            key={m.title + mIdx}
                            className="flex items-center justify-between gap-2 text-[11px] text-white/70"
                          >
                            <span className="truncate">{m.title}</span>
                            <span className="font-mono text-white/45 shrink-0">
                              {m.due_date.slice(5)}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </section>
              )}

              <section className="space-y-4">
                <div className="space-y-2">
                  <div className="text-[12.5px] font-semibold text-white">噪音屏蔽</div>
                  <div className="flex flex-wrap gap-1.5">
                    {blueprint.noise_filters.map((nf) => (
                      <span
                        key={nf}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/[0.08] border border-white/10 text-[11px] text-white/80"
                      >
                        {nf}
                        <button
                          type="button"
                          onClick={() =>
                            setBlueprint({
                              ...blueprint,
                              noise_filters: blueprint.noise_filters.filter((x) => x !== nf),
                            })
                          }
                          className="text-white/45 hover:text-[#FB7185]"
                        >
                          <X className="w-2.5 h-2.5" />
                        </button>
                      </span>
                    ))}
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      value={newNoise}
                      onChange={(e) => setNewNoise(e.target.value)}
                      placeholder="添加屏蔽词..."
                      className="flex-1 rounded-full bg-white/[0.07] border border-white/10 px-3 py-1.5 text-[11.5px] text-white placeholder:text-white/40 focus:outline-none focus:border-[#60A5FA]/50"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const v = newNoise.trim();
                        if (!v || blueprint.noise_filters.includes(v)) return;
                        setBlueprint({ ...blueprint, noise_filters: [...blueprint.noise_filters, v] });
                        setNewNoise("");
                      }}
                      className="px-3 py-1.5 rounded-full crystal-orb text-[11px] font-medium text-white"
                    >
                      添加
                    </button>
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="text-[12.5px] font-semibold text-white">每日送达</div>
                  <div className="crystal-track rounded-full p-1 grid grid-cols-4 gap-1">
                    {SCHEDULE_SLOTS.map((slot) => (
                      <button
                        key={slot}
                        type="button"
                        onClick={() => setBlueprint({ ...blueprint, push_schedule: slot })}
                        className={`py-1.5 rounded-full font-mono text-[11.5px] transition ${
                          blueprint.push_schedule === slot
                            ? "crystal-pill-active font-semibold"
                            : "text-white/55 hover:text-white"
                        }`}
                      >
                        {slot}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="text-[12.5px] font-semibold text-white">参谋风格</div>
                  <div className="crystal-track rounded-full p-1 grid grid-cols-3 gap-1">
                    {TONE_OPTIONS.map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setBlueprint({ ...blueprint, coach_tone: t.id })}
                        className={`py-1.5 rounded-full text-[12px] transition ${
                          blueprint.coach_tone === t.id
                            ? "crystal-pill-active font-semibold"
                            : "text-white/55 hover:text-white"
                        }`}
                      >
                        {t.title}
                      </button>
                    ))}
                  </div>
                </div>
              </section>
            </div>
          )}

          {/* 底部主确认 CTA */}
          <button
            type="button"
            disabled={confirming}
            onClick={() => void handleConfirm()}
            className="w-full py-3 rounded-full apple-white-cta font-semibold text-[13.5px] tactile-press flex items-center justify-center gap-1.5 disabled:opacity-50"
          >
            <Check className="w-4 h-4 text-white" />
            <span>{confirming ? "正在初始化知界雷达..." : "确认方案并开启追踪"}</span>
            {!confirming && <ArrowRight className="w-3.5 h-3.5" />}
          </button>
        </div>
      )}
    </div>
  );
}
