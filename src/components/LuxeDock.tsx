"use client";

import React from "react";
import { motion } from "framer-motion";
import { useAppTheme } from "./ThemeContext";

export type LuxeTabId = "briefing" | "blueprint" | "campaigns" | "passport";

interface LuxeDockProps {
  activeTab: LuxeTabId;
  onSelectTab: (tab: LuxeTabId) => void;
  onCenterPatrol: () => void;
  patrolling: boolean;
}

/** 定制级极简双层质感 SVG 图标（仅升级图标精工度，保持底栏排版与配色不变） */
function HomePrismIcon({ active }: { active: boolean }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className="w-[18px] h-[18px]" aria-hidden="true">
      <circle
        cx="12"
        cy="12"
        r="8.75"
        stroke="currentColor"
        strokeWidth="1.45"
        strokeDasharray="24 7"
        strokeLinecap="round"
        opacity={active ? 0.55 : 0.42}
      />
      <path
        d="M12 5.2L13.95 10.05L18.8 12L13.95 13.95L12 18.8L10.05 13.95L5.2 12L10.05 10.05L12 5.2Z"
        fill="currentColor"
        fillOpacity={active ? 0.95 : 0.16}
        stroke="currentColor"
        strokeWidth="1.55"
        strokeLinejoin="round"
      />
      <circle
        cx="12"
        cy="12"
        r="1.35"
        fill={active ? "currentColor" : "none"}
        opacity={active ? 0.28 : 0}
      />
    </svg>
  );
}

function ExploreAstrolabeIcon({ active }: { active: boolean }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className="w-[18px] h-[18px]" aria-hidden="true">
      <circle
        cx="12"
        cy="12"
        r="8.5"
        stroke="currentColor"
        strokeWidth="1.65"
        fill="currentColor"
        fillOpacity={active ? 0.14 : 0.04}
      />
      <path
        d="M12 3.5V5.3M12 18.7V20.5M3.5 12H5.3M18.7 12H20.5"
        stroke="currentColor"
        strokeWidth="1.45"
        strokeLinecap="round"
        opacity={active ? 0.85 : 0.5}
      />
      <path
        d="M15.4 8.6L13.45 13.45L8.6 15.4L10.55 10.55L15.4 8.6Z"
        fill="currentColor"
        fillOpacity={active ? 1 : 0.2}
        stroke="currentColor"
        strokeWidth="1.45"
        strokeLinejoin="round"
      />
      <circle cx="12" cy="12" r="1.05" fill="currentColor" opacity={active ? 0.35 : 0.85} />
    </svg>
  );
}

function OrbitSyncIcon({ spinning }: { spinning: boolean }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      className={`w-[19px] h-[19px] ${spinning ? "animate-spin" : ""}`}
      aria-hidden="true"
    >
      <path
        d="M19.2 10.3A7.4 7.4 0 0 0 6.8 6.8L5.4 8.2"
        stroke="currentColor"
        strokeWidth="1.95"
        strokeLinecap="round"
      />
      <path
        d="M16.9 6.3L19.6 10.5L15.1 10.1"
        stroke="currentColor"
        strokeWidth="1.85"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M4.8 13.7A7.4 7.4 0 0 0 17.2 17.2L18.6 15.8"
        stroke="currentColor"
        strokeWidth="1.95"
        strokeLinecap="round"
      />
      <path
        d="M7.1 17.7L4.4 13.5L8.9 13.9"
        stroke="currentColor"
        strokeWidth="1.85"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="12" cy="12" r="2.1" fill="currentColor" opacity="0.88" />
    </svg>
  );
}

function PlanMatrixIcon({ active }: { active: boolean }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className="w-[18px] h-[18px]" aria-hidden="true">
      <rect
        x="4.2"
        y="5.5"
        width="15.6"
        height="14.3"
        rx="4"
        fill="currentColor"
        fillOpacity={active ? 0.16 : 0.04}
        stroke="currentColor"
        strokeWidth="1.65"
      />
      <path
        d="M8.5 3.6V6.4M15.5 3.6V6.4"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
      />
      <circle cx="9.2" cy="11.2" r="1.45" fill="currentColor" />
      <circle cx="14.8" cy="11.2" r="1.45" fill="currentColor" opacity={active ? 0.95 : 0.45} />
      <circle cx="9.2" cy="15.6" r="1.45" fill="currentColor" opacity={active ? 0.65 : 0.45} />
      <rect x="13.2" y="14.2" width="3.4" height="2.8" rx="1.4" fill="currentColor" />
    </svg>
  );
}

function PassportCrestIcon({ active }: { active: boolean }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className="w-[18px] h-[18px]" aria-hidden="true">
      <path
        d="M12 3.4L18.8 6.1C19.2 6.26 19.5 6.66 19.5 7.1V12.2C19.5 16.45 16.25 19.35 12.38 20.68C12.14 20.76 11.86 20.76 11.62 20.68C7.75 19.35 4.5 16.45 4.5 12.2V7.1C4.5 6.66 4.8 6.26 5.2 6.1L12 3.4Z"
        fill="currentColor"
        fillOpacity={active ? 0.18 : 0.05}
        stroke="currentColor"
        strokeWidth="1.65"
        strokeLinejoin="round"
      />
      <path
        d="M12 8.1L14.9 11.8L12 15.5L9.1 11.8L12 8.1Z"
        fill="currentColor"
        fillOpacity={active ? 0.95 : 0.22}
        stroke="currentColor"
        strokeWidth="1.45"
        strokeLinejoin="round"
      />
    </svg>
  );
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

  const leftItems: Array<{
    id: LuxeTabId;
    label: string;
    renderIcon: (active: boolean) => React.ReactNode;
  }> = [
    { id: "briefing", label: "首页", renderIcon: (a) => <HomePrismIcon active={a} /> },
    { id: "blueprint", label: "探索", renderIcon: (a) => <ExploreAstrolabeIcon active={a} /> },
  ];

  const rightItems: Array<{
    id: LuxeTabId;
    label: string;
    renderIcon: (active: boolean) => React.ReactNode;
  }> = [
    { id: "campaigns", label: "计划", renderIcon: (a) => <PlanMatrixIcon active={a} /> },
    { id: "passport", label: "我的", renderIcon: (a) => <PassportCrestIcon active={a} /> },
  ];

  const renderTab = (item: {
    id: LuxeTabId;
    label: string;
    renderIcon: (active: boolean) => React.ReactNode;
  }) => {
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
          {item.renderIcon(active)}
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
          <OrbitSyncIcon spinning={patrolling} />
        </motion.button>

        <div className="flex items-center gap-0.5">{rightItems.map(renderTab)}</div>
      </nav>
    </div>
  );
}
