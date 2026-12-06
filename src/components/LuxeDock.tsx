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
        className={`relative flex flex-col items-center justify-center h-[44px] w-[58px] rounded-full transition-colors duration-200 select-none tactile-press ${
          active ? "text-[#06070A]" : "text-white/55 hover:text-white"
        }`}
      >
        {active && (
          <motion.span
            layoutId="appleDockPill"
            transition={{ type: "spring", stiffness: 460, damping: 30 }}
            className="absolute inset-0 rounded-full bg-white shadow-[0_6px_22px_-4px_rgba(255,255,255,0.55)]"
          />
        )}
        <span className="relative z-10 flex flex-col items-center">
          {item.icon}
          <span
            className={`text-[9px] mt-0.5 tracking-[0.02em] leading-none ${
              active ? "font-bold" : "font-medium"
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
        className="pointer-events-auto relative w-full max-w-[348px] h-[58px] rounded-full bg-[#11131B]/[0.88] backdrop-blur-2xl border border-white/[0.16] shadow-[0_24px_48px_-10px_rgba(0,0,0,0.82),inset_0_1px_0.5px_rgba(255,255,255,0.22)] flex items-center justify-between px-2"
      >
        <div className="flex items-center gap-0.5">{leftItems.map(renderTab)}</div>

        <motion.button
          type="button"
          whileHover={{ scale: 1.09 }}
          whileTap={{ scale: 0.9 }}
          transition={{ type: "spring", stiffness: 520, damping: 28 }}
          onClick={onCenterPatrol}
          disabled={patrolling}
          title="同步最新热榜与情报"
          aria-label="同步最新热榜与情报"
          className="relative -mt-3 w-[44px] h-[44px] rounded-full bg-[#6EE7A8] text-[#06070A] flex items-center justify-center border border-white/50 shadow-[0_10px_24px_-4px_rgba(110,231,168,0.65),inset_0_1px_1px_rgba(255,255,255,0.75)] disabled:opacity-65"
        >
          <RefreshCw className={`w-[17px] h-[17px] stroke-[2.4] ${patrolling ? "animate-spin" : ""}`} />
        </motion.button>

        <div className="flex items-center gap-0.5">{rightItems.map(renderTab)}</div>
      </nav>
    </div>
  );
}
