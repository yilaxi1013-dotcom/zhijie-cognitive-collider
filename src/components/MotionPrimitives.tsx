"use client";

import React, { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowUpRight } from "lucide-react";
import { useAppTheme } from "./ThemeContext";

/**
 * 精密数字滚轮动画（Apple Stock / Watch 级丝滑数字跳动）
 */
export function NumberTicker({
  value,
  duration = 650,
  padZero = false,
  className = "",
}: {
  value: number;
  duration?: number;
  padZero?: boolean;
  className?: string;
}) {
  const [display, setDisplay] = useState(value);
  const fromRef = useRef(value);

  useEffect(() => {
    const startVal = fromRef.current;
    const endVal = value;
    if (startVal === endVal) {
      setDisplay(endVal);
      return;
    }
    const started = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const t = Math.min(1, (now - started) / duration);
      // Apple ease-out quint
      const eased = 1 - Math.pow(1 - t, 4);
      const next = Math.round(startVal + (endVal - startVal) * eased);
      setDisplay(next);
      if (t < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        fromRef.current = endVal;
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [value, duration]);

  const text = padZero ? String(display).padStart(2, "0") : String(display);
  return <span className={`tabular-nums ${className}`}>{text}</span>;
}

/**
 * 3D 磁吸微倾 + 指针随动光学高光卡（Apple VisionOS / Leica 哑光金属高光）
 */
export function SpotlightCard({
  children,
  className = "",
  spotlightColor = "rgba(96, 165, 250, 0.18)",
  tilt = true,
  onClick,
}: {
  children: React.ReactNode;
  className?: string;
  spotlightColor?: string;
  tilt?: boolean;
  onClick?: () => void;
}) {
  const cardRef = useRef<HTMLDivElement | null>(null);
  const [spot, setSpot] = useState({ x: 50, y: 30, active: false });
  const [rot, setRot] = useState({ rx: 0, ry: 0 });

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = cardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const xPct = ((e.clientX - rect.left) / rect.width) * 100;
    const yPct = ((e.clientY - rect.top) / rect.height) * 100;
    setSpot({ x: xPct, y: yPct, active: true });
    if (tilt) {
      const ry = ((xPct - 50) / 50) * 3.5;
      const rx = -((yPct - 50) / 50) * 3.2;
      setRot({ rx, ry });
    }
  };

  const handlePointerLeave = () => {
    setSpot((s) => ({ ...s, active: false }));
    setRot({ rx: 0, ry: 0 });
  };

  return (
    <motion.div
      ref={cardRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      onClick={onClick}
      animate={{
        rotateX: rot.rx,
        rotateY: rot.ry,
      }}
      transition={{ type: "spring", stiffness: 280, damping: 24, mass: 0.6 }}
      style={{ transformStyle: "preserve-3d", perspective: 900 }}
      className={`relative overflow-hidden ${className}`}
    >
      {/* 动态随动光晕 */}
      <div
        className="pointer-events-none absolute inset-0 transition-opacity duration-300 z-10"
        style={{
          opacity: spot.active ? 1 : 0,
          background: `radial-gradient(240px circle at ${spot.x}% ${spot.y}%, ${spotlightColor}, transparent 72%)`,
        }}
      />
      {children}
    </motion.div>
  );
}

/**
 * 精密发光点阵脉冲条（灵感：Onero & Dashcube LED 分段能量矩阵）
 */
export function SegmentedLedBar({
  segments = 20,
  filledRatio,
  activeColor = "bg-[#34D399] shadow-[0_0_8px_rgba(52,211,153,0.65)]",
  secondaryRatio = 0,
  secondaryColor = "bg-[#FB7185] shadow-[0_0_8px_rgba(251,113,133,0.55)]",
  inactiveColor = "bg-white/[0.12]",
  heightClass = "h-2.5",
}: {
  segments?: number;
  filledRatio: number;
  activeColor?: string;
  secondaryRatio?: number;
  secondaryColor?: string;
  inactiveColor?: string;
  heightClass?: string;
}) {
  const clampedPrimary = Math.max(0, Math.min(1, filledRatio));
  const clampedSecondary = Math.max(0, Math.min(1 - clampedPrimary, secondaryRatio));
  const primaryCount = Math.round(segments * clampedPrimary);
  const secondaryCount = Math.round(segments * clampedSecondary);

  return (
    <div className="flex items-center gap-[3px] w-full">
      {Array.from({ length: segments }).map((_, i) => {
        const isPrimary = i < primaryCount;
        const isSecondary = !isPrimary && i < primaryCount + secondaryCount;
        return (
          <motion.span
            key={i}
            initial={{ scaleY: 0.35, opacity: 0.3 }}
            animate={{ scaleY: 1, opacity: 1 }}
            transition={{
              delay: i * 0.014,
              type: "spring",
              stiffness: 380,
              damping: 26,
            }}
            className={`flex-1 ${heightClass} rounded-[3px] transition-colors duration-300 ${
              isPrimary ? activeColor : isSecondary ? secondaryColor : inactiveColor
            }`}
          />
        );
      })}
    </div>
  );
}

/**
 * 像素点阵 LED 硬件物理拨动开关（精准复刻参考图 3：磨砂玻璃方圆钮 + 激光边缘外辉 + 7×7 像素矩阵图标 + 弹簧滑轨）
 */
const PIXEL_ICONS: Record<"globe" | "filter" | "dual" | "focus", number[][]> = {
  globe: [
    [0, 0, 1, 1, 1, 0, 0],
    [0, 1, 2, 1, 2, 1, 0],
    [1, 2, 1, 1, 1, 2, 1],
    [1, 1, 1, 2, 1, 1, 1],
    [1, 2, 1, 1, 1, 2, 1],
    [0, 1, 2, 1, 2, 1, 0],
    [0, 0, 1, 1, 1, 0, 0],
  ],
  filter: [
    [1, 1, 1, 1, 1, 1, 1],
    [0, 1, 2, 1, 2, 1, 0],
    [0, 0, 1, 1, 1, 0, 0],
    [0, 0, 1, 2, 1, 0, 0],
    [0, 0, 0, 1, 0, 0, 0],
    [0, 0, 0, 1, 0, 0, 0],
    [0, 0, 1, 1, 1, 0, 0],
  ],
  dual: [
    [0, 1, 1, 0, 1, 1, 0],
    [1, 1, 2, 0, 2, 1, 1],
    [1, 2, 1, 1, 1, 2, 1],
    [0, 0, 1, 2, 1, 0, 0],
    [1, 2, 1, 1, 1, 2, 1],
    [1, 1, 2, 0, 2, 1, 1],
    [0, 1, 1, 0, 1, 1, 0],
  ],
  focus: [
    [0, 0, 0, 1, 0, 0, 0],
    [0, 0, 1, 1, 0, 0, 0],
    [0, 1, 1, 2, 1, 0, 0],
    [1, 1, 1, 1, 1, 1, 0],
    [0, 0, 0, 1, 1, 0, 0],
    [0, 0, 1, 1, 0, 0, 0],
    [0, 0, 1, 0, 0, 0, 0],
  ],
};

function PixelMatrixGlyph({
  kind,
  glowColor,
}: {
  kind: keyof typeof PIXEL_ICONS;
  glowColor: string;
}) {
  const grid = PIXEL_ICONS[kind];
  return (
    <svg viewBox="0 0 28 28" className="w-[20px] h-[20px] shrink-0">
      {grid.map((row, r) =>
        row.map((cell, c) =>
          cell === 0 ? null : (
            <rect
              key={`${r}-${c}`}
              x={c * 4 + 0.5}
              y={r * 4 + 0.5}
              width={2.8}
              height={2.8}
              rx={0.6}
              fill={cell === 1 ? "#FFFFFF" : glowColor}
              fillOpacity={cell === 1 ? 0.96 : 0.45}
            />
          )
        )
      )}
    </svg>
  );
}

export function PixelLedSwitch({
  isRight,
  onToggle,
  leftLabel,
  rightLabel,
  leftGlyph = "globe",
  rightGlyph = "filter",
  compact = false,
}: {
  isRight: boolean;
  onToggle: (nextRight: boolean) => void;
  leftLabel: string;
  rightLabel: string;
  leftGlyph?: keyof typeof PIXEL_ICONS;
  rightGlyph?: keyof typeof PIXEL_ICONS;
  compact?: boolean;
}) {
  const { isDark } = useAppTheme();

  return (
    <div
      role="group"
      aria-label={`${leftLabel} / ${rightLabel}`}
      className={`relative rounded-[20px] p-1 grid grid-cols-2 items-center transition-colors ${
        compact ? "h-[40px]" : "h-[46px]"
      } ${
        isDark
          ? "bg-[#050609] border border-white/[0.1] shadow-[inset_0_2px_10px_rgba(0,0,0,0.85)]"
          : "bg-[#EAECEF] border border-black/[0.06] shadow-[inset_0_1px_4px_rgba(15,23,42,0.08)]"
      }`}
    >
      {/* 左选项 */}
      <button
        type="button"
        onClick={() => onToggle(false)}
        className="relative z-10 h-full rounded-[16px] flex items-center justify-center gap-2 px-2.5 transition-colors select-none"
      >
        {!isRight && (
          <motion.span
            layoutId={`pixelLedKnob-${leftLabel}-${rightLabel}`}
            transition={{ type: "spring", stiffness: 460, damping: 32 }}
            className="absolute inset-0 rounded-[15px] led-knob-blue -z-10"
          />
        )}
        <PixelMatrixGlyph
          kind={leftGlyph}
          glowColor={
            !isRight
              ? isDark
                ? "#CBD5E1"
                : "#E0E7FF"
              : isDark
              ? "#64748B"
              : "#94A3B8"
          }
        />
        <span
          className={`text-[12px] tracking-[-0.01em] ${
            !isRight
              ? "font-semibold text-white"
              : isDark
              ? "font-medium text-white/45 hover:text-white/75"
              : "font-medium text-[#525866] hover:text-[#0E1016]"
          }`}
        >
          {leftLabel}
        </span>
      </button>

      {/* 右选项 */}
      <button
        type="button"
        onClick={() => onToggle(true)}
        className="relative z-10 h-full rounded-[16px] flex items-center justify-center gap-2 px-2.5 transition-colors select-none"
      >
        {isRight && (
          <motion.span
            layoutId={`pixelLedKnob-${leftLabel}-${rightLabel}`}
            transition={{ type: "spring", stiffness: 460, damping: 32 }}
            className="absolute inset-0 rounded-[15px] led-knob-mint -z-10"
          />
        )}
        <PixelMatrixGlyph
          kind={rightGlyph}
          glowColor={
            isRight
              ? isDark
                ? "#A7C8BA"
                : "#D1FAE5"
              : isDark
              ? "#64748B"
              : "#94A3B8"
          }
        />
        <span
          className={`text-[12px] tracking-[-0.01em] ${
            isRight
              ? "font-semibold text-white"
              : isDark
              ? "font-medium text-white/45 hover:text-white/75"
              : "font-medium text-[#525866] hover:text-[#0E1016]"
          }`}
        >
          {rightLabel}
        </span>
      </button>
    </div>
  );
}

/**
 * 多巴胺叠层手风琴卡：
 * - 白天模式：高饱和酸橙 / 珊瑚橙 / 薄荷绿 / 电光紫鲜活卡片叠
 * - 黑夜模式：极简低饱和哑光钛灰 / 静谧青石 / 雾松灰 / 暮紫灰（零刺眼鲜艳色！）
 */
export interface StackedDeckItem {
  id: string;
  title: string;
  tag: string;
  preview: string;
  actionLabel: string;
  tone: "lime" | "coral" | "mint" | "violet";
  icon: React.ReactNode;
  disabled?: boolean;
  onAction: () => void;
}

const DECK_TONE_LIGHT: Record<
  StackedDeckItem["tone"],
  { bg: string; border: string; badge: string; text: string; sub: string; iconBg: string; cta: string }
> = {
  lime: {
    bg: "bg-gradient-to-br from-[#DEF96E] via-[#C8F14B] to-[#AEE22D]",
    border: "border border-black/[0.06]",
    badge: "bg-black/10 text-[#090B10]",
    text: "text-[#090B10]",
    sub: "text-[#090B10]/75",
    iconBg: "bg-black/[0.11] text-[#090B10]",
    cta: "bg-[#090B10] text-white",
  },
  coral: {
    bg: "bg-gradient-to-br from-[#FF864E] via-[#FB6B35] to-[#EA5426]",
    border: "border border-black/[0.06]",
    badge: "bg-black/15 text-[#090B10]",
    text: "text-[#090B10]",
    sub: "text-[#090B10]/80",
    iconBg: "bg-black/[0.12] text-[#090B10]",
    cta: "bg-[#090B10] text-white",
  },
  mint: {
    bg: "bg-gradient-to-br from-[#7CEFB7] via-[#5BD99E] to-[#3AC286]",
    border: "border border-black/[0.06]",
    badge: "bg-black/10 text-[#090B10]",
    text: "text-[#090B10]",
    sub: "text-[#090B10]/75",
    iconBg: "bg-black/[0.11] text-[#090B10]",
    cta: "bg-[#090B10] text-white",
  },
  violet: {
    bg: "bg-gradient-to-br from-[#B89EFF] via-[#9D7DFA] to-[#8360F2]",
    border: "border border-black/[0.06]",
    badge: "bg-black/15 text-[#090B10]",
    text: "text-[#090B10]",
    sub: "text-[#090B10]/80",
    iconBg: "bg-black/[0.12] text-[#090B10]",
    cta: "bg-[#090B10] text-white",
  },
};

const DECK_TONE_DARK: Record<
  StackedDeckItem["tone"],
  { bg: string; border: string; badge: string; text: string; sub: string; iconBg: string; cta: string }
> = {
  lime: {
    bg: "bg-gradient-to-br from-[#1C1F27] to-[#13151B]",
    border: "border border-white/[0.09]",
    badge: "bg-white/[0.08] text-white/75",
    text: "text-[#EDF0F5]",
    sub: "text-white/55",
    iconBg: "bg-white/[0.08] text-white/80",
    cta: "bg-[#E4E7EE] text-[#0A0B0F]",
  },
  coral: {
    bg: "bg-gradient-to-br from-[#1E1A1E] to-[#141216]",
    border: "border border-white/[0.09]",
    badge: "bg-white/[0.08] text-white/75",
    text: "text-[#EDF0F5]",
    sub: "text-white/55",
    iconBg: "bg-white/[0.08] text-white/80",
    cta: "bg-[#E4E7EE] text-[#0A0B0F]",
  },
  mint: {
    bg: "bg-gradient-to-br from-[#161E1D] to-[#101616]",
    border: "border border-white/[0.09]",
    badge: "bg-white/[0.08] text-white/75",
    text: "text-[#EDF0F5]",
    sub: "text-white/55",
    iconBg: "bg-white/[0.08] text-white/80",
    cta: "bg-[#E4E7EE] text-[#0A0B0F]",
  },
  violet: {
    bg: "bg-gradient-to-br from-[#1B1A24] to-[#121219]",
    border: "border border-white/[0.09]",
    badge: "bg-white/[0.08] text-white/75",
    text: "text-[#EDF0F5]",
    sub: "text-white/55",
    iconBg: "bg-white/[0.08] text-white/80",
    cta: "bg-[#E4E7EE] text-[#0A0B0F]",
  },
};

export function StackedColorDeck({ items }: { items: StackedDeckItem[] }) {
  const { isDark } = useAppTheme();
  const [expandedId, setExpandedId] = useState<string>(items[0]?.id ?? "");

  return (
    <div className="relative pt-0.5">
      {items.map((item, idx) => {
        const isOpen = expandedId === item.id;
        const st = isDark ? DECK_TONE_DARK[item.tone] : DECK_TONE_LIGHT[item.tone];
        return (
          <motion.div
            key={item.id}
            layout
            transition={{ type: "spring", stiffness: 420, damping: 32 }}
            onClick={() => setExpandedId(item.id)}
            style={{ zIndex: idx + 1 }}
            className={`relative rounded-[24px] px-4 transition-shadow cursor-pointer select-none ${
              isDark
                ? "shadow-[0_-10px_22px_-12px_rgba(0,0,0,0.78)]"
                : "shadow-[0_-8px_20px_-12px_rgba(15,23,42,0.22)]"
            } ${idx > 0 ? "-mt-3.5" : ""} ${
              isOpen ? "py-3.5 pb-6" : "py-3 pb-5 hover:-translate-y-1"
            } ${st.bg} ${st.border}`}
          >
            <div className="flex items-center justify-between gap-2.5">
              <div className="flex items-center gap-2.5 min-w-0">
                <span className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 ${st.iconBg}`}>
                  {item.icon}
                </span>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className={`text-[13.5px] font-bold tracking-[-0.02em] truncate ${st.text}`}>
                      {item.title}
                    </span>
                    <span className={`px-1.5 py-0.5 rounded-full font-mono text-[9.5px] font-semibold shrink-0 ${st.badge}`}>
                      {item.tag}
                    </span>
                  </div>
                </div>
              </div>

              <button
                type="button"
                disabled={item.disabled}
                onClick={(e) => {
                  e.stopPropagation();
                  item.onAction();
                }}
                aria-label={item.actionLabel}
                title={item.actionLabel}
                className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 shadow-sm tactile-press disabled:opacity-45 ${st.cta}`}
              >
                <ArrowUpRight className="w-4 h-4" />
              </button>
            </div>

            <AnimatePresence initial={false}>
              {isOpen && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                  className="overflow-hidden"
                >
                  <div className="pt-2.5 flex items-end justify-between gap-2.5">
                    <p className={`text-[11.5px] leading-[1.52] font-medium line-clamp-2 flex-1 ${st.sub}`}>
                      {item.preview}
                    </p>
                    <button
                      type="button"
                      disabled={item.disabled}
                      onClick={(e) => {
                        e.stopPropagation();
                        item.onAction();
                      }}
                      className={`px-2.5 py-1 rounded-full text-[10.5px] font-semibold shrink-0 tactile-press disabled:opacity-45 ${st.cta}`}
                    >
                      {item.actionLabel}
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        );
      })}
    </div>
  );
}

/**
 * 触控发光灯罩档位滑块（黑夜克制月银/青钢/暖砂，白天鲜活薄荷/电光紫/落日金！）
 */
export function TactileGlowIntensityControl({
  value,
  onChange,
}: {
  value: "light" | "standard" | "sprint";
  onChange: (next: "light" | "standard" | "sprint") => void;
}) {
  const { isDark } = useAppTheme();

  const levels: Array<{
    id: "light" | "standard" | "sprint";
    label: string;
    pct: number;
    glow: string;
    bar: string;
  }> = isDark
    ? [
        {
          id: "light",
          label: "轻量 30m",
          pct: 36,
          glow: "rgba(148, 179, 166, 0.25)",
          bar: "from-[#5A756B] to-[#87A89B]",
        },
        {
          id: "standard",
          label: "标准 1-2h",
          pct: 68,
          glow: "rgba(148, 163, 184, 0.3)",
          bar: "from-[#64748B] to-[#A6B4C8]",
        },
        {
          id: "sprint",
          label: "冲刺 3h+",
          pct: 100,
          glow: "rgba(196, 174, 140, 0.32)",
          bar: "from-[#8C7B63] to-[#C9B69A]",
        },
      ]
    : [
        {
          id: "light",
          label: "轻量 30m",
          pct: 36,
          glow: "rgba(52, 211, 153, 0.45)",
          bar: "from-[#34D399] to-[#6EE7A8]",
        },
        {
          id: "standard",
          label: "标准 1-2h",
          pct: 68,
          glow: "rgba(139, 92, 246, 0.5)",
          bar: "from-[#6366F1] to-[#A78BFA]",
        },
        {
          id: "sprint",
          label: "冲刺 3h+",
          pct: 100,
          glow: "rgba(251, 146, 60, 0.55)",
          bar: "from-[#FB7185] via-[#FB923C] to-[#FBBF24]",
        },
      ];

  const cur = levels.find((l) => l.id === value) ?? levels[1];

  return (
    <div
      className={`rounded-[20px] p-3 flex items-center gap-3 border transition-colors ${
        isDark
          ? "bg-[#0C0E14] border-white/[0.08]"
          : "bg-[#F5F6FA] border-black/[0.06]"
      }`}
    >
      {/* 动态物理发光微缩灯柱 */}
      <div
        className={`relative w-10 h-12 rounded-[14px] border flex flex-col items-center justify-end p-1 overflow-hidden shrink-0 ${
          isDark ? "bg-[#151822] border-white/10" : "bg-white border-black/[0.07]"
        }`}
      >
        <motion.div
          animate={{ height: `${cur.pct}%` }}
          transition={{ type: "spring", stiffness: 360, damping: 28 }}
          style={{ boxShadow: `0 0 14px ${cur.glow}` }}
          className={`w-full rounded-[10px] bg-gradient-to-t ${cur.bar}`}
        />
        <span
          className={`absolute inset-0 flex items-center justify-center font-mono text-[9.5px] font-bold drop-shadow ${
            isDark ? "text-white" : "text-[#0E1016]"
          }`}
        >
          {cur.pct}%
        </span>
      </div>

      {/* 右侧三档触控滑轨 */}
      <div className="flex-1 min-w-0 space-y-2">
        <div className="flex items-center justify-between">
          <span className={`text-[11px] font-medium ${isDark ? "text-white/55" : "text-[#5A6170]"}`}>
            投入强度
          </span>
          <span className={`font-mono text-[11px] font-semibold ${isDark ? "text-white" : "text-[#0E1016]"}`}>
            {cur.label}
          </span>
        </div>
        <div
          className={`grid grid-cols-3 gap-1.5 p-1 rounded-full border ${
            isDark
              ? "bg-white/[0.05] border-white/[0.08]"
              : "bg-white border-black/[0.06]"
          }`}
        >
          {levels.map((lv) => {
            const active = lv.id === value;
            return (
              <button
                key={lv.id}
                type="button"
                onClick={() => onChange(lv.id)}
                className={`relative py-1 rounded-full text-[10.5px] transition-colors isolate ${
                  active
                    ? isDark
                      ? "text-[#08090C] font-bold"
                      : "text-white font-bold"
                    : isDark
                    ? "text-white/60 hover:text-white font-medium"
                    : "text-[#5A6170] hover:text-[#0E1016] font-medium"
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="glowIntensityPill"
                    transition={{ type: "spring", stiffness: 460, damping: 32 }}
                    className={`absolute inset-0 rounded-full bg-gradient-to-r ${lv.bar} z-0 shadow-sm`}
                  />
                )}
                <span className="relative z-10">{lv.label.split(" ")[0]}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
