"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  BookOpen,
  Check,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Plus,
  Send,
  Share2,
  Sparkles,
  Target,
  Trash2,
  X,
} from "lucide-react";
import type { DomainResourceLink, StudyPlanPhase } from "@/lib/types";
import { NumberTicker, SegmentedLedBar, SpotlightCard } from "./MotionPrimitives";

export interface CampaignView {
  id: string;
  title: string;
  category: string;
  target_date: string;
  goal_summary: string;
  current_focus: string;
  stage: string;
  days_left: number;
  stage_label: string;
  strategy_hint: string;
  sub_focus?: string;
  resources?: DomainResourceLink[];
  weekly_plan?: StudyPlanPhase[];
  milestones: Array<{
    id: string;
    title: string;
    due_date: string;
    alert_level: string;
    completed: boolean;
    note: string;
  }>;
  journals: Array<{
    id: string;
    content: string;
    blocker_tag: string;
    ai_coach_reply: string;
    next_day_adjust: string;
    created_at: string;
  }>;
}

const CATEGORY_PILLS: Array<{ id: "exam" | "competition" | "job" | "project"; label: string }> = [
  { id: "exam", label: "考试" },
  { id: "competition", label: "赛事" },
  { id: "job", label: "求职" },
  { id: "project", label: "项目" },
];

function getCampBadgeStyle(_badge: string): string {
  return "bg-[#3B82F6]/20 text-[#93C5FD] border border-[#60A5FA]/25";
}

