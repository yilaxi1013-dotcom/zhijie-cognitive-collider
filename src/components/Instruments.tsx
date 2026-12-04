"use client";

import React from "react";

/**
 * 原创《黑豹 · PANTHER》45 刻度瑞士高定半圆精密表盘（支持亮白雪瓷态 + 黑曜黑卡态）
 * 宝石三色流光弧（翡翠绿 #10B981 → 冰川钴蓝 #2563EB → 黑豹琥珀金 #F59E0B），干净克制高级！
 */
export function PantherHorizonDial({
  percent,
  valueText,
  unitText,
  subtitle,
  leftFoot,
  rightFoot,
  onClick,
  compact = false,
  variant = "light",
}: {
  percent: number;
  valueText: string;
  unitText?: string;
  subtitle: string;
  leftFoot?: string;
  rightFoot?: string;
  onClick?: () => void;
  compact?: boolean;
  variant?: "light" | "dark";
}) {
  const isDark = variant === "dark";
  const clamped = Math.max(4, Math.min(100, percent));
  const cx = 130;
  const cy = 114;
  const rArc = 88;
  const rTickOuter = 104;
  const arcLen = Math.PI * rArc;
  const dashOffset = arcLen * (1 - clamped / 100);
  const gradId = isDark ? "pantherDialSweepDark" : "pantherDialSweepLight";
  const haloId = isDark ? "pantherDialHaloDark" : "pantherDialHaloLight";

  const ticks = Array.from({ length: 45 }, (_, i) => {
    const ratio = i / 44;
    const angle = Math.PI * (1 - ratio);
    const isMajor = i % 11 === 0;
    const isPassed = ratio * 100 <= clamped;
    const rInner = isMajor ? rTickOuter - 8.5 : rTickOuter - 4.5;
    return {
      x1: cx + rInner * Math.cos(angle),
      y1: cy - rInner * Math.sin(angle),
      x2: cx + rTickOuter * Math.cos(angle),
      y2: cy - rTickOuter * Math.sin(angle),
      isMajor,
      isPassed,
    };
  });

  const jewelAngle = Math.PI * (1 - clamped / 100);
  const jewelX = cx + rArc * Math.cos(jewelAngle);
  const jewelY = cy - rArc * Math.sin(jewelAngle);

  const Wrapper = onClick ? "button" : "div";

  return (
    <Wrapper
      type={onClick ? "button" : undefined}
      onClick={onClick}
      className={`relative w-full block text-center select-none focus:outline-none ${
        onClick ? "cursor-pointer tactile-press group" : ""
      }`}
    >
      <div className={`relative mx-auto ${compact ? "max-w-[236px]" : "max-w-[258px]"}`}>
        <svg viewBox="0 0 260 128" className="w-full h-auto overflow-visible">
          <defs>
            <linearGradient id={gradId} x1="0%" y1="100%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#10B981" />
              <stop offset="52%" stopColor={isDark ? "#38BDF8" : "#2563EB"} />
              <stop offset="100%" stopColor="#F59E0B" />
            </linearGradient>
            <radialGradient id={haloId} cx="50%" cy="94%" r="58%">
              <stop
                offset="0%"
                stopColor={isDark ? "rgba(56,189,248,0.16)" : "rgba(37,99,235,0.08)"}
              />
              <stop
                offset="100%"
                stopColor={isDark ? "rgba(15,23,42,0)" : "rgba(255,255,255,0)"}
              />
            </radialGradient>
          </defs>

          <path
            d={`M ${cx - rArc} ${cy} A ${rArc} ${rArc} 0 0 1 ${cx + rArc} ${cy} Z`}
            fill={`url(#${haloId})`}
          />

          {ticks.map((t, idx) => (
            <line
              key={idx}
              x1={t.x1}
              y1={t.y1}
              x2={t.x2}
              y2={t.y2}
              stroke={
                isDark
                  ? t.isPassed
                    ? t.isMajor
                      ? "rgba(255,255,255,0.92)"
                      : "rgba(125,211,252,0.62)"
                    : t.isMajor
                    ? "rgba(255,255,255,0.28)"
                    : "rgba(255,255,255,0.13)"
                  : t.isPassed
                  ? t.isMajor
                    ? "#0F172A"
                    : "rgba(37,99,235,0.55)"
                  : t.isMajor
                  ? "rgba(15,23,42,0.24)"
                  : "rgba(15,23,42,0.11)"
              }
              strokeWidth={t.isMajor ? 1.45 : 0.9}
              strokeLinecap="round"
            />
          ))}

          <path
            d={`M ${cx - rArc} ${cy} A ${rArc} ${rArc} 0 0 1 ${cx + rArc} ${cy}`}
            fill="none"
            stroke={isDark ? "rgba(255,255,255,0.13)" : "rgba(15,23,42,0.08)"}
            strokeWidth="5.2"
            strokeLinecap="round"
          />

          <path
            d={`M ${cx - rArc} ${cy} A ${rArc} ${rArc} 0 0 1 ${cx + rArc} ${cy}`}
            fill="none"
            stroke={`url(#${gradId})`}
            strokeWidth="5.2"
            strokeLinecap="round"
            strokeDasharray={arcLen}
            strokeDashoffset={dashOffset}
            style={{
              transition: "stroke-dashoffset 0.75s cubic-bezier(0.22, 1, 0.36, 1)",
              filter: isDark
                ? "drop-shadow(0 0 8px rgba(56,189,248,0.42))"
                : "drop-shadow(0 2px 6px rgba(37,99,235,0.22))",
            }}
          />

          {/* 黑豹琥珀金宝石指示点 */}
          <circle
            cx={jewelX}
            cy={jewelY}
            r="6.2"
            fill={isDark ? "#0F1116" : "#FFFFFF"}
            stroke="#F59E0B"
            strokeWidth="2.5"
            style={{ filter: "drop-shadow(0 2px 6px rgba(245,158,11,0.55))" }}
          />
          <circle cx={jewelX} cy={jewelY} r="2.1" fill={isDark ? "#FEF3C7" : "#0F172A"} />
        </svg>

        <div className="absolute inset-x-0 bottom-2 flex flex-col items-center pointer-events-none">
          <div className="flex items-baseline gap-0.5">
            <span
              className={`font-mono text-[27px] font-semibold leading-none tracking-[-0.03em] ${
                isDark ? "text-white" : "text-[#0F172A]"
              }`}
            >
              {valueText}
            </span>
            {unitText && (
              <span
                className={`text-[11px] font-medium ${
                  isDark ? "text-white/60" : "text-slate-500"
                }`}
              >
                {unitText}
              </span>
            )}
          </div>
          <div
            className={`text-[10.5px] font-medium mt-1 max-w-[156px] truncate ${
              isDark ? "text-white/65" : "text-slate-600"
            }`}
          >
            {subtitle}
          </div>
        </div>
      </div>

      {(leftFoot || rightFoot) && (
        <div
          className={`flex items-center justify-between px-3 -mt-0.5 text-[10px] font-mono ${
            isDark ? "text-white/45" : "text-slate-400"
          }`}
        >
          <span>{leftFoot}</span>
          <span>{rightFoot}</span>
        </div>
      )}
    </Wrapper>
  );
}

