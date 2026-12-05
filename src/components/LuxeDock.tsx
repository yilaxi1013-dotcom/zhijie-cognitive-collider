"use client";

import React from "react";
import { Compass, Flame, RefreshCw, ShieldCheck, Zap } from "lucide-react";

export type LuxeTabId = "briefing" | "blueprint" | "campaigns" | "passport";

interface LuxeDockProps {
  activeTab: LuxeTabId;
  onSelectTab: (tab: LuxeTabId) => void;
  onCenterPatrol: () => void;
  patrolling: boolean;
}

/**
 * 极简黑白悬浮底栏（纯白通透底 + 纯黑选中态 + 中央纯黑行动圆钮）
 */
export function LuxeDock({
  activeTab,
  onSelectTab,
  onCenterPatrol,
  patrolling,
}: LuxeDockProps) {
  const leftItems: Array<{ id: LuxeTabId; label: string; icon: React.ReactNode }> = [
    {
      id: "briefing",
      label: "首页",
      icon: <Zap className="w-[18px] h-[18px] stroke-[1.9]" />,
    },
    {
      id: "blueprint",
      label: "探索",
      icon: <Compass className="w-[18px] h-[18px] stroke-[1.8]" />,
    },
  ];

  const rightItems: Array<{ id: LuxeTabId; label: string; icon: React.ReactNode }> = [
    {
      id: "campaigns",
      label: "计划",
      icon: <Flame className="w-[18px] h-[18px] stroke-[1.8]" />,
    },
    {
      id: "passport",
      label: "我的",
      icon: <ShieldCheck className="w-[18px] h-[18px] stroke-[1.8]" />,
    },
  ];

  const renderTab = (item: { id: LuxeTabId; label: string; icon: React.ReactNode }) => {
    const active = activeTab === item.id;
    return (
      <button
        key={item.id}
        type="button"
        onClick={() => onSelectTab(item.id)}
        className={`relative flex flex-col items-center justify-center h-[46px] w-[62px] rounded-full transition-all duration-200 select-none tactile-press ${
          active ? "text-[#141416]" : "text-zinc-400 hover:text-zinc-700"
        }`}
      >
        {item.icon}
        <span
          className={`text-[10px] mt-1 tracking-[0.02em] leading-none ${
            active ? "font-semibold" : "font-normal"
          }`}
        >
          {item.label}
        </span>
        {active && <span className="absolute -bottom-0.5 w-1 h-1 rounded-full bg-[#141416]" />}
      </button>
    );
  };

  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-0 z-40 px-4 pb-4 pt-3 flex flex-col items-center">
      <nav
        aria-label="主导航"
        className="pointer-events-auto relative w-full max-w-[356px] h-[58px] rounded-full bg-white/90 backdrop-blur-2xl border border-black/[0.06] shadow-[0_14px_34px_-12px_rgba(0,0,0,0.14),0_2px_8px_rgba(0,0,0,0.04)] flex items-center justify-between px-2"
      >
        <div className="flex items-center gap-0.5">{leftItems.map(renderTab)}</div>

        <button
          type="button"
          onClick={onCenterPatrol}
          disabled={patrolling}
          title="同步最新热榜与情报"
          aria-label="同步最新热榜与情报"
          className="relative -mt-3.5 w-[48px] h-[48px] rounded-full bg-[#141416] hover:bg-black text-white flex items-center justify-center tactile-press transition-all duration-200 shadow-[0_12px_24px_-8px_rgba(0,0,0,0.45)] hover:scale-[1.05] active:scale-[0.94] disabled:opacity-65"
        >
          <RefreshCw className={`w-[18px] h-[18px] ${patrolling ? "animate-spin" : ""}`} />
        </button>

        <div className="flex items-center gap-0.5">{rightItems.map(renderTab)}</div>
      </nav>
    </div>
  );
}
