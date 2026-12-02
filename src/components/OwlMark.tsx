"use client";

import React from "react";

/**
 * 《黑豹 · PANTHER》极简几何水晶黑豹徽标
 */
export function OwlMark({ className = "w-8 h-8" }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="pantherCrestGrad" x1="15%" y1="0%" x2="85%" y2="100%">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="65%" stopColor="#E6E1DA" />
          <stop offset="100%" stopColor="#A99F95" />
        </linearGradient>
      </defs>
      {/* 几何切面黑豹首轮廓 */}
      <path
        d="M14 14L24 20L32 17L40 20L50 14L46 27L51 35L42 46L32 52L22 46L13 35L18 27L14 14Z"
        fill="rgba(255,255,255,0.08)"
        stroke="url(#pantherCrestGrad)"
        strokeWidth="1.7"
        strokeLinejoin="round"
      />
      {/* 沉着冷静双眸 */}
      <path d="M20.5 31L27.8 33L25.5 35.5L21 33.8Z" fill="#FFFFFF" />
      <path d="M43.5 31L36.2 33L38.5 35.5L43 33.8Z" fill="#FFFFFF" />
      {/* 鼻梁高光 */}
      <path d="M29.2 41L32 39L34.8 41L32 44.5Z" fill="url(#pantherCrestGrad)" />
    </svg>
  );
}