/**
 * 首页曜黑顶冠内的极细丝绸流线（纯银白 + 一缕极克制的琥珀金与冰蓝微光）
 */
export function SilkWavePattern() {
  return (
    <svg
      viewBox="0 0 400 130"
      fill="none"
      className="pointer-events-none absolute inset-0 w-full h-full opacity-80"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="silkStrokeA" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="rgba(255,255,255,0)" />
          <stop offset="46%" stopColor="rgba(255,255,255,0.22)" />
          <stop offset="78%" stopColor="rgba(56,189,248,0.28)" />
          <stop offset="100%" stopColor="rgba(255,255,255,0)" />
        </linearGradient>
        <linearGradient id="silkStrokeB" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="rgba(255,255,255,0)" />
          <stop offset="44%" stopColor="rgba(245,158,11,0.22)" />
          <stop offset="82%" stopColor="rgba(255,255,255,0.12)" />
          <stop offset="100%" stopColor="rgba(255,255,255,0)" />
        </linearGradient>
      </defs>
      <path
        d="M-20 74 C 65 24, 155 112, 245 48 C 305 6, 360 32, 420 14"
        stroke="url(#silkStrokeA)"
        strokeWidth="1.1"
      />
      <path
        d="M-20 92 C 75 40, 165 124, 255 62 C 318 18, 368 48, 420 30"
        stroke="url(#silkStrokeB)"
        strokeWidth="0.9"
      />
      <path
        d="M10 112 C 100 58, 190 130, 280 74 C 340 36, 375 68, 420 50"
        stroke="url(#silkStrokeA)"
        strokeWidth="0.7"
        strokeOpacity="0.55"
      />
    </svg>
  );
}

