"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { motion } from "framer-motion";
import {
  BookOpen,
  Calendar,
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
import { NumberTicker } from "./MotionPrimitives";
import { useAppTheme } from "./ThemeContext";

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
  const { isDark } = useAppTheme();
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
  const [selectedCalDate, setSelectedCalDate] = useState<string>(
    new Date().toISOString().slice(0, 10)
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

  // 28 天彩色点阵冲刺日程矩阵（参考图 1 右上 Working Schedule：100% 绑定真实日期、真实里程碑与目标日！）
  const calendarData = useMemo(() => {
    const today = new Date();
    const todayIso = today.toISOString().slice(0, 10);
    // 从本周一开始连续生成 28 天（4 周 × 7 列）
    const dayOfWeek = (today.getDay() + 6) % 7; // Monday = 0
    const start = new Date(today.getFullYear(), today.getMonth(), today.getDate() - dayOfWeek);
    const msByDate = new Map<string, CampaignView["milestones"]>();
    for (const m of activeCamp?.milestones ?? []) {
      const k = m.due_date.slice(0, 10);
      const list = msByDate.get(k) || [];
      list.push(m);
      msByDate.set(k, list);
    }
    const cells = Array.from({ length: 28 }).map((_, idx) => {
      const d = new Date(start.getFullYear(), start.getMonth(), start.getDate() + idx);
      const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
        d.getDate()
      ).padStart(2, "0")}`;
      const list = msByDate.get(iso) || [];
      const isToday = iso === todayIso;
      const isTarget = activeCamp?.target_date?.slice(0, 10) === iso;
      const hasDone = list.some((m) => m.completed);
      const hasCritical = list.some((m) => !m.completed && m.alert_level === "critical");
      const hasPending = list.some((m) => !m.completed);
      return {
        iso,
        dayNum: d.getDate(),
        isToday,
        isTarget,
        milestones: list,
        hasDone,
        hasCritical,
        hasPending,
      };
    });
    const monthLabel = `${today.getFullYear()}年${today.getMonth() + 1}月`;
    return { cells, monthLabel, todayIso };
  }, [activeCamp]);

  const selectedCell =
    calendarData.cells.find((c) => c.iso === selectedCalDate) ??
    calendarData.cells.find((c) => c.milestones.length > 0) ??
    calendarData.cells.find((c) => c.isToday) ??
    calendarData.cells[0];

  return (
    <div className="space-y-5">
      {/* 极简无废话顶栏 */}
      <div className="flex items-center justify-between pt-0.5">
        <h1
          className={`text-[22px] font-bold leading-tight tracking-[-0.03em] ${
            isDark ? "text-white" : "text-[#0E1016]"
          }`}
        >
          计划
        </h1>
        <div className="flex items-center gap-1.5">
          {activeCamp && (
            <>
              <button
                type="button"
                onClick={() => void handleDeleteCampaign(activeCamp.id)}
                className={`w-8 h-8 rounded-full crystal-orb flex items-center justify-center tactile-press ${
                  isDark ? "text-white/55 hover:text-[#D18B95]" : "text-[#646B7A] hover:text-[#E11D48]"
                }`}
                title="移除当前计划"
                aria-label="移除当前计划"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => exportCampaignPoster(activeCamp)}
                className={`w-8 h-8 rounded-full crystal-orb flex items-center justify-center tactile-press ${
                  isDark ? "text-white/75 hover:text-white" : "text-[#525866] hover:text-[#0E1016]"
                }`}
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
              addingCampaign
                ? isDark
                  ? "bg-[#E4E7EE] text-[#090B10]"
                  : "bg-[#0E1016] text-white"
                : isDark
                ? "crystal-orb text-white"
                : "crystal-orb text-[#0E1016]"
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
                className={`shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11.5px] font-semibold tactile-press ${
                  selected
                    ? isDark
                      ? "bg-[#E4E7EE] text-[#090B10]"
                      : "bg-[#0E1016] text-white"
                    : isDark
                    ? "crystal-orb text-white/70 hover:text-white"
                    : "crystal-orb text-[#525866] hover:text-[#0E1016]"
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
        <div className="crystal-card rounded-ios-lg p-4 space-y-3 app-sheet">
          <div className={`text-[12.5px] font-semibold ${isDark ? "text-white" : "text-[#0E1016]"}`}>
            新建目标计划
          </div>
          <input
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            placeholder="如：雅思 7.5 / 英语口语打卡 / 服装审美提升 / 考研 408"
            className={`w-full rounded-full border px-3.5 py-2 text-[12px] focus:outline-none ${
              isDark
                ? "bg-white/[0.06] border-white/10 text-white placeholder:text-white/35"
                : "bg-[#F4F5F9] border-black/[0.08] text-[#0E1016] placeholder:text-[#8C93A3]"
            }`}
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
                    : isDark
                    ? "text-white/55 hover:text-white"
                    : "text-[#5A6170] hover:text-[#0E1016]"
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
              className={`rounded-full border px-3 py-1.5 font-mono text-[11.5px] ${
                isDark
                  ? "bg-white/[0.06] border-white/10 text-white [color-scheme:dark]"
                  : "bg-[#F4F5F9] border-black/[0.08] text-[#0E1016]"
              }`}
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
          <div className={`text-[14px] font-semibold ${isDark ? "text-white" : "text-[#0E1016]"}`}>
            尚无进行中的计划
          </div>
          <p className={`text-[11.5px] ${isDark ? "text-white/55" : "text-[#646B7A]"}`}>
            点右上角 + 登记考试、学习或创作目标
          </p>
        </div>
      ) : (
        <>
          {/* 倒计时总览主卡：黑夜克制哑光钛灰，白天鲜活薄荷绿！ */}
          <section
            className={`rounded-[26px] p-5 space-y-4 transition-colors ${
              isDark
                ? "bg-gradient-to-br from-[#1B1F27] to-[#11141B] text-[#EDF0F5] border border-white/[0.09] shadow-[0_20px_40px_-16px_rgba(0,0,0,0.7)]"
                : "bg-gradient-to-br from-[#7CEFB7] via-[#5BD99E] to-[#3AC286] text-[#06070A] shadow-[0_20px_40px_-16px_rgba(58,194,134,0.45)]"
            }`}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="text-[10.5px] font-bold uppercase tracking-wider opacity-65">
                  {activeCamp.stage_label}
                </div>
                <h2 className="text-[16px] font-bold leading-snug truncate mt-0.5">
                  {activeCamp.title}
                </h2>
              </div>
              <span
                className={`px-2.5 py-0.5 rounded-full font-mono text-[10.5px] font-bold shrink-0 ${
                  isDark ? "bg-white/[0.08] text-white/80" : "bg-black/10 text-[#06070A]"
                }`}
              >
                {activeCamp.target_date.slice(5)}
              </span>
            </div>

            <div className="flex items-end justify-between gap-4">
              <div className="flex items-baseline gap-1">
                <NumberTicker
                  value={activeCamp.days_left}
                  padZero
                  className="font-mono text-[46px] font-bold leading-none tracking-[-0.04em]"
                />
                <span className="text-[14px] font-bold opacity-70">天</span>
              </div>

              <div className="flex-1 max-w-[162px] space-y-1.5 pb-1">
                <div className="flex items-center justify-between font-mono text-[11px] font-bold">
                  <span>
                    {doneCount}/{activeCamp.milestones.length} 节点
                  </span>
                  <span>{progressPct}%</span>
                </div>
                <div
                  className={`h-2.5 rounded-full overflow-hidden ${
                    isDark ? "bg-white/10" : "bg-black/15"
                  }`}
                >
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${Math.max(8, progressPct)}%` }}
                    transition={{ type: "spring", stiffness: 260, damping: 26 }}
                    className={`h-full rounded-full ${isDark ? "bg-[#8EB3A4]" : "bg-[#06070A]"}`}
                  />
                </div>
              </div>
            </div>

            <div
              className={`pt-2.5 border-t flex items-start gap-2 text-[11.5px] font-medium leading-[1.55] ${
                isDark ? "border-white/[0.08] text-white/65" : "border-black/10 text-[#06070A]/80"
              }`}
            >
              <Target className="w-3.5 h-3.5 shrink-0 mt-0.5" />
              <span>{activeCamp.strategy_hint}</span>
            </div>
          </section>

          {/* 28 天彩色圆点冲刺日程表（黑夜柔和矿物灰彩；白天鲜活高彩！） */}
          <section
            className={`rounded-[26px] border p-4 space-y-3 transition-colors ${
              isDark
                ? "bg-[#0E1016] border-white/[0.08]"
                : "bg-white border-black/[0.07] shadow-[0_14px_30px_-16px_rgba(15,23,42,0.12)]"
            }`}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Calendar className={`w-4 h-4 ${isDark ? "text-white/70" : "text-[#22C58B]"}`} />
                <span className={`text-[13.5px] font-bold ${isDark ? "text-white" : "text-[#0E1016]"}`}>
                  {calendarData.monthLabel}
                </span>
              </div>
              <div className={`flex items-center gap-2 text-[9.5px] ${isDark ? "text-white/50" : "text-[#646B7A]"}`}>
                <span className="inline-flex items-center gap-1">
                  <span className={`w-2 h-2 rounded-full ${isDark ? "bg-[#C9B896]" : "bg-[#FDE047]"}`} /> 今日
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className={`w-2 h-2 rounded-full ${isDark ? "bg-[#7FA898]" : "bg-[#5BD99E]"}`} /> 已完
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className={`w-2 h-2 rounded-full ${isDark ? "bg-[#B87B85]" : "bg-[#FB7185]"}`} /> 节点
                </span>
              </div>
            </div>

            <div className="grid grid-cols-7 gap-1.5 text-center">
              {["一", "二", "三", "四", "五", "六", "日"].map((d) => (
                <div
                  key={d}
                  className={`text-[10px] font-medium pb-0.5 ${
                    isDark ? "text-white/40" : "text-[#8C93A3]"
                  }`}
                >
                  {d}
                </div>
              ))}
              {calendarData.cells.map((cell) => {
                const isSel = selectedCell?.iso === cell.iso;
                let dotCls = isDark
                  ? "hatch-dark text-white/55 border border-white/[0.07] hover:border-white/25"
                  : "hatch-dark text-[#5A6170] border border-black/[0.06] hover:border-black/20";
                if (cell.isToday) {
                  dotCls = isDark
                    ? "bg-[#C9B896] text-[#08090C] font-bold"
                    : "bg-[#FDE047] text-[#06070A] font-bold shadow-[0_0_12px_rgba(253,224,71,0.5)]";
                } else if (cell.hasDone && !cell.hasPending) {
                  dotCls = isDark
                    ? "bg-[#7FA898] text-[#08090C] font-bold"
                    : "bg-[#5BD99E] text-[#06070A] font-bold shadow-[0_0_12px_rgba(91,217,158,0.45)]";
                } else if (cell.hasCritical || cell.hasPending) {
                  dotCls = isDark
                    ? "bg-[#B87B85] text-[#08090C] font-bold"
                    : "bg-[#FB7185] text-white font-bold shadow-[0_0_12px_rgba(251,113,133,0.45)]";
                } else if (cell.isTarget) {
                  dotCls = isDark
                    ? "bg-[#8D93B0] text-[#08090C] font-bold"
                    : "bg-[#A78BFA] text-white font-bold";
                }
                return (
                  <button
                    key={cell.iso}
                    type="button"
                    onClick={() => {
                      setSelectedCalDate(cell.iso);
                      setNewMsDate(cell.iso);
                    }}
                    className={`w-9 h-9 mx-auto rounded-full font-mono text-[11px] flex items-center justify-center transition tactile-press ${dotCls} ${
                      isSel
                        ? isDark
                          ? "ring-2 ring-white ring-offset-2 ring-offset-[#0E1016] scale-105"
                          : "ring-2 ring-[#0E1016] ring-offset-2 ring-offset-white scale-105"
                        : ""
                    }`}
                    title={cell.iso}
                  >
                    {cell.dayNum}
                  </button>
                );
              })}
            </div>

            {selectedCell && (
              <div
                className={`rounded-[16px] border px-3 py-2.5 space-y-2 ${
                  isDark
                    ? "bg-white/[0.04] border-white/[0.08]"
                    : "bg-[#F5F6FA] border-black/[0.06]"
                }`}
              >
                <div className="flex items-center justify-between text-[10.5px]">
                  <span className={`font-mono ${isDark ? "text-white/65" : "text-[#525866]"}`}>
                    {selectedCell.iso}
                    {selectedCell.isToday ? " · 今日" : ""}
                    {selectedCell.isTarget ? " · 截止日" : ""}
                  </span>
                  {selectedCell.milestones.length === 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        setNewMsDate(selectedCell.iso);
                        setAddingMs(true);
                      }}
                      className={`font-medium hover:underline ${
                        isDark ? "text-[#9AB9AC]" : "text-[#059669]"
                      }`}
                    >
                      + 当天加节点
                    </button>
                  )}
                </div>
                {selectedCell.milestones.length > 0 ? (
                  <div className="space-y-1.5">
                    {selectedCell.milestones.map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() =>
                          void handleToggleMilestone(activeCamp.id, m.id, !m.completed)
                        }
                        className={`w-full flex items-center justify-between gap-2 text-left rounded-xl px-2.5 py-1.5 transition ${
                          isDark
                            ? "bg-white/[0.05] hover:bg-white/10"
                            : "bg-white hover:bg-[#EAECEF]"
                        }`}
                      >
                        <span
                          className={`text-[11.5px] font-medium truncate ${
                            m.completed
                              ? "line-through opacity-45"
                              : isDark
                              ? "text-white"
                              : "text-[#0E1016]"
                          }`}
                        >
                          {m.title}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[9.5px] font-bold shrink-0 ${
                            m.completed
                              ? isDark
                                ? "bg-[#7FA898] text-[#08090C]"
                                : "bg-[#5BD99E] text-[#06070A]"
                              : isDark
                              ? "bg-white/10 text-white/80"
                              : "bg-[#EAECEF] text-[#0E1016]"
                          }`}
                        >
                          {m.completed ? "已完成" : "点此打卡"}
                        </span>
                      </button>
                    ))}
                  </div>
                ) : (
                  <div className={`text-[11px] ${isDark ? "text-white/45" : "text-[#646B7A]"}`}>
                    当天暂无里程碑，点击右上角可在此日期排期。
                  </div>
                )}
              </div>
            )}
          </section>

          {/* 配套权威入口与阶段计划 */}
          <div className="space-y-5 light-adapt">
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
          </div>
        </>
      )}
    </div>
  );
}
