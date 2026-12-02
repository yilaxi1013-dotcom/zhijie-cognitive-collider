"use client";

import React from "react";

/**
 * 《知界 · 认知对撞机》极简几何棱镜对撞徽标（支持亮白与暗黑背景）
 */
export function ZhiJieMark({
  className = "w-7 h-7",
  inverted = false,
}: {
  className?: string;
  inverted?: boolean;
}) {
  const primary = inverted ? "#FFFFFF" : "#0F172A";
  const accent = "#0066FF";
  const spark = "#F59E0B";

  return (
    <svg viewBox="0 0 40 40" fill="none" className={className} aria-hidden="true">
      {/* 左棱镜：主流共识 */}
      <path
        d="M8 20L19 8.5L22.5 20L19 31.5L8 20Z"
        fill={primary}
        fillOpacity={inverted ? "0.92" : "0.95"}
      />
      {/* 右棱镜：反共识与国际视野对撞 */}
      <path
        d="M32 20L21 8.5L17.5 20L21 31.5L32 20Z"
        fill={accent}
        fillOpacity="0.88"
      />
      {/* 中央认知对撞光核 */}
      <path d="M20 13.5L23.2 20L20 26.5L16.8 20L20 13.5Z" fill={inverted ? "#0F1117" : "#FFFFFF"} />
      <circle cx="20" cy="20" r="2.2" fill={spark} />
    </svg>
  );
}
