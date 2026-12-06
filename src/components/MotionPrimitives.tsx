"use client";

import React, { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";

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
