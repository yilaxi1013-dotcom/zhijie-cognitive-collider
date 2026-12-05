"use client";

import React from "react";

/**
 * 《知界 · ZHIJIE》极简黑白几何棱镜徽标
 */
export function ZhiJieMark({
  className = "w-7 h-7",
  inverted = false,
}: {
  className?: string;
  inverted?: boolean;
}) {
  const primary = inverted ? "#FFFFFF" : "#141416";
  const secondary = inverted ? "#A1A1AA" : "#71717A";
  const core = inverted ? "#141416" : "#FFFFFF";

  return (
    <svg viewBox="0 0 40 40" fill="none" className={className} aria-hidden="true">
      <path d="M8 20L19 8.5L22.5 20L19 31.5L8 20Z" fill={primary} />
      <path d="M32 20L21 8.5L17.5 20L21 31.5L32 20Z" fill={secondary} fillOpacity="0.72" />
      <path d="M20 13.8L23 20L20 26.2L17 20L20 13.8Z" fill={core} />
      <circle cx="20" cy="20" r="2" fill={primary} />
    </svg>
  );
}