/**
 * 黑豹通行证黑卡上的 24 格精密宝石电量条（翡翠绿 → 冰川蓝 → 琥珀金）
 */
export function LedEnergyArray({
  percent,
  segments = 24,
}: {
  percent: number;
  segments?: number;
}) {
  const clamped = Math.max(0, Math.min(100, percent));
  const litCount = Math.round((clamped / 100) * segments);

  return (
    <div
      className="grid gap-[3px]"
      style={{ gridTemplateColumns: `repeat(${segments}, minmax(0, 1fr))` }}
    >
      {Array.from({ length: segments }, (_, i) => {
        const lit = i < litCount;
        const ratio = i / Math.max(1, segments - 1);
        const litClass =
          clamped <= 20
            ? "bg-amber-400"
            : ratio < 0.4
            ? "bg-emerald-400"
            : ratio < 0.78
            ? "bg-sky-400"
            : "bg-amber-300 shadow-[0_0_6px_rgba(251,191,36,0.65)]";
        return (
          <span
            key={i}
            className={`h-[6px] rounded-full transition-all duration-300 ${
              lit ? litClass : "bg-white/15"
            }`}
          />
        );
      })}
    </div>
  );
}

/**
 * 定制页亮白极简同心水晶雷达（宝石蓝扫描线 + 翡翠/琥珀星点）
 */
export function ObservatoryRadarArt() {
  return (
    <svg
      viewBox="0 0 220 220"
      className="w-full h-full pointer-events-none select-none"
      aria-hidden="true"
    >
      <defs>
        <radialGradient id="lightRadarGlow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="rgba(37,99,235,0.14)" />
          <stop offset="100%" stopColor="rgba(255,255,255,0)" />
        </radialGradient>
      </defs>
      <circle cx="110" cy="110" r="102" fill="url(#lightRadarGlow)" />
      {[34, 64, 94].map((r) => (
        <circle
          key={r}
          cx="110"
          cy="110"
          r={r}
          fill="none"
          stroke="rgba(15,23,42,0.14)"
          strokeWidth="0.85"
          strokeDasharray={r === 64 ? "2 5" : undefined}
        />
      ))}
      <g className="animate-radar-sweep" style={{ transformOrigin: "110px 110px" }}>
        <line
          x1="110"
          y1="110"
          x2="110"
          y2="16"
          stroke="#2563EB"
          strokeWidth="1.25"
          strokeOpacity="0.88"
        />
      </g>
      <circle cx="148" cy="68" r="3.2" fill="#F59E0B" />
      <circle cx="76" cy="144" r="2.6" fill="#10B981" />
      <circle cx="110" cy="110" r="2.8" fill="#0F172A" />
    </svg>
  );
}
