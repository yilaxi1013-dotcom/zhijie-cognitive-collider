"use client";

import React from "react";
import { motion } from "framer-motion";
import { BarChart3, Compass, Home, RefreshCw, Settings } from "lucide-react";

export type LuxeTabId = "briefing" | "blueprint" | "campaigns" | "tokenpay";

/**
 * 《黑豹 · PANTHER》iOS 26 真正清澈透明玻璃悬浮底栏（雪瓷亮白底版）
 * - 纯净无染的清透水滴白玻璃浮在亮白画布之上，滚动卡片与彩色徽标直接穿透折射
 * - 中央巡检球为纯清澈透明水晶透镜 + 犀利黑豹琥珀金瞳徽标，按压带 Q 弹回弹
 */
export function LuxeDock({
  activeTab,
  onSelectTab,
  onCenterPatrol,
  patrolling,
}: {
  activeTab: LuxeTabId;
  onSelectTab: (tab: LuxeTabId) => void;
  onCenterPatrol: () => void;
  patrolling: boolean;
}) {
  const leftItems: Array<{
    id: LuxeTabId;
    label: string;
    renderIcon: (active: boolean) => React.ReactNode;
  }> = [
    {
      id: "briefing",
      label: "晨报",
      renderIcon: (active) =>
        active ? (
          <svg viewBox="0 0 24 24" className="w-[19px] h-[19px]" aria-hidden="true">
            <path
              d="M3.6 10.6L12 3.6l8.4 7a1 1 0 0 1 .36.77v8.23a1.4 1.4 0 0 1-1.4 1.4h-4.7v-5.6a1.1 1.1 0 0 0-1.1-1.1h-3.12a1.1 1.1 0 0 0-1.1 1.1V21h-4.7a1.4 1.4 0 0 1-1.4-1.4v-8.23a1 1 0 0 1 .36-.77Z"
              fill="#0F172A"
            />
          </svg>
        ) : (
          <Home className="w-[18.5px] h-[18.5px] stroke-[1.7]" />
        ),
    },
    {
      id: "blueprint",
      label: "定制",
      renderIcon: (active) => (
        <Compass
          className={`w-[18.5px] h-[18.5px] ${
            active ? "stroke-[2.2] text-[#2563EB]" : "stroke-[1.7]"
          }`}
        />
      ),
    },
  ];

  const rightItems: Array<{
    id: LuxeTabId;
    label: string;
    renderIcon: (active: boolean) => React.ReactNode;
  }> = [
    {
      id: "campaigns",
      label: "战役",
      renderIcon: (active) => (
        <BarChart3
          className={`w-[18.5px] h-[18.5px] ${
            active ? "stroke-[2.2] text-[#059669]" : "stroke-[1.7]"
          }`}
        />
      ),
    },
    {
      id: "tokenpay",
      label: "订阅",
      renderIcon: (active) => (
        <Settings
          className={`w-[18.5px] h-[18.5px] ${
            active ? "stroke-[2.2] text-[#0F172A]" : "stroke-[1.7]"
          }`}
        />
      ),
    },
  ];

  const renderTabButton = (item: (typeof leftItems)[number]) => {
    const active = activeTab === item.id;
    return (
      <motion.button
        key={item.id}
        type="button"
        onClick={() => onSelectTab(item.id)}
        whileTap={{ scale: 0.88 }}
        transition={{ type: "spring", stiffness: 520, damping: 22 }}
        className={`relative h-[50px] flex flex-col items-center justify-center gap-0.5 rounded-full transition-colors focus:outline-none ${
          active ? "text-[#0F172A]" : "text-slate-500 hover:text-[#0F172A]"
        }`}
      >
        {/* Q 弹清澈白水晶选中水滴气泡 */}
        {active && (
          <motion.span
            layoutId="pantherSnowGlassBubble"
            transition={{ type: "spring", stiffness: 420, damping: 26, mass: 0.78 }}
            className="pointer-events-none absolute inset-x-1 inset-y-1 rounded-full"
            style={{
              background:
                "linear-gradient(180deg, rgba(255,255,255,0.92) 0%, rgba(255,255,255,0.68) 100%)",
              boxShadow:
                "inset 0 1.5px 1.5px #ffffff, 0 4px 12px -2px rgba(15,23,42,0.12), 0 1px 2px rgba(15,23,42,0.06)",
            }}
          />
        )}
        <span className="relative z-10">{item.renderIcon(active)}</span>
        <span
          className={`relative z-10 text-[10px] leading-none tracking-[0.02em] ${
            active ? "font-semibold text-[#0F172A]" : "font-medium"
          }`}
        >
          {item.label}
        </span>
      </motion.button>
    );
  };

  return (
    <nav className="absolute bottom-3.5 inset-x-0 z-30 px-4 pointer-events-none">
      <div className="relative pointer-events-auto mx-auto max-w-[356px]">
        {/* 清澈无边框透明液态玻璃悬浮胶囊 */}
        <div
          className="relative rounded-full px-2 py-1.5 grid grid-cols-[1fr_1fr_62px_1fr_1fr] items-center"
          style={{
            background:
              "linear-gradient(180deg, rgba(255,255,255,0.68) 0%, rgba(255,255,255,0.44) 52%, rgba(255,255,255,0.60) 100%)",
            backdropFilter: "blur(24px) saturate(190%)",
            WebkitBackdropFilter: "blur(24px) saturate(190%)",
            boxShadow:
              "inset 0 1.5px 2px rgba(255,255,255,0.96), inset 0 -2px 5px rgba(15,23,42,0.05), 0 16px 38px -8px rgba(15,23,42,0.18), 0 4px 12px -2px rgba(15,23,42,0.08)",
          }}
        >
          {leftItems.map(renderTabButton)}

          {/* 中央：清澈透明水晶透镜球 + 犀利黑豹琥珀金瞳徽标 */}
          <div className="relative flex items-center justify-center h-[50px]">
            <motion.button
              type="button"
              disabled={patrolling}
              onClick={onCenterPatrol}
              whileHover={{ scale: 1.08, y: -2 }}
              whileTap={{ scale: 0.86, y: 1 }}
              transition={{ type: "spring", stiffness: 460, damping: 18 }}
              title="轻点启动黑豹全网实时巡检"
              aria-label="黑豹实时巡检"
              className="relative -translate-y-1 w-[52px] h-[52px] rounded-full flex items-center justify-center focus:outline-none disabled:opacity-75"
              style={{
                background:
                  "radial-gradient(125% 110% at 32% 18%, rgba(255,255,255,0.95) 0%, rgba(248,250,252,0.78) 54%, rgba(226,232,240,0.64) 100%)",
                backdropFilter: "blur(22px) saturate(200%)",
                WebkitBackdropFilter: "blur(22px) saturate(200%)",
                boxShadow:
                  "inset 0 2px 3px #ffffff, inset 0 -2px 5px rgba(15,23,42,0.09), 0 10px 24px -6px rgba(15,23,42,0.24), 0 2px 6px rgba(15,23,42,0.10)",
              }}
            >
              <span
                aria-hidden="true"
                className="pointer-events-none absolute top-[4px] left-1/2 -translate-x-1/2 w-[26px] h-[11px] rounded-full opacity-90"
                style={{
                  background:
                    "radial-gradient(ellipse at center, #ffffff 0%, rgba(255,255,255,0) 78%)",
                }}
              />

              {patrolling ? (
                <>
                  <span className="pointer-events-none absolute inset-0 rounded-full bg-blue-500/20 animate-ping" />
                  <RefreshCw className="relative z-10 w-5 h-5 text-[#2563EB] animate-spin" />
                </>
              ) : (
                <svg
                  viewBox="0 0 64 64"
                  className="relative z-10 w-[29px] h-[29px] drop-shadow-[0_2px_6px_rgba(15,23,42,0.18)]"
                  aria-hidden="true"
                >
                  <defs>
                    <linearGradient id="dockPantherJet" x1="0%" y1="0%" x2="0%" y2="100%">
                      <stop offset="0%" stopColor="#1E2430" />
                      <stop offset="100%" stopColor="#090B10" />
                    </linearGradient>
                  </defs>
                  <path
                    d="M12 16L24 22.5L32 19.5L40 22.5L52 16L48 28.5L52.5 36.5L43 46.5L32 52.5L21 46.5L11.5 36.5L16 28.5L12 16Z"
                    fill="url(#dockPantherJet)"
                  />
                  <path d="M32 19.5L40 22.5L48 28.5L32 39.5Z" fill="rgba(255,255,255,0.08)" />
                  <path d="M19.5 31.2L28.2 33.4L25.4 36.2L20.4 34.4Z" fill="#050608" />
                  <path d="M44.5 31.2L35.8 33.4L38.6 36.2L43.6 34.4Z" fill="#050608" />
                  <circle cx="24.2" cy="33.8" r="1.6" fill="#F59E0B" />
                  <circle cx="39.8" cy="33.8" r="1.6" fill="#F59E0B" />
                  <path d="M29 41.2L32 39.5L35 41.2L32 44.6Z" fill="#334155" />
                </svg>
              )}
            </motion.button>
          </div>

          {rightItems.map(renderTabButton)}
        </div>
      </div>
    </nav>
  );
}