export function CampaignsPanel({
  nickname,
  profession,
  campaigns,
  onAskAiPlan,
  onRefresh,
  onUpgradeNeeded,
  onToast,
}: {
  nickname: string;
  profession: string;
  campaigns: CampaignView[];
  onAskAiPlan?: (prompt: string) => void;
  onRefresh: () => Promise<void>;
  onUpgradeNeeded: () => void;
  onToast: (msg: string) => void;
}) {
  const [selectedId, setSelectedId] = useState<string>(campaigns[0]?.id || "");
  const prevTopCampaignIdRef = useRef<string>(campaigns[0]?.id || "");
  const [journalText, setJournalText] = useState("");
  const [submittingJournal, setSubmittingJournal] = useState(false);
  const [showWeeklyPlan, setShowWeeklyPlan] = useState(false);

  const [addingCampaign, setAddingCampaign] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newCategory, setNewCategory] = useState<"exam" | "competition" | "job" | "project">("exam");
  const [newDate, setNewDate] = useState(
    new Date(Date.now() + 45 * 86400_000).toISOString().slice(0, 10)
  );
  const [addingMs, setAddingMs] = useState(false);
  const [newMsTitle, setNewMsTitle] = useState("");
  const [newMsDate, setNewMsDate] = useState(
    new Date(Date.now() + 7 * 86400_000).toISOString().slice(0, 10)
  );

  // 当有新方案/新计划自动保存进列表顶部，或当前选中的计划被移除时，自动聚焦最新计划
  useEffect(() => {
    const newestId = campaigns[0]?.id || "";
    if (!newestId) {
      if (selectedId) setSelectedId("");
      prevTopCampaignIdRef.current = "";
      return;
    }
    const stillExists = campaigns.some((c) => c.id === selectedId);
    if (!stillExists || (newestId !== prevTopCampaignIdRef.current && newestId)) {
      setSelectedId(newestId);
      prevTopCampaignIdRef.current = newestId;
    }
  }, [campaigns, selectedId]);

  const activeCamp = campaigns.find((c) => c.id === selectedId) ?? campaigns[0] ?? null;

  const handleCreateCampaign = async () => {
    if (newTitle.trim().length < 2) {
      onToast("请输入战役名称");
      return;
    }
    const res = await fetch("/api/campaigns", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: newTitle.trim(),
        category: newCategory,
        target_date: newDate,
      }),
    });
    const data = await res.json();
    if (res.status === 402) {
      onToast(data.error);
      onUpgradeNeeded();
      return;
    }
    if (!res.ok || !data.ok) {
      onToast(data.error || "创建失败");
      return;
    }
    setNewTitle("");
    setAddingCampaign(false);
    setSelectedId(data.campaign.id);
    onToast("已创建新战役并自动匹配官方资料与关键节点");
    await onRefresh();
  };

  const handleToggleMilestone = async (campaignId: string, msId: string, completed: boolean) => {
    await fetch(`/api/campaigns/${campaignId}/milestone`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ milestone_id: msId, completed }),
    });
    if (completed) {
      import("canvas-confetti")
        .then((m) =>
          m.default({
            particleCount: 36,
            spread: 52,
            origin: { y: 0.65 },
            colors: ["#34D399", "#60A5FA", "#FB7185", "#FBBF24"],
          })
        )
        .catch(() => {});
      onToast("里程碑已达成");
    }
    await onRefresh();
  };

  const handleAddMilestone = async (campaignId: string) => {
    if (!newMsTitle.trim()) return;
    const res = await fetch(`/api/campaigns/${campaignId}/milestone`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        new_title: newMsTitle.trim(),
        new_due_date: newMsDate,
        new_alert_level: "critical",
      }),
    });
    if (res.ok) {
      setNewMsTitle("");
      setAddingMs(false);
      onToast("节点已加入时间轴");
      await onRefresh();
    }
  };

  const handleDeleteCampaign = async (campaignId: string) => {
    const res = await fetch(`/api/campaigns/${campaignId}`, { method: "DELETE" });
    if (res.ok) {
      onToast("计划已移除");
      setSelectedId("");
      await onRefresh();
    }
  };

  const handleSubmitJournal = async (campaignId: string) => {
    if (journalText.trim().length < 2) {
      onToast("写一句今天的进展或卡点");
      return;
    }
    setSubmittingJournal(true);
    try {
      const res = await fetch(`/api/campaigns/${campaignId}/journal`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: journalText.trim() }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        onToast(data.error || "提交失败");
        return;
      }
      setJournalText("");
      onToast("知界已记录，明日简报将定向校准");
      await onRefresh();
    } finally {
      setSubmittingJournal(false);
    }
  };

  const exportCampaignPoster = (camp: CampaignView) => {
    const canvas = document.createElement("canvas");
    canvas.width = 900;
    canvas.height = 1200;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.fillStyle = "#F5F5F7";
    ctx.fillRect(0, 0, 900, 1200);

    ctx.fillStyle = "#141416";
    ctx.fillRect(48, 48, 804, 420);

    ctx.fillStyle = "rgba(255,255,255,0.52)";
    ctx.font = "600 18px monospace";
    ctx.fillText("ZHIJIE · 知界行动简报", 88, 110);

    ctx.fillStyle = "#FFFFFF";
    ctx.font = "600 40px sans-serif";
    ctx.fillText(camp.title.slice(0, 16), 88, 178);

    ctx.fillStyle = "rgba(255,255,255,0.62)";
    ctx.font = "500 22px sans-serif";
    ctx.fillText(`${nickname} · ${profession}`, 88, 220);

    ctx.fillStyle = "#FFFFFF";
    ctx.font = "600 88px monospace";
    ctx.fillText(`${String(camp.days_left).padStart(2, "0")}`, 88, 368);
    ctx.fillStyle = "rgba(255,255,255,0.75)";
    ctx.font = "600 28px sans-serif";
    ctx.fillText("天", 210, 364);
    ctx.fillStyle = "rgba(255,255,255,0.58)";
    ctx.font = "500 22px sans-serif";
    ctx.fillText(`终极目标 · ${camp.target_date}`, 280, 336);
    ctx.fillStyle = "#FFFFFF";
    ctx.fillText(camp.stage_label, 280, 374);

    let y = 560;
    camp.milestones.slice(0, 6).forEach((m) => {
      ctx.fillStyle = m.completed ? "#141416" : m.alert_level === "critical" ? "#52525B" : "#A1A1AA";
      ctx.beginPath();
      ctx.arc(92, y - 8, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = m.completed ? "#A1A1AA" : "#141416";
      ctx.font = "600 22px sans-serif";
      ctx.fillText(m.title.slice(0, 22), 116, y);
      ctx.fillStyle = "#71717A";
      ctx.font = "500 19px monospace";
      ctx.fillText(m.due_date, 690, y);
      y += 62;
    });

    const a = document.createElement("a");
    a.href = canvas.toDataURL("image/png");
    a.download = `zhijie_plan_${camp.target_date}.png`;
    a.click();
    onToast("极简黑白战报已保存");
  };

  const doneCount = activeCamp ? activeCamp.milestones.filter((m) => m.completed).length : 0;
  const progressPct =
    activeCamp && activeCamp.milestones.length > 0
      ? Math.round((doneCount / activeCamp.milestones.length) * 100)
      : 0;

  const stageIdx =
    activeCamp?.stage === "final_push" || activeCamp?.stage === "ended"
      ? 2
      : activeCamp?.stage === "sprint"
      ? 1
      : 0;

  return (
    <div className="space-y-5">
      {/* 深空极光顶栏 */}
      <div className="flex items-end justify-between pt-0.5">
        <div className="space-y-0.5">
          <div className="text-[11px] font-medium text-[#34D399]/85">目标倒计时与里程碑</div>
          <h1 className="text-[21px] font-semibold leading-tight tracking-[-0.025em] text-white">
            行动计划
          </h1>
        </div>
        <div className="flex items-center gap-1.5">
          {activeCamp && (
            <>
              <button
                type="button"
                onClick={() => void handleDeleteCampaign(activeCamp.id)}
                className="w-8 h-8 rounded-full crystal-orb flex items-center justify-center text-white/55 hover:text-[#FB7185] tactile-press"
                title="移除当前计划"
                aria-label="移除当前计划"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => exportCampaignPoster(activeCamp)}
                className="w-8 h-8 rounded-full crystal-orb flex items-center justify-center text-white/75 hover:text-white tactile-press"
                title="导出战报海报"
              >
                <Share2 className="w-3.5 h-3.5" />
              </button>
            </>
          )}
          <button
            type="button"
            onClick={() => setAddingCampaign((v) => !v)}
            className={`w-8 h-8 rounded-full flex items-center justify-center tactile-press ${
              addingCampaign ? "apple-white-cta" : "crystal-orb text-white"
            }`}
            aria-label="新建计划"
          >
            {addingCampaign ? <X className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      {/* 计划切换胶囊 */}
      {campaigns.length > 1 && (
        <div className="flex gap-2 overflow-x-auto no-scrollbar -mx-5 px-5 pb-0.5">
          {campaigns.map((c) => {
            const selected = activeCamp?.id === c.id;
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => setSelectedId(c.id)}
                className={`shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11.5px] font-medium tactile-press ${
                  selected ? "apple-white-cta" : "crystal-orb text-white/70 hover:text-white"
                }`}
              >
                <span className="max-w-[132px] truncate">{c.title}</span>
                <span className="font-mono text-[10.5px] opacity-80">{c.days_left}d</span>
              </button>
            );
          })}
        </div>
      )}

      {addingCampaign && (
        <div className="crystal-card rounded-ios-lg p-4 space-y-3 app-sheet">
          <div className="text-[12.5px] font-semibold text-white">
            新建目标计划
          </div>
          <input
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            placeholder="如：雅思 7.5 / 英语口语打卡 / 服装审美提升 / 考研 408"
            className="w-full rounded-full bg-white/[0.07] border border-white/10 px-3.5 py-2 text-[12px] text-white placeholder:text-white/40 focus:outline-none focus:border-[#60A5FA]/50"
          />
          <div className="crystal-track rounded-full p-1 grid grid-cols-4 gap-1">
            {CATEGORY_PILLS.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setNewCategory(cat.id)}
                className={`py-1.5 rounded-full text-[11.5px] transition ${
                  newCategory === cat.id
                    ? "crystal-pill-active font-semibold"
                    : "text-white/55 hover:text-white"
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>
          <div className="flex items-center justify-between gap-2">
            <input
              type="date"
              value={newDate}
              onChange={(e) => setNewDate(e.target.value)}
              className="rounded-full bg-white/[0.07] border border-white/10 px-3 py-1.5 font-mono text-[11.5px] text-white [color-scheme:dark]"
            />
            <button
              type="button"
              onClick={() => void handleCreateCampaign()}
              className="px-4 py-1.5 rounded-full apple-white-cta text-[12px] font-semibold tactile-press"
            >
              建档
            </button>
          </div>
        </div>
      )}

      {!activeCamp ? (
        <div className="crystal-card rounded-ios-lg p-6 text-center space-y-1.5">
          <div className="text-[14px] font-semibold text-white">尚无进行中的计划</div>
          <p className="text-[11.5px] text-white/55">点右上角 + 登记考试、学习或创作目标</p>
        </div>
      ) : (
        <>
          {/* 曜黑光学 3D 堆叠主卡 + Onero 发光 LED 进度矩阵（全面取代半圆） */}
          <div className="relative pt-4">
            <div
              className="pointer-events-none absolute top-0 left-5 right-5 h-20 rounded-ios-lg border border-white/10 bg-[#242B3E]/70"
              style={{ transform: "scale(0.98)" }}
            />
            <div className="pointer-events-none absolute top-2 left-2.5 right-2.5 h-20 rounded-ios-lg border border-white/10 bg-[#1B1F2A]/90" />

            <SpotlightCard
              spotlightColor="rgba(52, 211, 153, 0.16)"
              className="relative rounded-ios-xl p-5 obsidian-glass obsidian-sheen space-y-4 text-white"
            >
              <div className="relative z-10 flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="inline-flex items-center gap-1.5 text-[10.5px] text-white/60">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#34D399] shadow-[0_0_8px_#34D399]" />
                    <span>{activeCamp.stage_label}</span>
                  </div>
                  <h2 className="text-[15.5px] font-semibold leading-snug text-white truncate mt-0.5">
                    {activeCamp.title}
                  </h2>
                </div>
                <span className="px-2 py-0.5 rounded-full bg-white/[0.08] border border-white/10 font-mono text-[10px] text-white/70 shrink-0">
                  {activeCamp.target_date.slice(5)} 截止
                </span>
              </div>

              {/* 左侧巨幕倒计时 + 右侧精密发光圆环进度 */}
              <div className="relative z-10 flex items-center justify-between gap-3 py-1">
                <div>
                  <div className="text-[9.5px] font-mono uppercase tracking-[0.12em] text-white/45">
                    DISTANCE TO TARGET
                  </div>
                  <div className="flex items-baseline gap-1.5 mt-1">
                    <NumberTicker
                      value={activeCamp.days_left}
                      padZero
                      className="font-mono text-[44px] font-semibold leading-none tracking-[-0.04em] text-white"
                    />
                    <span className="text-[13px] font-medium text-white/60">天</span>
                  </div>
                  <div className="text-[11px] text-white/55 mt-1 font-mono">
                    节点完成 {doneCount}/{activeCamp.milestones.length} · {progressPct}%
                  </div>
                </div>

                {/* 精致 Apple Fitness 发光轨道小环 */}
                <div className="relative w-[74px] h-[74px] flex items-center justify-center shrink-0">
                  <svg viewBox="0 0 74 74" className="w-full h-full -rotate-90">
                    <defs>
                      <linearGradient id="campRingGrad" x1="0" y1="0" x2="1" y2="1">
                        <stop offset="0%" stopColor="#34D399" />
                        <stop offset="100%" stopColor="#60A5FA" />
                      </linearGradient>
                    </defs>
                    <circle
                      cx="37"
                      cy="37"
                      r="30"
                      fill="none"
                      stroke="rgba(255,255,255,0.1)"
                      strokeWidth="5.5"
                    />
                    <circle
                      cx="37"
                      cy="37"
                      r="30"
                      fill="none"
                      stroke="url(#campRingGrad)"
                      strokeWidth="5.5"
                      strokeLinecap="round"
                      strokeDasharray={2 * Math.PI * 30}
                      strokeDashoffset={
                        2 * Math.PI * 30 * (1 - Math.max(0.08, progressPct / 100))
                      }
                      style={{
                        transition: "stroke-dashoffset 0.7s cubic-bezier(0.22, 1, 0.36, 1)",
                        filter: "drop-shadow(0 0 6px rgba(52,211,153,0.55))",
                      }}
                    />
                  </svg>
                  <span className="absolute font-mono text-[13px] font-semibold text-white">
                    {progressPct}%
                  </span>
                </div>
              </div>

              {/* Onero 风格 20 格发光分段 LED 矩阵 */}
              <div className="relative z-10 space-y-2">
                <SegmentedLedBar
                  segments={20}
                  filledRatio={Math.max(0.1, progressPct / 100)}
                  secondaryRatio={Math.max(0, (1 - Math.max(0.1, progressPct / 100)) * 0.25)}
                  activeColor="bg-[#34D399] shadow-[0_0_8px_rgba(52,211,153,0.65)]"
                  secondaryColor="bg-[#60A5FA]/55"
                  inactiveColor="bg-white/10"
                  heightClass="h-2.5"
                />
                <div className="grid grid-cols-3 gap-2 pt-0.5">
                  {["蓄力期", "攻坚期", "决战期"].map((st, idx) => (
                    <div
                      key={st}
                      className={`text-[10px] ${
                        idx === stageIdx ? "text-white font-medium" : "text-white/40"
                      } ${idx === 1 ? "text-center" : idx === 2 ? "text-right" : ""}`}
                    >
                      {idx === stageIdx ? `● ${st}` : st}
                    </div>
                  ))}
                </div>
              </div>

              <div className="relative z-10 pt-3 border-t border-white/10 flex items-start gap-2 text-[11px] leading-[1.6] text-white/70">
                <Target className="w-3.5 h-3.5 text-[#34D399] shrink-0 mt-0.5" />
                <span>{activeCamp.strategy_hint}</span>
              </div>
            </SpotlightCard>
          </div>

          {/* 配套权威入口与阶段计划 */}
          {((activeCamp.resources && activeCamp.resources.length > 0) ||
            (activeCamp.weekly_plan && activeCamp.weekly_plan.length > 0)) && (
            <section className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 min-w-0">
                  <h3 className="text-[13.5px] font-semibold text-white shrink-0">官方入口与周计划</h3>
                  {activeCamp.sub_focus && (
                    <span className="text-[10px] text-white/45 truncate">
                      · {activeCamp.sub_focus}
                    </span>
                  )}
                </div>
                {onAskAiPlan && (
                  <button
                    type="button"
                    onClick={() =>
                      onAskAiPlan(
                        `围绕我的计划「${activeCamp.title}」（剩余 ${activeCamp.days_left} 天），帮我细化本周每日执行节奏与关键避坑重点`
                      )
                    }
                    className="text-[11px] font-medium text-[#60A5FA] hover:text-[#93C5FD] inline-flex items-center gap-1 shrink-0 transition"
                  >
                    <Sparkles className="w-3 h-3" /> 问 AI
                  </button>
                )}
              </div>

              {activeCamp.resources && activeCamp.resources.length > 0 && (
                <div className="flex gap-2.5 overflow-x-auto no-scrollbar -mx-5 px-5 pb-1">
                  {activeCamp.resources.map((res) => (
                    <a
                      key={res.url}
                      href={res.url}
                      target="_blank"
                      rel="noreferrer"
                      className="shrink-0 w-[166px] rounded-ios-md crystal-card px-3 py-2.5 flex flex-col justify-between gap-1.5 transition tactile-press"
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span
                          className={`px-1.5 py-0.5 rounded-md text-[9.5px] font-medium ${getCampBadgeStyle(
                            res.badge
                          )}`}
                        >
                          {res.badge}
                        </span>
                        <ExternalLink className="w-3 h-3 text-white/40 shrink-0" />
                      </div>
                      <div className="text-[11.5px] font-semibold text-white line-clamp-1">
                        {res.title}
                      </div>
                      <div className="text-[10px] text-white/50 line-clamp-1">{res.desc}</div>
                    </a>
                  ))}
                </div>
              )}

              {activeCamp.weekly_plan && activeCamp.weekly_plan.length > 0 && (
                <div className="crystal-card rounded-ios-lg overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setShowWeeklyPlan((v) => !v)}
                    className="w-full px-4 py-2.5 flex items-center justify-between text-[11.5px] text-white"
                  >
                    <span className="inline-flex items-center gap-1.5 font-semibold">
                      <BookOpen className="w-3.5 h-3.5 text-[#60A5FA]" />
                      分阶段周计划（{activeCamp.weekly_plan.length} 阶段）
                    </span>
                    {showWeeklyPlan ? (
                      <ChevronUp className="w-3.5 h-3.5 text-white/45" />
                    ) : (
                      <ChevronDown className="w-3.5 h-3.5 text-white/45" />
                    )}
                  </button>
                  {showWeeklyPlan && (
                    <div className="px-4 pb-3.5 pt-1 border-t border-white/[0.08] divide-y divide-white/[0.08] app-sheet">
                      {activeCamp.weekly_plan.map((wp) => (
                        <div key={wp.phase} className="py-2.5 first:pt-1.5 last:pb-0 space-y-1">
                          <div className="text-[11.5px] font-semibold text-white">{wp.phase}</div>
                          <div className="text-[11px] text-white/75">重点：{wp.focus}</div>
                          <div className="text-[10.5px] text-white/55">节奏：{wp.weekly_cadence}</div>
                          <div className="text-[10.5px] text-[#34D399] font-medium">
                            验收：{wp.deliverable}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </section>
          )}

          {/* 暗夜精密航线时间轴 */}
          <section className="space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="text-[13.5px] font-semibold text-white">关键里程碑</h3>
              <button
                type="button"
                onClick={() => setAddingMs((v) => !v)}
                className="text-[11px] font-medium text-[#60A5FA] hover:text-[#93C5FD] transition"
              >
                {addingMs ? "收起" : "+ 添加节点"}
              </button>
            </div>

            {addingMs && (
              <div className="flex items-center gap-1.5 pb-1 app-sheet">
                <input
                  value={newMsTitle}
                  onChange={(e) => setNewMsTitle(e.target.value)}
                  placeholder="输入截止事项..."
                  className="flex-1 min-w-0 rounded-full bg-white/[0.07] border border-white/10 px-3 py-1.5 text-[11.5px] text-white placeholder:text-white/40 focus:outline-none focus:border-[#60A5FA]/50"
                />
                <input
                  type="date"
                  value={newMsDate}
                  onChange={(e) => setNewMsDate(e.target.value)}
                  className="w-[96px] rounded-full bg-white/[0.07] border border-white/10 px-2 py-1.5 font-mono text-[10.5px] text-white [color-scheme:dark]"
                />
                <button
                  type="button"
                  onClick={() => void handleAddMilestone(activeCamp.id)}
                  className="px-3 py-1.5 rounded-full apple-white-cta text-[11px] font-semibold shrink-0"
                >
                  加入
                </button>
              </div>
            )}

            <div className="crystal-card rounded-ios-lg p-4">
              <div className="relative pl-6 space-y-4 before:content-[''] before:absolute before:left-[7px] before:top-2 before:bottom-2 before:w-[1.5px] before:bg-white/15">
                {activeCamp.milestones.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => void handleToggleMilestone(activeCamp.id, m.id, !m.completed)}
                    className="relative w-full text-left tactile-press"
                  >
                    <span
                      className={`absolute -left-6 top-0.5 w-[15px] h-[15px] rounded-full border-[1.8px] flex items-center justify-center transition ${
                        m.completed
                          ? "bg-[#34D399] border-[#34D399] text-[#090B12] shadow-[0_0_8px_rgba(52,211,153,0.55)]"
                          : m.alert_level === "critical"
                          ? "bg-[#090B12] border-[#FB7185] shadow-[0_0_8px_rgba(251,113,133,0.45)]"
                          : "bg-[#090B12] border-white/35"
                      }`}
                    >
                      {m.completed && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                    </span>

                    <div className="flex items-baseline justify-between gap-2">
                      <span
                        className={`text-[13px] font-medium leading-snug ${
                          m.completed ? "line-through text-white/35" : "text-white"
                        }`}
                      >
                        {m.title}
                      </span>
                      <span
                        className={`font-mono text-[10.5px] whitespace-nowrap shrink-0 ${
                          m.alert_level === "critical" && !m.completed
                            ? "text-[#FB7185] font-semibold"
                            : "text-white/45"
                        }`}
                      >
                        {m.due_date.slice(5)}
                      </span>
                    </div>
                    {m.note && (
                      <p className="text-[11px] text-white/55 mt-0.5 leading-relaxed">{m.note}</p>
                    )}
                  </button>
                ))}
              </div>
            </div>
          </section>

          {/* 极简 10 秒复盘 */}
          <section className="space-y-3 pt-1">
            <div className="flex items-center justify-between">
              <h3 className="text-[13.5px] font-semibold text-white">10 秒复盘</h3>
              <span className="text-[10.5px] text-white/45">自动校准明日简报</span>
            </div>

            <div className="crystal-card rounded-full pl-4 pr-1.5 py-1.5 flex items-center gap-2">
              <input
                value={journalText}
                onChange={(e) => setJournalText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") void handleSubmitJournal(activeCamp.id);
                }}
                placeholder="记一句今天进展、灵感或复习卡点..."
                className="flex-1 min-w-0 bg-transparent text-[12px] text-white placeholder:text-white/40 focus:outline-none"
              />
              <button
                type="button"
                disabled={submittingJournal}
                onClick={() => void handleSubmitJournal(activeCamp.id)}
                className="w-7 h-7 rounded-full apple-white-cta flex items-center justify-center shrink-0 tactile-press disabled:opacity-45"
                aria-label="提交复盘"
              >
                <Send className="w-3 h-3" />
              </button>
            </div>

            {activeCamp.journals.length > 0 && (
              <div className="crystal-card rounded-ios-lg px-4 divide-y divide-white/[0.08]">
                {activeCamp.journals.slice(0, 3).map((j) => (
                  <div key={j.id} className="py-3 space-y-1.5">
                    <div className="flex items-center justify-between text-[10.5px]">
                      <span className="font-semibold text-[#93C5FD]">{j.blocker_tag}</span>
                      <span className="font-mono text-white/40">
                        {new Date(j.created_at).toLocaleString("zh-CN", {
                          month: "numeric",
                          day: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </span>
                    </div>
                    <p className="text-[11.5px] text-white/60">“{j.content}”</p>
                    <p className="text-[12px] leading-[1.6] text-white/85 pl-2.5 border-l-2 border-[#3B82F6]">
                      {j.ai_coach_reply}
                    </p>
                    <div className="inline-flex items-center gap-1 text-[10.5px] text-[#34D399]">
                      <Sparkles className="w-3 h-3 shrink-0 text-[#34D399]" />
                      <span>{j.next_day_adjust}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
