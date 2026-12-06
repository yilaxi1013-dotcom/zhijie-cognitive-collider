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
 * 旗舰暗黑液态玻璃悬浮底栏（灵感：参考图 4 曜黑浮岛底栏 + Apple 弹簧高亮胶囊 + 光学中心同步核）
 */
export function LuxeDock({
  activeTab,
  onSelectTab,
  onCenterPatrol,
  patrolling,
}: LuxeDockProps) {
  const leftItems: Array<{ id: LuxeTabId; label: string; icon: React.ReactNode }> = [
    { id: "briefing", label: "首页", icon: <Zap className="w-[16px] h-[16px] stroke-[2]" /> },
    { id: "blueprint", label: "探索", icon: <Compass className="w-[16px] h-[16px] stroke-[1.9]" /> },
  ];

  const rightItems: Array<{ id: LuxeTabId; label: string; icon: React.ReactNode }> = [
    { id: "campaigns", label: "计划", icon: <Flame className="w-[16px] h-[16px] stroke-[1.9]" /> },
    { id: "passport", label: "我的", icon: <ShieldCheck className="w-[16px] h-[16px] stroke-[1.9]" /> },
  ];

  const renderTab = (item: { id: LuxeTabId; label: string; icon: React.ReactNode }) => {
    const active = activeTab === item.id;
    return (
      <button
        key={item.id}
        type="button"
        onClick={() => onSelectTab(item.id)}
        className={`relative flex flex-col items-center justify-center h-[44px] w-[62px] rounded-full transition-colors duration-200 select-none tactile-press ${
          active ? "text-[#0E1016]" : "text-white/55 hover:text-white"
        }`}
      >
        {active && (
          <motion.span
            layoutId="appleDockPill"
            transition={{ type: "spring", stiffness: 460, damping: 32 }}
            className="absolute inset-0 rounded-full bg-white shadow-[0_6px_16px_-4px_rgba(255,255,255,0.45)]"
          />
        )}
        <span className="relative z-10 flex flex-col items-center">
          {item.icon}
          <span
            className={`text-[9.5px] mt-0.5 tracking-[0.02em] leading-none ${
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
        className="pointer-events-auto relative w-full max-w-[356px] h-[58px] rounded-full bg-[#111319]/[0.94] backdrop-blur-2xl border border-white/[0.12] shadow-[0_22px_44px_-12px_rgba(0,0,0,0.52),inset_0_1px_0_rgba(255,255,255,0.16)] flex items-center justify-between px-2"
      >
        <div className="flex items-center gap-0.5">{leftItems.map(renderTab)}</div>

        <motion.button
          type="button"
          whileHover={{ scale: 1.07 }}
          whileTap={{ scale: 0.91 }}
          transition={{ type: "spring", stiffness: 520, damping: 28 }}
          onClick={onCenterPatrol}
          disabled={patrolling}
          title="同步最新热榜与情报"
          aria-label="同步最新热榜与情报"
          className="relative -mt-3.5 w-[46px] h-[46px] rounded-full bg-gradient-to-b from-white to-[#E4E4E7] text-[#0E1016] flex items-center justify-center border border-white shadow-[0_12px_28px_-6px_rgba(59,130,246,0.45),0_4px_12px_rgba(0,0,0,0.35)] disabled:opacity-65"
        >
          <RefreshCw className={`w-[17px] h-[17px] stroke-[2.2] ${patrolling ? "animate-spin" : ""}`} />
        </motion.button>

        <div className="flex items-center gap-0.5">{rightItems.map(renderTab)}</div>
      </nav>
    </div>
  );
}
