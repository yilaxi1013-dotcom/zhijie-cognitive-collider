"use client";

import React, { useState } from "react";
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
  Lightbulb,
  Plus,
  Scale,
  Smartphone,
  Sparkles,
  X,
  Zap,
} from "lucide-react";
import type { BlueprintDraft, CoachTone } from "@/lib/types";
import { ObservatoryRadarArt } from "./Instruments";

const PERSONA_PRESETS = [
  {
    tag: "服装搭配·国内外",
    dot: "bg-rose-500",
    text: "我想系统提升服装搭配和日常审美，请区分国内平台（知乎/B站/小红书）和国外平台（YouTube/Pinterest/Instagram），给我推荐高口碑不恰饭的国内外博主、穿搭工具软件、避坑建议与每周练习计划。",
  },
  {
    tag: "学英语·宝藏博主",
    dot: "bg-sky-500",
    text: "我想系统学好英语口语和听力，请区分国内外平台给我推荐最靠谱的英语博主（B站/知乎 vs YouTube/Podcast）、大学生使用最多的软件排行、历年真题和避开哑巴英语的实战建议。",
  },
  {
    tag: "大湾区 AI 开发",
    dot: "bg-[#0066FF]",
    text: "我是粤港澳大湾区独立开发者，正在打造 AI Agent 产品并参加知乎黑客松 S3，请结合知乎高赞实战经验与海外 Hacker News / GitHub / YouTube 原版博主，给我避坑建议、热门开发工具排行和每周推进计划。",
  },
  {
    tag: "法语 DELF B2",
    dot: "bg-violet-500",
    text: "我准备冲刺法语 DELF B2 考试，每天投入 1-2 小时，请结合知乎法语高赞亲历者经验与法国官方一手资料，给我国内外法语博主推荐、提分避坑建议、历年真题入口和热门学习软件排行。",
  },
  {
    tag: "考研 408",
    dot: "bg-blue-600",
    text: "我是计算机大三学生，准备考 408 考研，请帮我对照知乎高赞上岸复盘与研招网/MIT 公开课等国内外权威资料，给出反共识避坑建议、往年真题、热门复习软件排行与分阶段计划。",
  },
  {
    tag: "雅思 7.5",
    dot: "bg-indigo-500",
    text: "我在备考雅思 A 类学术目标 7.5 分，请结合知乎高分亲历者避坑经验与剑桥/YouTube 原版雅思博主，给出官方样题、热门备考软件排行和听说读写周计划。",
  },
  {
    tag: "10K 精英赛 PB",
    dot: "bg-emerald-500",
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

function getAdviceTagStyle(tag: string): string {
  if (/真题|样卷|复盘/.test(tag)) return "bg-blue-50 text-blue-600 border border-blue-100";
  if (/核心|提分|配速|爆发/.test(tag)) return "bg-emerald-50 text-emerald-700 border border-emerald-100";
  if (/避坑|防伤|红线|提醒/.test(tag)) return "bg-amber-50 text-amber-700 border border-amber-100";
  return "bg-indigo-50 text-indigo-600 border border-indigo-100";
}

function RegionPill({ region }: { region?: "domestic" | "global" }) {
  const isGlobal = region === "global";
  return (
    <span
      className={`px-1.5 py-0.5 rounded-md text-[9px] font-semibold shrink-0 ${
        isGlobal
          ? "bg-indigo-50 text-indigo-600 border border-indigo-100"
          : "bg-emerald-50 text-emerald-700 border border-emerald-100"
      }`}
    >
      {isGlobal ? "国际" : "国内"}
    </span>
  );
}

export function BlueprintWizard({
  initialRawInput,
  onboardingDone,
  aiModelLabel,
  isRealLlm,
  onOpenAiSettings,
  onConfirmed,
  onToast,
}: {
  initialRawInput?: string;
  onboardingDone: boolean;
  aiModelLabel?: string;
  isRealLlm?: boolean;
  onOpenAiSettings?: () => void;
  onConfirmed: () => Promise<void>;
  onToast: (msg: string) => void;
}) {
  const [rawInput, setRawInput] = useState(initialRawInput || "");
  const [newsScope, setNewsScope] = useState<NewsScope>("dual");
  const [intensity, setIntensity] = useState<StudyIntensity>("standard");
  const [dossierTab, setDossierTab] = useState<DossierTab>("guide");
  const [analyzing, setAnalyzing] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [blueprint, setBlueprint] = useState<BlueprintDraft | null>(null);
  const [newNoise, setNewNoise] = useState("");
  const [newRadarTitle, setNewRadarTitle] = useState("");

  const handleAnalyze = async (overrideText?: string) => {
    const baseText = (overrideText ?? rawInput).trim();
    if (baseText.length < 4) {
      onToast("请先用一句大白话交代你的目标或细分领域");
      return;
    }
    const scopeLabel = NEWS_SCOPE_OPTIONS.find((x) => x.id === newsScope)?.label || "国内+国际双轨";
    const intensityLabel = INTENSITY_OPTIONS.find((x) => x.id === intensity)?.label || "标准 1-2h";
    const enrichedPrompt = `${baseText}\n（定制偏好：资讯视野=${scopeLabel}；每日投入=${intensityLabel}）`;

    setAnalyzing(true);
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
      setBlueprint(data.blueprint as BlueprintDraft);
      setDossierTab("guide");
      const bp = data.blueprint as BlueprintDraft;
      onToast(
        bp.is_live_ai
          ? `真 AI 实时分析完成（${bp.ai_provider} · 联网 ${bp.live_sources_count ?? 0} 源）`
          : "方案已生成（离线兜底模式，可在顶部切换实时大模型）"
      );
    } catch {
      onToast("网络连接异常，请重试");
    } finally {
      setAnalyzing(false);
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
    <div className="space-y-5">
      {/* 极简轻盈引导头 */}
      <div className="flex items-center justify-between gap-3 pt-0.5">
        <div className="space-y-0.5 flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <span className="text-[11px] text-slate-400">全维深度定制</span>
            {onOpenAiSettings && (
              <button
                type="button"
                onClick={onOpenAiSettings}
                className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/95 border border-slate-200/80 font-mono text-[9.5px] text-slate-700 hover:text-[#0F172A] tactile-press shadow-sm"
              >
                <span
                  className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                    isRealLlm ? "bg-emerald-500 animate-pulse" : "bg-amber-400"
                  }`}
                />
                <Cpu className="w-2.5 h-2.5 text-[#2563EB] shrink-0" />
                <span className="max-w-[148px] truncate">
                  {isRealLlm
                    ? `真AI · ${aiModelLabel || "实时引擎"}`
                    : "接真AI · 点此配置"}
                </span>
              </button>
            )}
          </div>
          <h1 className="text-[19.5px] font-semibold leading-tight tracking-[-0.02em] text-[#0F172A]">
            {onboardingDone ? "重新校准你的知界雷达" : "告诉知界你在探索什么"}
          </h1>
          <p className="text-[11.5px] leading-[1.55] text-slate-500">
            融合知乎亲历者反共识避坑 × 国际一手信源，实时配齐真题、软件与周计划。
          </p>
        </div>
        <div className="w-16 h-16 shrink-0">
          <ObservatoryRadarArt />
        </div>
      </div>

      {/* 细分场景横滑胶囊（带清脆宝石色圆点） */}
      <div className="flex gap-2 overflow-x-auto no-scrollbar -mx-5 px-5 pb-1">
        {PERSONA_PRESETS.map((p) => (
          <button
            key={p.tag}
            type="button"
            onClick={() => {
              setRawInput(p.text);
              void handleAnalyze(p.text);
            }}
            className="shrink-0 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full crystal-orb text-[11.5px] font-medium text-[#0F172A] hover:bg-white tactile-press"
          >
            <span className={`w-1.5 h-1.5 rounded-full ${p.dot}`} />
            <span>{p.tag}</span>
          </button>
        ))}
      </div>

      {/* 纯白水晶输入卡 + 资讯视野 & 每日投入精细选项 */}
      <div className="crystal-card rounded-[24px] p-4 space-y-3">
        <textarea
          value={rawInput}
          onChange={(e) => setRawInput(e.target.value)}
          rows={4}
          placeholder="例如：我要冲英语六级 CET-6 或雅思 7.5，想要实战建议、历年真题、高口碑学习软件和国内外双轨资讯；或我想备战 10 公里精英赛..."
          className="w-full resize-none bg-transparent text-[12.5px] leading-[1.68] text-[#0F172A] placeholder:text-slate-400 focus:outline-none no-scrollbar"
        />

        {/* 精细定制参数条 */}
        <div className="pt-2 border-t border-slate-900/[0.06] space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10.5px] font-medium text-slate-500 inline-flex items-center gap-1 shrink-0">
              <Globe className="w-3 h-3 text-[#2563EB]" />
              资讯视野
            </span>
            <div className="flex items-center gap-1">
              {NEWS_SCOPE_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setNewsScope(opt.id)}
                  className={`px-2 py-0.5 rounded-full text-[10px] font-medium transition tactile-press ${
                    newsScope === opt.id
                      ? "bg-[#111318] text-white"
                      : "bg-slate-100 text-slate-500 hover:text-[#0F172A]"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between gap-2">
            <span className="text-[10.5px] font-medium text-slate-500 inline-flex items-center gap-1 shrink-0">
              <Compass className="w-3 h-3 text-emerald-600" />
              每日投入
            </span>
            <div className="flex items-center gap-1">
              {INTENSITY_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setIntensity(opt.id)}
                  className={`px-2 py-0.5 rounded-full text-[10px] font-medium transition tactile-press ${
                    intensity === opt.id
                      ? "bg-[#111318] text-white"
                      : "bg-slate-100 text-slate-500 hover:text-[#0F172A]"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <button
          type="button"
          disabled={analyzing}
          onClick={() => void handleAnalyze()}
          className="w-full py-2.5 rounded-full apple-white-cta text-[13px] font-semibold tactile-press flex items-center justify-center gap-1.5 disabled:opacity-60"
        >
          <Sparkles className={`w-3.5 h-3.5 text-amber-300 ${analyzing ? "animate-spin" : ""}`} />
          <span>
            {analyzing
              ? isRealLlm
                ? "正在联网检索 + 真 AI 实时深度分析..."
                : "正在生成全维定制方案..."
              : "实时联网 + AI 深度生成方案"}
          </span>
        </button>

        {analyzing && (
          <div className="rounded-[14px] bg-blue-50/80 border border-blue-100 px-3 py-2 text-[10.5px] leading-[1.6] text-blue-700 flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-blue-500 animate-ping shrink-0" />
            <span>
              正在并行抓取国内/国际实时资料，并由{" "}
              <span className="font-mono font-semibold">{aiModelLabel || "实时大模型"}</span>{" "}
              针对你的目标逐项推理（约 10–25 秒），请稍候...
            </span>
          </div>
        )}
      </div>

      {/* 方案审阅（深度丰富：实战宝典 / 官网计划 / 雷达设置 三段清晰切页） */}
      {blueprint && (
        <div className="space-y-4 app-sheet">
          {/* 曜黑专属方案总览卡 */}
          <div className="rounded-[24px] bg-gradient-to-br from-[#191D26] via-[#12151C] to-[#0B0D12] p-4 space-y-2.5 text-white shadow-[0_18px_36px_-14px_rgba(15,23,42,0.35)]">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 min-w-0">
                <span
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9.5px] font-mono font-semibold shrink-0 ${
                    blueprint.is_live_ai
                      ? "bg-emerald-400/20 text-emerald-300 border border-emerald-400/30"
                      : "bg-amber-400/20 text-amber-300 border border-amber-400/30"
                  }`}
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      blueprint.is_live_ai ? "bg-emerald-400" : "bg-amber-400"
                    }`}
                  />
                  {blueprint.is_live_ai ? `真AI · ${blueprint.ai_provider}` : "离线兜底"}
                </span>
                {typeof blueprint.live_sources_count === "number" &&
                  blueprint.live_sources_count > 0 && (
                    <span className="text-[9.5px] font-mono text-sky-300 whitespace-nowrap shrink-0">
                      联网{blueprint.live_sources_count}源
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
              <div className="text-[11px] text-amber-300 font-medium truncate">
                {blueprint.sub_focus ? `细分子项 · ${blueprint.sub_focus}` : "专属蓝图待确认"}
              </div>
              <div className="text-[15px] font-semibold text-white">
                {blueprint.profession} · 全维精准版
              </div>
            </div>
            <p className="text-[11.5px] leading-[1.6] text-white/70">{blueprint.ai_rationale}</p>

            {/* 方案信息密度总览徽章条 */}
            <div className="grid grid-cols-4 gap-1.5 pt-1">
              <div className="rounded-xl bg-white/[0.07] border border-white/10 px-2 py-1.5 text-center">
                <div className="font-mono text-[13px] font-semibold text-amber-300">
                  {blueprint.practical_advice?.length ?? 0}
                </div>
                <div className="text-[9.5px] text-white/60">实战建议</div>
              </div>
              <div className="rounded-xl bg-white/[0.07] border border-white/10 px-2 py-1.5 text-center">
                <div className="font-mono text-[13px] font-semibold text-sky-300">
                  {blueprint.past_papers?.length ?? 0}
                </div>
                <div className="text-[9.5px] text-white/60">往年真题</div>
              </div>
              <div className="rounded-xl bg-white/[0.07] border border-white/10 px-2 py-1.5 text-center">
                <div className="font-mono text-[13px] font-semibold text-emerald-300">
                  {blueprint.popular_apps?.length ?? 0}
                </div>
                <div className="text-[9.5px] text-white/60">热门软件</div>
              </div>
              <div className="rounded-xl bg-white/[0.07] border border-white/10 px-2 py-1.5 text-center">
                <div className="font-mono text-[13px] font-semibold text-white">
                  {blueprint.recommended_resources?.length ?? 0}
                </div>
                <div className="text-[9.5px] text-white/60">权威官网</div>
              </div>
            </div>
          </div>

          {/* 3 段式水晶切页导航条 */}
          <div className="crystal-track rounded-full p-1 grid grid-cols-3 gap-1">
            {[
              { id: "guide" as const, label: "真题与软件" },
              { id: "plan" as const, label: "官网与计划" },
              { id: "radar" as const, label: "雷达与偏好" },
            ].map((seg) => (
              <button
                key={seg.id}
                type="button"
                onClick={() => setDossierTab(seg.id)}
                className={`py-1.5 rounded-full text-[11.5px] transition tactile-press ${
                  dossierTab === seg.id
                    ? "crystal-pill-active text-[#0F172A] font-semibold"
                    : "text-slate-500 hover:text-[#0F172A]"
                }`}
              >
                {seg.label}
              </button>
            ))}
          </div>

          {/* ================= 子页 1：观点对撞 + 实战建议 + 往年真题 + 主流高口碑软件排行 ================= */}
          {dossierTab === "guide" && (
            <div className="space-y-4 app-sheet">
              {/* 0. 知乎反共识 × 国际信息差 观点对撞速览 */}
              {blueprint.viewpoint_collision && (
                <section className="space-y-2">
                  <div className="flex items-center justify-between">
                    <h2 className="text-[13.5px] font-semibold text-[#0F172A] inline-flex items-center gap-1.5">
                      <Zap className="w-3.5 h-3.5 text-[#0066FF]" />
                      三方认知对撞 · 避坑先看
                    </h2>
                    <span className="text-[10px] font-medium text-[#0066FF]">
                      知乎实证 × 国际对照
                    </span>
                  </div>
                  <div className="crystal-card rounded-[20px] p-3.5 space-y-2.5">
                    <div className="rounded-[14px] bg-blue-50/75 border border-blue-100 px-3 py-2 space-y-0.5">
                      <div className="text-[10px] font-semibold text-[#0066FF] inline-flex items-center gap-1">
                        <Scale className="w-3 h-3" /> 主流共识
                      </div>
                      <p className="text-[11px] leading-[1.6] text-slate-700">
                        {blueprint.viewpoint_collision.mainstream}
                      </p>
                    </div>
                    <div className="rounded-[14px] bg-amber-50/85 border border-amber-200/70 px-3 py-2 space-y-0.5">
                      <div className="text-[10px] font-semibold text-amber-700 inline-flex items-center gap-1">
                        <Flame className="w-3 h-3" /> 知乎亲历者反共识避坑
                      </div>
                      <p className="text-[11px] leading-[1.6] text-slate-800">
                        {blueprint.viewpoint_collision.contrarian}
                      </p>
                    </div>
                    <div className="rounded-[14px] bg-emerald-50/75 border border-emerald-200/70 px-3 py-2 space-y-0.5">
                      <div className="text-[10px] font-semibold text-emerald-700 inline-flex items-center gap-1">
                        <Globe className="w-3 h-3" /> 国际一手信息差
                      </div>
                      <p className="text-[11px] leading-[1.6] text-slate-700">
                        {blueprint.viewpoint_collision.global_gap}
                      </p>
                    </div>
                  </div>
                </section>
              )}

              {/* 1. 实战方法论与避坑建议 */}
              {blueprint.practical_advice && blueprint.practical_advice.length > 0 && (
                <section className="space-y-2">
                  <div className="flex items-center justify-between">
                    <h2 className="text-[13.5px] font-semibold text-[#0F172A] inline-flex items-center gap-1.5">
                      <Lightbulb className="w-3.5 h-3.5 text-amber-500" />
                      实战提分 / 训练建议
                    </h2>
                    <span className="text-[10.5px] text-slate-400">零废话避坑指南</span>
                  </div>
                  <div className="space-y-2">
                    {blueprint.practical_advice.map((adv, idx) => (
                      <div
                        key={adv.title + idx}
                        className="crystal-card rounded-[20px] p-3.5 space-y-1.5"
                      >
                        <div className="flex items-center gap-1.5">
                          <span
                            className={`px-1.5 py-0.5 rounded-md text-[9.5px] font-semibold shrink-0 ${getAdviceTagStyle(
                              adv.tag
                            )}`}
                          >
                            {adv.tag}
                          </span>
                          <span className="text-[12.5px] font-semibold text-[#0F172A] leading-snug">
                            {adv.title}
                          </span>
                        </div>
                        <p className="text-[11px] leading-[1.65] text-slate-600">{adv.detail}</p>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {/* 1.5 国内外平台 & 高口碑宝藏博主推荐（区分国内知乎/B站/小红书 vs 国外 YouTube/Pinterest/Instagram） */}
              {blueprint.recommended_creators && blueprint.recommended_creators.length > 0 && (
                <section className="space-y-2">
                  <div className="flex items-center justify-between">
                    <h2 className="text-[13.5px] font-semibold text-[#0F172A] inline-flex items-center gap-1.5">
                      <Globe className="w-3.5 h-3.5 text-[#0066FF]" />
                      国内外宝藏平台与博主
                    </h2>
                    <span className="text-[10px] text-slate-400">国内 × 海外原版直达</span>
                  </div>
                  <div className="space-y-2">
                    {blueprint.recommended_creators.map((c, idx) => (
                      <a
                        key={c.name + idx}
                        href={c.url}
                        target="_blank"
                        rel="noreferrer"
                        className="block rounded-[18px] crystal-card p-3 space-y-1.5 hover:shadow-md transition tactile-press"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <RegionPill region={c.region} />
                            <span className="px-1.5 py-0.5 rounded-md bg-slate-100 text-slate-700 font-semibold text-[9.5px] shrink-0">
                              {c.platform}
                            </span>
                            <span className="text-[12px] font-semibold text-[#0F172A] truncate">
                              {c.name}
                            </span>
                          </div>
                          <ExternalLink className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        </div>
                        <div className="text-[10.5px] font-medium text-[#0052CC]">
                          擅长：{c.specialty}
                        </div>
                        <p className="text-[10.5px] leading-[1.55] text-slate-600">
                          <span className="font-semibold text-slate-800">防踩坑理由：</span>
                          {c.why_trust}
                        </p>
                      </a>
                    ))}
                  </div>
                </section>
              )}

              {/* 2. 往年真题 / 官方样卷直达（100% 真实核验官网） */}
              {blueprint.past_papers && blueprint.past_papers.length > 0 && (
                <section className="space-y-2">
                  <div className="flex items-center justify-between">
                    <h2 className="text-[13.5px] font-semibold text-[#0F172A] inline-flex items-center gap-1.5">
                      <BookOpen className="w-3.5 h-3.5 text-[#2563EB]" />
                      往年真题与官方样卷
                    </h2>
                    <span className="font-mono text-[10px] text-emerald-600 font-medium">
                      官方真实链接
                    </span>
                  </div>
                  <div className="space-y-2">
                    {blueprint.past_papers.map((paper) => (
                      <a
                        key={paper.url + paper.title}
                        href={paper.url}
                        target="_blank"
                        rel="noreferrer"
                        className="flex items-start justify-between gap-2.5 rounded-[18px] crystal-card px-3.5 py-3 hover:shadow-md transition tactile-press"
                      >
                        <div className="min-w-0 space-y-1">
                          <div className="flex items-center flex-wrap gap-1.5">
                            <RegionPill region={paper.region} />
                            <span className="px-1.5 py-0.5 rounded-md bg-blue-50 text-blue-600 border border-blue-100 text-[9.5px] font-semibold">
                              {paper.badge}
                            </span>
                          </div>
                          <div className="text-[12px] font-semibold text-[#0F172A] leading-snug">
                            {paper.title}
                          </div>
                          <p className="text-[10.5px] text-slate-500 leading-relaxed">
                            {paper.desc}
                          </p>
                        </div>
                        <ExternalLink className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-1" />
                      </a>
                    ))}
                  </div>
                </section>
              )}

              {/* 3. 主流高口碑学习 / 训练软件排行（附真实使用人数规模 + 实操技巧） */}
              {blueprint.popular_apps && blueprint.popular_apps.length > 0 && (
                <section className="space-y-2">
                  <div className="flex items-center justify-between">
                    <h2 className="text-[13.5px] font-semibold text-[#0F172A] inline-flex items-center gap-1.5">
                      <Smartphone className="w-3.5 h-3.5 text-emerald-600" />
                      大家都在用的热门软件
                    </h2>
                    <span className="text-[10.5px] text-slate-400">按真实口碑排序</span>
                  </div>
                  <div className="space-y-2.5">
                    {blueprint.popular_apps.map((app, idx) => (
                      <a
                        key={app.name + idx}
                        href={app.url}
                        target="_blank"
                        rel="noreferrer"
                        className="block rounded-[20px] crystal-card p-3.5 space-y-2 hover:shadow-md transition tactile-press"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="w-5 h-5 rounded-full bg-[#111318] text-white font-mono text-[10px] font-semibold flex items-center justify-center shrink-0">
                              {idx + 1}
                            </span>
                            <span className="text-[12.5px] font-semibold text-[#0F172A] truncate">
                              {app.name}
                            </span>
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            <RegionPill region={app.region} />
                            <ExternalLink className="w-3 h-3 text-slate-400" />
                          </div>
                        </div>

                        <div className="flex items-center flex-wrap gap-1.5">
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-100 text-[10px] font-semibold">
                            <Award className="w-2.5 h-2.5" />
                            {app.users_scale}
                          </span>
                          <span className="text-[10.5px] text-slate-500">{app.best_for}</span>
                        </div>

                        <div className="rounded-[12px] bg-slate-50 border border-slate-200/70 px-2.5 py-2 text-[10.5px] leading-[1.6] text-slate-600">
                          <span className="font-semibold text-[#0F172A]">黑豹实操建议：</span>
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
              {/* 配套国内外权威官网直达 */}
              {blueprint.recommended_resources && blueprint.recommended_resources.length > 0 && (
                <section className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-[13.5px] font-semibold text-[#0F172A]">
                      国内外权威官网直达
                    </h2>
                    <span className="font-mono text-[10px] text-slate-500">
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
                        className="flex items-center justify-between gap-2.5 rounded-[18px] crystal-card px-3.5 py-2.5 hover:shadow-md transition tactile-press"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <RegionPill region={res.region} />
                            <span className="text-[12px] font-semibold text-[#0F172A] truncate">
                              {res.title}
                            </span>
                            <span className="px-1.5 py-0.5 rounded-md bg-blue-50 text-blue-600 text-[9.5px] font-semibold shrink-0">
                              {res.badge}
                            </span>
                          </div>
                          <p className="text-[10.5px] text-slate-500 truncate mt-0.5">{res.desc}</p>
                        </div>
                        <ExternalLink className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      </a>
                    ))}
                  </div>
                </section>
              )}

              {/* 分阶段训练/备考周计划 */}
              {blueprint.weekly_plan && blueprint.weekly_plan.length > 0 && (
                <section className="space-y-2">
                  <div className="flex items-center justify-between">
                    <h2 className="text-[13.5px] font-semibold text-[#0F172A]">阶段化计划路线</h2>
                    <span className="px-2 py-0.5 rounded-full bg-slate-100 text-[10px] font-medium text-slate-600">
                      {INTENSITY_OPTIONS.find((x) => x.id === intensity)?.label}
                    </span>
                  </div>
                  <div className="crystal-card rounded-[20px] p-3.5 divide-y divide-slate-900/[0.06]">
                    {blueprint.weekly_plan.map((wp) => (
                      <div key={wp.phase} className="py-2.5 first:pt-0 last:pb-0 space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[12px] font-semibold text-[#0F172A]">{wp.phase}</span>
                          <span className="text-[10px] text-[#2563EB] font-medium truncate max-w-[160px]">
                            {wp.focus}
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-600 leading-relaxed">
                          节奏：{wp.weekly_cadence}
                        </div>
                        <div className="text-[10.5px] text-emerald-600 font-medium">
                          验收：{wp.deliverable}
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              )}
            </div>
          )}

          {/* ================= 子页 3：每日巡检雷达 + 自动拆解战役 + 噪音与送达偏好 ================= */}
          {dossierTab === "radar" && (
            <div className="space-y-4 app-sheet">
              <section className="space-y-2">
                <div className="flex items-center justify-between">
                  <h2 className="text-[13.5px] font-semibold text-[#0F172A]">每日巡检雷达</h2>
                  <span className="font-mono text-[11px] text-slate-400">
                    {blueprint.radars.filter((r) => r.enabled).length}/{blueprint.radars.length}
                  </span>
                </div>

                <div className="divide-y divide-slate-900/[0.06]">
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
                          className={`text-[13px] font-medium leading-snug ${
                            r.enabled ? "text-[#0F172A]" : "text-slate-400 line-through"
                          }`}
                        >
                          {r.title}
                        </div>
                        <p className="text-[11px] text-slate-500 leading-relaxed">
                          {r.why_it_matters}
                        </p>
                        {r.target_url && (
                          <div className="font-mono text-[10px] text-[#2563EB]/80 truncate">
                            直连：{r.target_url}
                          </div>
                        )}
                      </div>
                      <div
                        className={`w-9 h-5 rounded-full p-0.5 transition-colors shrink-0 mt-0.5 ${
                          r.enabled ? "bg-[#111318]" : "bg-slate-200"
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
                    className="flex-1 rounded-full bg-white/90 border border-slate-200 px-3.5 py-1.5 text-[11.5px] text-[#0F172A] placeholder:text-slate-400 focus:outline-none"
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
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full crystal-orb text-[11px] font-medium text-[#0F172A]"
                  >
                    <Plus className="w-3 h-3" /> 添加
                  </button>
                </div>
              </section>

              {blueprint.campaigns.length > 0 && (
                <section className="space-y-2">
                  <h2 className="text-[13.5px] font-semibold text-[#0F172A]">自动拆解战役</h2>
                  {blueprint.campaigns.map((camp, cIdx) => (
                    <div
                      key={camp.title + cIdx}
                      className="crystal-card rounded-[20px] p-3.5 space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[12.5px] font-semibold text-[#0F172A]">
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
                          className="rounded-full bg-slate-100 border border-slate-200 px-2.5 py-0.5 font-mono text-[10.5px] text-[#0F172A]"
                        />
                      </div>
                      <div className="space-y-1">
                        {camp.milestones.map((m, mIdx) => (
                          <div
                            key={m.title + mIdx}
                            className="flex items-center justify-between gap-2 text-[11px] text-slate-600"
                          >
                            <span className="truncate">{m.title}</span>
                            <span className="font-mono text-slate-400 shrink-0">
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
                  <div className="text-[12.5px] font-semibold text-[#0F172A]">噪音屏蔽</div>
                  <div className="flex flex-wrap gap-1.5">
                    {blueprint.noise_filters.map((nf) => (
                      <span
                        key={nf}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/90 border border-slate-200/80 text-[11px] text-slate-700"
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
                          className="text-slate-400 hover:text-[#0F172A]"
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
                      className="flex-1 rounded-full bg-white/90 border border-slate-200 px-3 py-1.5 text-[11.5px] text-[#0F172A] placeholder:text-slate-400 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const v = newNoise.trim();
                        if (!v || blueprint.noise_filters.includes(v)) return;
                        setBlueprint({ ...blueprint, noise_filters: [...blueprint.noise_filters, v] });
                        setNewNoise("");
                      }}
                      className="px-3 py-1.5 rounded-full crystal-orb text-[11px] font-medium text-[#0F172A]"
                    >
                      添加
                    </button>
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="text-[12.5px] font-semibold text-[#0F172A]">每日送达</div>
                  <div className="crystal-track rounded-full p-1 grid grid-cols-4 gap-1">
                    {SCHEDULE_SLOTS.map((slot) => (
                      <button
                        key={slot}
                        type="button"
                        onClick={() => setBlueprint({ ...blueprint, push_schedule: slot })}
                        className={`py-1.5 rounded-full font-mono text-[11.5px] transition ${
                          blueprint.push_schedule === slot
                            ? "crystal-pill-active text-[#0F172A] font-semibold"
                            : "text-slate-500"
                        }`}
                      >
                        {slot}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="text-[12.5px] font-semibold text-[#0F172A]">参谋风格</div>
                  <div className="crystal-track rounded-full p-1 grid grid-cols-3 gap-1">
                    {TONE_OPTIONS.map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setBlueprint({ ...blueprint, coach_tone: t.id })}
                        className={`py-1.5 rounded-full text-[12px] transition ${
                          blueprint.coach_tone === t.id
                            ? "crystal-pill-active text-[#0F172A] font-semibold"
                            : "text-slate-500"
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

          {/* 底部主确认 CTA（三段切页始终可见） */}
          <button
            type="button"
            disabled={confirming}
            onClick={() => void handleConfirm()}
            className="w-full py-3 rounded-full apple-white-cta font-semibold text-[13.5px] tactile-press flex items-center justify-center gap-1.5 disabled:opacity-50"
          >
            <Check className="w-4 h-4 text-emerald-400" />
            <span>{confirming ? "正在初始化知界雷达..." : "确认方案，启动知界对撞引擎"}</span>
            {!confirming && <ArrowRight className="w-3.5 h-3.5" />}
          </button>
        </div>
      )}
    </div>
  );
}
