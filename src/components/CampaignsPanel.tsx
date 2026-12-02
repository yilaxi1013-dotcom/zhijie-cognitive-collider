"use client";

import React, { useState } from "react";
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
import { PantherHorizonDial } from "./Instruments";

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

function getCampBadgeStyle(badge: string): string {
  if (/报名|官网|查分|考务/.test(badge)) return "bg-blue-50 text-blue-600 border border-blue-100";
  if (/赛事|田协|国际|等级/.test(badge)) return "bg-emerald-50 text-emerald-600 border border-emerald-100";
  if (/配速|工具|模考|科学/.test(badge)) return "bg-indigo-50 text-indigo-600 border border-indigo-100";
  return "bg-amber-50 text-amber-700 border border-amber-100";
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
            particleCount: 38,
            spread: 54,
            origin: { y: 0.65 },
            colors: ["#0F172A", "#10B981", "#2563EB", "#F59E0B"],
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
      onToast("战役已移除");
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
      onToast("黑豹已记录，明日晨报将定向校准");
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

    ctx.fillStyle = "#F5F7FA";
    ctx.fillRect(0, 0, 900, 1200);

    ctx.fillStyle = "#111318";
    ctx.fillRect(48, 48, 804, 420);

    ctx.fillStyle = "#F59E0B";
    ctx.font = "600 18px monospace";
    ctx.fillText("PANTHER · 黑豹战役简报", 88, 110);

    ctx.fillStyle = "#FFFFFF";
    ctx.font = "600 40px sans-serif";
    ctx.fillText(camp.title.slice(0, 16), 88, 178);

    ctx.fillStyle = "rgba(255,255,255,0.62)";
    ctx.font = "500 22px sans-serif";
    ctx.fillText(`${nickname} · ${profession}`, 88, 220);

    ctx.fillStyle = "#FFFFFF";
    ctx.font = "600 88px monospace";
    ctx.fillText(`${String(camp.days_left).padStart(2, "0")}`, 88, 368);
    ctx.fillStyle = "#10B981";
    ctx.font = "600 28px sans-serif";
    ctx.fillText("天", 210, 364);
    ctx.fillStyle = "rgba(255,255,255,0.65)";
    ctx.font = "500 22px sans-serif";
    ctx.fillText(`终极目标 · ${camp.target_date}`, 280, 336);
    ctx.fillStyle = "#38BDF8";
    ctx.fillText(camp.stage_label, 280, 374);

    let y = 560;
    camp.milestones.slice(0, 6).forEach((m) => {
      ctx.fillStyle = m.completed ? "#10B981" : m.alert_level === "critical" ? "#F59E0B" : "#2563EB";
      ctx.beginPath();
      ctx.arc(92, y - 8, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = m.completed ? "#94A3B8" : "#0F172A";
      ctx.font = "600 22px sans-serif";
      ctx.fillText(m.title.slice(0, 22), 116, y);
      ctx.fillStyle = "#64748B";
      ctx.font = "500 19px monospace";
      ctx.fillText(m.due_date, 690, y);
      y += 62;
    });

    const a = document.createElement("a");
    a.href = canvas.toDataURL("image/png");
    a.download = `panther_campaign_${camp.target_date}.png`;
    a.click();
    onToast("3:4 战役海报已保存");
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
      {/* 极简顶栏 */}
      <div className="flex items-end justify-between pt-0.5">
        <div className="space-y-0.5">
          <div className="text-[11px] text-slate-400">长期目标、官方资料与周期计划</div>
          <h1 className="text-[19.5px] font-semibold leading-tight tracking-[-0.02em] text-[#0F172A]">
            长期战役
          </h1>
        </div>
        <div className="flex items-center gap-1.5">
          {activeCamp && (
            <>
              <button
                type="button"
                onClick={() => void handleDeleteCampaign(activeCamp.id)}
                className="w-8 h-8 rounded-full crystal-orb flex items-center justify-center text-slate-400 hover:text-rose-600 tactile-press"
                title="移除当前战役"
                aria-label="移除当前战役"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => exportCampaignPoster(activeCamp)}
                className="w-8 h-8 rounded-full crystal-orb flex items-center justify-center text-slate-600 hover:text-[#0F172A] tactile-press"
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
              addingCampaign ? "apple-white-cta" : "crystal-orb text-[#0F172A]"
            }`}
            aria-label="新建战役"
          >
            {addingCampaign ? <X className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      {/* 战役切换胶囊 */}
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
                  selected ? "apple-white-cta" : "crystal-orb text-slate-600"
                }`}
              >
                <span className="max-w-[132px] truncate">{c.title}</span>
                <span className="font-mono text-[10.5px] opacity-75">{c.days_left}d</span>
              </button>
            );
          })}
        </div>
      )}

      {addingCampaign && (
        <div className="crystal-card rounded-[24px] p-4 space-y-3 app-sheet">
          <div className="text-[12.5px] font-semibold text-[#0F172A]">
            新建战役（自动配齐官方网址与节点）
          </div>
          <input
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            placeholder="如：雅思 7.5 / 10公里精英赛 / 短跑 100m / 考研 408"
            className="w-full rounded-full bg-slate-100/90 border border-slate-200/80 px-3.5 py-2 text-[12px] text-[#0F172A] placeholder:text-slate-400 focus:outline-none"
          />
          <div className="crystal-track rounded-full p-1 grid grid-cols-4 gap-1">
            {CATEGORY_PILLS.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setNewCategory(cat.id)}
                className={`py-1.5 rounded-full text-[11.5px] transition ${
                  newCategory === cat.id
                    ? "crystal-pill-active text-[#0F172A] font-semibold"
                    : "text-slate-500"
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
              className="rounded-full bg-slate-100/90 border border-slate-200/80 px-3 py-1.5 font-mono text-[11.5px] text-[#0F172A]"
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
        <div className="crystal-card rounded-[24px] p-6 text-center space-y-1.5">
          <div className="text-[14px] font-semibold text-[#0F172A]">尚无进行中的战役</div>
          <p className="text-[11.5px] text-slate-500">点右上角 + 登记考试、赛事或训练目标</p>
        </div>
      ) : (
        <>
          {/* 黑豹曜黑 3D 堆叠主卡 + 45 刻度瑞士精密表盘（在亮白页形成极强黑白高定视觉聚焦！） */}
          <div className="relative pt-4">
            <div
              className="pointer-events-none absolute top-0 left-5 right-5 h-20 rounded-[24px] border border-slate-300/70 bg-gradient-to-br from-slate-200/90 to-slate-300/70"
              style={{ transform: "scale(0.98)" }}
            />
            <div className="pointer-events-none absolute top-2 left-2.5 right-2.5 h-20 rounded-[24px] border border-slate-600/35 bg-gradient-to-br from-slate-700/85 to-slate-800/85" />

            <div className="relative rounded-[26px] p-5 bg-gradient-to-br from-[#1B1F2A] via-[#12151D] to-[#0A0C11] border border-white/15 shadow-[0_24px_48px_-14px_rgba(15,23,42,0.42)] space-y-4 text-white">
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="inline-flex items-center gap-1.5 text-[10.5px] text-amber-300">
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-400 shadow-[0_0_8px_rgba(245,158,11,0.9)]" />
                    <span>{activeCamp.stage_label}</span>
                  </div>
                  <h2 className="text-[14.5px] font-semibold leading-snug text-white truncate mt-0.5">
                    {activeCamp.title}
                  </h2>
                </div>
                <span className="font-mono text-[10.5px] text-white/55 shrink-0">
                  {activeCamp.target_date.slice(5)} 截止
                </span>
              </div>

              <PantherHorizonDial
                compact
                variant="dark"
                percent={Math.max(progressPct, Math.min(92, 100 - Math.min(85, activeCamp.days_left)))}
                valueText={String(activeCamp.days_left).padStart(2, "0")}
                unitText="天"
                subtitle={`节点达成 ${doneCount}/${activeCamp.milestones.length} (${progressPct}%)`}
                leftFoot="起点"
                rightFoot={activeCamp.target_date.slice(5)}
              />

              {/* 三段式宝石地平线轨道 */}
              <div className="grid grid-cols-3 gap-2">
                {["蓄力期", "攻坚期", "决战期"].map((st, idx) => (
                  <div key={st} className="space-y-1.5">
                    <div
                      className={`h-[3px] rounded-full ${
                        idx <= stageIdx
                          ? "bg-gradient-to-r from-emerald-400 via-sky-400 to-amber-400"
                          : "bg-white/15"
                      }`}
                    />
                    <div
                      className={`text-[10px] ${
                        idx === stageIdx ? "text-white font-medium" : "text-white/45"
                      }`}
                    >
                      {st}
                    </div>
                  </div>
                ))}
              </div>

              <div className="pt-3 border-t border-white/10 flex items-start gap-2 text-[11px] leading-[1.6] text-white/70">
                <Target className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
                <span>{activeCamp.strategy_hint}</span>
              </div>
            </div>
          </div>

          {/* 配套官方资料直达 + 阶段化周计划 */}
          {((activeCamp.resources && activeCamp.resources.length > 0) ||
            (activeCamp.weekly_plan && activeCamp.weekly_plan.length > 0)) && (
            <section className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 min-w-0">
                  <h3 className="text-[13.5px] font-semibold text-[#0F172A] shrink-0">官方直达与计划</h3>
                  {activeCamp.sub_focus && (
                    <span className="text-[10px] text-slate-400 truncate">
                      · {activeCamp.sub_focus}
                    </span>
                  )}
                </div>
                {onAskAiPlan && (
                  <button
                    type="button"
                    onClick={() =>
                      onAskAiPlan(
                        `围绕我的战役「${activeCamp.title}」（剩余 ${activeCamp.days_left} 天），帮我细化本周每日执行计划与核心提分/提速重点`
                      )
                    }
                    className="text-[11px] font-medium text-[#2563EB] hover:text-[#1D4ED8] inline-flex items-center gap-1 shrink-0"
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
                      className="shrink-0 w-[166px] rounded-[18px] crystal-card px-3 py-2.5 flex flex-col justify-between gap-1.5 hover:shadow-md transition tactile-press"
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span
                          className={`px-1.5 py-0.5 rounded-md text-[9.5px] font-semibold ${getCampBadgeStyle(
                            res.badge
                          )}`}
                        >
                          {res.badge}
                        </span>
                        <ExternalLink className="w-3 h-3 text-slate-400 shrink-0" />
                      </div>
                      <div className="text-[11.5px] font-semibold text-[#0F172A] line-clamp-1">
                        {res.title}
                      </div>
                      <div className="text-[10px] text-slate-400 line-clamp-1">{res.desc}</div>
                    </a>
                  ))}
                </div>
              )}

              {activeCamp.weekly_plan && activeCamp.weekly_plan.length > 0 && (
                <div className="crystal-card rounded-[20px] overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setShowWeeklyPlan((v) => !v)}
                    className="w-full px-4 py-2.5 flex items-center justify-between text-[11.5px] text-[#0F172A]"
                  >
                    <span className="inline-flex items-center gap-1.5 font-semibold">
                      <BookOpen className="w-3.5 h-3.5 text-[#2563EB]" />
                      分阶段训练 / 备考周计划（{activeCamp.weekly_plan.length} 阶段）
                    </span>
                    {showWeeklyPlan ? (
                      <ChevronUp className="w-3.5 h-3.5 text-slate-400" />
                    ) : (
                      <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
                    )}
                  </button>
                  {showWeeklyPlan && (
                    <div className="px-4 pb-3.5 pt-1 border-t border-slate-900/[0.06] divide-y divide-slate-900/[0.06] app-sheet">
                      {activeCamp.weekly_plan.map((wp) => (
                        <div key={wp.phase} className="py-2.5 first:pt-1.5 last:pb-0 space-y-1">
                          <div className="text-[11.5px] font-semibold text-[#0F172A]">{wp.phase}</div>
                          <div className="text-[11px] text-slate-600">重点：{wp.focus}</div>
                          <div className="text-[10.5px] text-slate-500">节奏：{wp.weekly_cadence}</div>
                          <div className="text-[10.5px] text-emerald-600 font-medium">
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

          {/* 极简无框红灯时间轴 */}
          <section className="space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="text-[13.5px] font-semibold text-[#0F172A]">关键里程碑</h3>
              <button
                type="button"
                onClick={() => setAddingMs((v) => !v)}
                className="text-[11px] font-medium text-[#2563EB]"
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
                  className="flex-1 min-w-0 rounded-full bg-white/90 border border-slate-200 px-3 py-1.5 text-[11.5px] text-[#0F172A] placeholder:text-slate-400 focus:outline-none"
                />
                <input
                  type="date"
                  value={newMsDate}
                  onChange={(e) => setNewMsDate(e.target.value)}
                  className="w-[96px] rounded-full bg-white/90 border border-slate-200 px-2 py-1.5 font-mono text-[10.5px] text-[#0F172A]"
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

            <div className="relative pl-6 space-y-4 before:content-[''] before:absolute before:left-[7px] before:top-2 before:bottom-2 before:w-[1.5px] before:bg-slate-200">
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
                        ? "bg-emerald-500 border-emerald-500 text-white"
                        : m.alert_level === "critical"
                        ? "bg-white border-amber-500"
                        : "bg-white border-blue-500"
                    }`}
                  >
                    {m.completed && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                  </span>

                  <div className="flex items-baseline justify-between gap-2">
                    <span
                      className={`text-[13px] font-medium leading-snug ${
                        m.completed ? "line-through text-slate-400" : "text-[#0F172A]"
                      }`}
                    >
                      {m.title}
                    </span>
                    <span
                      className={`font-mono text-[10.5px] whitespace-nowrap shrink-0 ${
                        m.alert_level === "critical" && !m.completed
                          ? "text-amber-600 font-semibold"
                          : "text-slate-400"
                      }`}
                    >
                      {m.due_date.slice(5)}
                    </span>
                  </div>
                  {m.note && (
                    <p className="text-[11px] text-slate-500 mt-0.5 leading-relaxed">{m.note}</p>
                  )}
                </button>
              ))}
            </div>
          </section>

          {/* 极轻 10 秒复盘胶囊 */}
          <section className="space-y-3 pt-1">
            <div className="flex items-center justify-between">
              <h3 className="text-[13.5px] font-semibold text-[#0F172A]">10 秒复盘</h3>
              <span className="text-[10.5px] text-slate-400">自动校准明日晨报</span>
            </div>

            <div className="crystal-card rounded-full pl-4 pr-1.5 py-1.5 flex items-center gap-2">
              <input
                value={journalText}
                onChange={(e) => setJournalText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") void handleSubmitJournal(activeCamp.id);
                }}
                placeholder="记一句今天进展、配速体感或复习卡点..."
                className="flex-1 min-w-0 bg-transparent text-[12px] text-[#0F172A] placeholder:text-slate-400 focus:outline-none"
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
              <div className="divide-y divide-slate-900/[0.06]">
                {activeCamp.journals.slice(0, 3).map((j) => (
                  <div key={j.id} className="py-3 space-y-1.5">
                    <div className="flex items-center justify-between text-[10.5px]">
                      <span className="font-semibold text-[#0F172A]">{j.blocker_tag}</span>
                      <span className="font-mono text-slate-400">
                        {new Date(j.created_at).toLocaleString("zh-CN", {
                          month: "numeric",
                          day: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </span>
                    </div>
                    <p className="text-[11.5px] text-slate-500">“{j.content}”</p>
                    <p className="text-[12px] leading-[1.6] text-slate-700 pl-2.5 border-l-2 border-[#2563EB]/60">
                      {j.ai_coach_reply}
                    </p>
                    <div className="inline-flex items-center gap-1 text-[10.5px] text-[#2563EB]">
                      <Sparkles className="w-3 h-3 shrink-0" />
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
