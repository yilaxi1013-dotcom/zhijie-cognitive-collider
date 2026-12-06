"use client";

import React from "react";
import { motion } from "framer-motion";
import { Compass, Flame, RefreshCw, ShieldCheck, Zap } from "lucide-react";
import { useAppTheme } from "./ThemeContext";

export type LuxeTabId = "briefing" | "blueprint" | "campaigns" | "passport";

interface LuxeDockProps {
  activeTab: LuxeTabId;
  onSelectTab: (tab: LuxeTabId) => void;
  onCenterPatrol: () => void;
  patrolling: boolean;
}

/**
 * 悬浮液态玻璃底栏（黑夜克制哑光月银；白天清透白瓷 + 鲜活薄荷中心圆钮）
 */
export function LuxeDock({
  activeTab,
  onSelectTab,
  onCenterPatrol,
  patrolling,
}: LuxeDockProps) {
  const { isDark } = useAppTheme();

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
          active
            ? isDark
              ? "text-[#08090C]"
              : "text-white"
            : isDark
            ? "text-white/50 hover:text-white"
            : "text-[#646B7A] hover:text-[#0E1016]"
        }`}
      >
        {active && (
          <motion.span
            layoutId="appleDockPill"
            transition={{ type: "spring", stiffness: 460, damping: 30 }}
            className={`absolute inset-0 rounded-full ${
              isDark
                ? "bg-[#E8EBF2] shadow-[0_6px_18px_-4px_rgba(255,255,255,0.28)]"
                : "bg-[#0E1016] shadow-[0_8px_18px_-4px_rgba(14,16,22,0.45)]"
            }`}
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
        className={`pointer-events-auto relative w-full max-w-[348px] h-[58px] rounded-full backdrop-blur-2xl flex items-center justify-between px-2 transition-colors ${
          isDark
            ? "bg-[#11131A]/[0.92] border border-white/[0.12] shadow-[0_22px_44px_-10px_rgba(0,0,0,0.82),inset_0_1px_0.5px_rgba(255,255,255,0.14)]"
            : "bg-white/[0.92] border border-black/[0.08] shadow-[0_20px_42px_-12px_rgba(15,23,42,0.22),inset_0_1px_0.5px_rgba(255,255,255,1)]"
        }`}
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
          className={`relative -mt-3 w-[44px] h-[44px] rounded-full flex items-center justify-center disabled:opacity-65 transition-colors ${
            isDark
              ? "bg-[#232834] text-[#EDF0F5] border border-white/20 shadow-[0_10px_22px_-4px_rgba(0,0,0,0.75),inset_0_1px_1px_rgba(255,255,255,0.22)]"
              : "bg-gradient-to-br from-[#7CEFB7] to-[#34D399] text-[#06070A] border border-white/70 shadow-[0_10px_24px_-4px_rgba(52,211,153,0.58),inset_0_1px_1px_rgba(255,255,255,0.8)]"
          }`}
        >
          <RefreshCw className={`w-[17px] h-[17px] stroke-[2.3] ${patrolling ? "animate-spin" : ""}`} />
        </motion.button>

        <div className="flex items-center gap-0.5">{rightItems.map(renderTab)}</div>
      </nav>
    </div>
  );
}
