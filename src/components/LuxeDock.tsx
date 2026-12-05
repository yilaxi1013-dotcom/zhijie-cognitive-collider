"use client";

import React from "react";
import { motion } from "framer-motion";
import { Compass, Flame, RefreshCw, ShieldCheck, Zap } from "lucide-react";

export type LuxeTabId = "briefing" | "blueprint" | "campaigns" | "passport";

interface LuxeDockProps {
  activeTab: LuxeTabId;
  onSelectTab: (tab: LuxeTabId) => void;
  onCenterPatrol: () => void;
  patrolling: boolean;
}

/**
 * 苹果式流体弹簧悬浮底栏（极简黑白 + Framer Motion 弹簧指示胶囊 + 中央纯黑微凸圆钮）
 */
export function LuxeDock({
  activeTab,
  onSelectTab,
  onCenterPatrol,
  patrolling,
}: LuxeDockProps) {
  const leftItems: Array<{ id: LuxeTabId; label: string; icon: React.ReactNode }> = [
    { id: "briefing", label: "首页", icon: <Zap className="w-[17px] h-[17px] stroke-[1.9]" /> },
    { id: "blueprint", label: "探索", icon: <Compass className="w-[17px] h-[17px] stroke-[1.8]" /> },
  ];

  const rightItems: Array<{ id: LuxeTabId; label: string; icon: React.ReactNode }> = [
    { id: "campaigns", label: "计划", icon: <Flame className="w-[17px] h-[17px] stroke-[1.8]" /> },
    { id: "passport", label: "我的", icon: <ShieldCheck className="w-[17px] h-[17px] stroke-[1.8]" /> },
  ];

  const renderTab = (item: { id: LuxeTabId; label: string; icon: React.ReactNode }) => {
    const active = activeTab === item.id;
    return (
      <button
        key={item.id}
        type="button"
        onClick={() => onSelectTab(item.id)}
        className={`relative flex flex-col items-center justify-center h-[44px] w-[62px] rounded-full transition-colors duration-200 select-none tactile-press ${
          active ? "text-[#141416]" : "text-zinc-400 hover:text-zinc-700"
        }`}
      >
        {active && (
          <motion.span
            layoutId="appleDockPill"
            transition={{ type: "spring", stiffness: 460, damping: 34 }}
            className="absolute inset-0 rounded-full bg-[#F2F2F4]"
          />
        )}
        <span className="relative z-10 flex flex-col items-center">
          {item.icon}
          <span
            className={`text-[10px] mt-0.5 tracking-[0.02em] leading-none ${
              active ? "font-semibold" : "font-normal"
            }`}
          >
            {item.label}
          </span>
        </span>
      </button>
    );
  };

  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-0 z-40 px-4 pb-4 pt-3 flex flex-col items-center">
      <nav
        aria-label="主导航"
        className="pointer-events-auto relative w-full max-w-[356px] h-[58px] rounded-full bg-white/88 backdrop-blur-2xl border border-black/[0.06] shadow-[0_18px_38px_-14px_rgba(0,0,0,0.16),0_2px_8px_rgba(0,0,0,0.04),inset_0_1px_0_rgba(255,255,255,0.95)] flex items-center justify-between px-2"
      >
        <div className="flex items-center gap-0.5">{leftItems.map(renderTab)}</div>

        <motion.button
          type="button"
          whileHover={{ scale: 1.06 }}
          whileTap={{ scale: 0.92 }}
          transition={{ type: "spring", stiffness: 500, damping: 30 }}
          onClick={onCenterPatrol}
          disabled={patrolling}
          title="同步最新热榜与情报"
          aria-label="同步最新热榜与情报"
          className="relative -mt-3.5 w-[48px] h-[48px] rounded-full bg-[#141416] hover:bg-black text-white flex items-center justify-center shadow-[0_14px_26px_-8px_rgba(0,0,0,0.48),inset_0_1px_0_rgba(255,255,255,0.2)] disabled:opacity-65"
        >
          <RefreshCw className={`w-[18px] h-[18px] ${patrolling ? "animate-spin" : ""}`} />
        </motion.button>

        <div className="flex items-center gap-0.5">{rightItems.map(renderTab)}</div>
      </nav>
    </div>
  );
}
