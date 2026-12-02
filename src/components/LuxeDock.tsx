"use client";

import React from "react";
import { Compass, Flame, ShieldCheck, Sparkles, Zap } from "lucide-react";
import { ZhiJieMark } from "./ZhiJieMark";

export type LuxeTabId = "briefing" | "blueprint" | "campaigns" | "passport";

interface LuxeDockProps {
  activeTab: LuxeTabId;
  onSelectTab: (tab: LuxeTabId) => void;
  onCenterPatrol: () => void;
  patrolling: boolean;
}

/**
 * 方案 A · iOS 26 极清纯透明玻璃悬浮胶囊底栏（适配知界 ZHIJIE · 知乎知识蓝点睛）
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
      label: "对撞",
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
      label: "攻坚",
      icon: <Flame className="w-[18px] h-[18px] stroke-[1.8]" />,
    },
    {
      id: "passport",
      label: "护照",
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
        className={`relative flex flex-col items-center justify-center h-[48px] w-[62px] rounded-full transition-all duration-300 select-none tactile-press ${
          active
            ? "text-[#0066FF] bg-white/85 shadow-[0_6px_18px_-6px_rgba(0,102,255,0.22),inset_0_1px_0_rgba(255,255,255,1)]"
            : "text-slate-500 hover:text-slate-800"
        }`}
      >
        {item.icon}
        <span
          className={`text-[10px] mt-0.5 tracking-[0.02em] leading-none ${
            active ? "font-semibold" : "font-medium"
          }`}
        >
          {item.label}
        </span>
      </button>
    );
  };

  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-0 z-40 px-4 pb-4 pt-3 flex flex-col items-center">
      <nav
        aria-label="主导航"
        className="pointer-events-auto relative w-full max-w-[356px] h-[60px] rounded-full bg-white/55 backdrop-blur-2xl backdrop-saturate-150 border border-white/80 shadow-[0_20px_44px_-14px_rgba(15,23,42,0.16),0_4px_14px_rgba(15,23,42,0.06),inset_0_1px_0_rgba(255,255,255,0.95)] flex items-center justify-between px-2"
      >
        <div className="flex items-center gap-0.5">{leftItems.map(renderTab)}</div>

        <button
          type="button"
          onClick={onCenterPatrol}
          disabled={patrolling}
          title="实时刷新知乎热榜与认知情报"
          aria-label="实时同步知界洞察"
          className="relative -mt-4 w-[52px] h-[52px] rounded-full bg-white/95 backdrop-blur-2xl border border-white flex items-center justify-center tactile-press transition-all duration-300 shadow-[0_14px_28px_-8px_rgba(0,102,255,0.28),0_4px_12px_rgba(15,23,42,0.10),inset_0_1px_1px_rgba(255,255,255,1)] hover:scale-[1.06] active:scale-[0.94] disabled:opacity-70"
        >
          {patrolling ? (
            <Sparkles className="w-5 h-5 text-[#0066FF] animate-spin" />
          ) : (
            <ZhiJieMark className="w-8 h-8" />
          )}
        </button>

        <div className="flex items-center gap-0.5">{rightItems.map(renderTab)}</div>
      </nav>
    </div>
  );
}
