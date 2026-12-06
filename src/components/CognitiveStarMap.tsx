"use client";

import React, { useMemo, useState } from "react";
import { ExternalLink, GitCompareArrows } from "lucide-react";
import type {
  CognitiveCollisionView,
  DomainResourceLink,
  ZhihuHotItem,
} from "@/lib/types";
import { useAppTheme } from "./ThemeContext";

interface GraphNode {
  id: string;
  label: string;
  fullTitle: string;
  subtitle: string;
  kind: "core" | "hot" | "collision" | "global";
  x: number;
  y: number;
  r: number;
  hotItem?: ZhihuHotItem;
  collision?: CognitiveCollisionView;
  resource?: DomainResourceLink;
}

/**
 * 《知界》交互式 2D 认知星图（非传统列表！把知乎热榜信号、反共识盲区节点与国际一手信源编织成可点击探索的神经认知网络）
 */
export function CognitiveStarMap({
  coreTitle,
  hotSignals,
  collisions,
  resources,
  onStartCollision,
  onOpenCollision,
  onCrossCollide,
}: {
  coreTitle: string;
  hotSignals: ZhihuHotItem[];
  collisions: CognitiveCollisionView[];
  resources: DomainResourceLink[];
  onStartCollision: (item: ZhihuHotItem) => void;
  onOpenCollision: (c: CognitiveCollisionView) => void;
  onCrossCollide?: (topicA: string, topicB: string) => void;
}) {
  const nodes = useMemo<GraphNode[]>(() => {
    const cx = 172;
    const cy = 128;
    const list: GraphNode[] = [
      {
        id: "core",
        label: (coreTitle || "知界星核").slice(0, 4),
        fullTitle: coreTitle || "我的知界认知核心",
        subtitle: "融合知乎亲历者反共识 × 国际一手信源的个人知识星核",
        kind: "core",
        x: cx,
        y: cy,
        r: 26,
      },
    ];

    // 轨道 1（左侧/上方）：知乎实时热榜高价值信号（电光知乎蓝）
    const hotAngles = [-148, -95, -42];
    hotSignals.slice(0, 3).forEach((h, i) => {
      const rad = (hotAngles[i] * Math.PI) / 180;
      const dist = i === 1 ? 82 : 96;
      list.push({
        id: `hot_${h.id}`,
        label: h.title.slice(0, 7) + "…",
        fullTitle: h.title,
        subtitle: `知乎热榜 #${h.rank} · ${h.heat_text} · ${h.relevance_reason}`,
        kind: "hot",
        x: cx + Math.cos(rad) * dist,
        y: cy + Math.sin(rad) * dist * 0.84,
        r: 17,
        hotItem: h,
      });
    });

    // 轨道 2（右下/底部）：已击穿的反共识对撞盲区（琥珀金）
    const colAngles = [28, 92, 152];
    collisions.slice(0, 3).forEach((c, i) => {
      const rad = (colAngles[i] * Math.PI) / 180;
      const dist = i === 1 ? 84 : 98;
      list.push({
        id: `col_${c.id}`,
        label: c.blindspot_tag.slice(0, 6),
        fullTitle: c.topic,
        subtitle: `共识 ${c.consensus_pct}% / 反共识 ${c.contrarian_pct}% · “${c.insight_quote.slice(0, 36)}”`,
        kind: "collision",
        x: cx + Math.cos(rad) * dist,
        y: cy + Math.sin(rad) * dist * 0.82,
        r: 18,
        collision: c,
      });
    });

    // 轨道 3（外缘）：国际一手对照信源（翡翠绿）
    const globalRes = resources.filter((r) => r.region === "global").slice(0, 2);
    const fallbackRes = globalRes.length > 0 ? globalRes : resources.slice(0, 2);
    const globAngles = [185, -8];
    fallbackRes.forEach((res, i) => {
      const rad = (globAngles[i] * Math.PI) / 180;
      list.push({
        id: `res_${i}`,
        label: res.title.slice(0, 6),
        fullTitle: res.title,
        subtitle: `${res.region === "global" ? "国际一手" : "官方权威"} · ${res.desc}`,
        kind: "global",
        x: cx + Math.cos(rad) * 134,
        y: cy + Math.sin(rad) * 86,
        r: 14,
        resource: res,
      });
    });

    return list;
  }, [coreTitle, hotSignals, collisions, resources]);

  const { isDark } = useAppTheme();
  const [selectedId, setSelectedId] = useState<string>("core");
  const [linkMode, setLinkMode] = useState<boolean>(false);
  const [pickedIds, setPickedIds] = useState<string[]>([]);
  const selected = nodes.find((n) => n.id === selectedId) ?? nodes[0];
  const pickedNodes = pickedIds
    .map((id) => nodes.find((n) => n.id === id))
    .filter((n): n is GraphNode => Boolean(n));

  const handleNodeClick = (n: GraphNode) => {
    setSelectedId(n.id);
    if (!linkMode || n.kind === "core") return;
    setPickedIds((prev) => {
      if (prev.includes(n.id)) return prev.filter((x) => x !== n.id);
      if (prev.length >= 2) return [prev[1], n.id];
      return [...prev, n.id];
    });
  };

  const getColors = (kind: GraphNode["kind"], active: boolean) => {
    if (isDark) {
      if (kind === "core") {
        return { fill: "#283040", stroke: "#CBD5E1", text: "#FFFFFF", glow: "rgba(203,213,225,0.2)" };
      }
      if (kind === "hot") {
        return {
          fill: active ? "#7F97B8" : "#181E29",
          stroke: "#8DA4C2",
          text: active ? "#08090C" : "#CBD5E1",
          glow: "rgba(141,164,194,0.22)",
        };
      }
      if (kind === "collision") {
        return {
          fill: active ? "#B87C86" : "#22181B",
          stroke: "#B87C86",
          text: active ? "#08090C" : "#D6B0B7",
          glow: "rgba(184,124,134,0.22)",
        };
      }
      return {
        fill: active ? "#79A393" : "#15201D",
        stroke: "#79A393",
        text: active ? "#08090C" : "#B2CFC4",
        glow: "rgba(121,163,147,0.22)",
      };
    }

    if (kind === "core") {
      return { fill: "#0E1016", stroke: "#60A5FA", text: "#FFFFFF", glow: "rgba(37,99,235,0.25)" };
    }
    if (kind === "hot") {
      return {
        fill: active ? "#2563EB" : "#EFF6FF",
        stroke: "#3B82F6",
        text: active ? "#FFFFFF" : "#1D4ED8",
        glow: "rgba(59,130,246,0.28)",
      };
    }
    if (kind === "collision") {
      return {
        fill: active ? "#E11D48" : "#FFF1F2",
        stroke: "#FB7185",
        text: active ? "#FFFFFF" : "#BE123C",
        glow: "rgba(251,113,133,0.28)",
      };
    }
    return {
      fill: active ? "#10B981" : "#ECFDF5",
      stroke: "#34D399",
      text: active ? "#FFFFFF" : "#047857",
      glow: "rgba(52,211,153,0.28)",
    };
  };

  return (
    <div className="crystal-card rounded-ios-lg p-4 space-y-3 overflow-hidden">
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <div className={`text-[13px] font-semibold ${isDark ? "text-white" : "text-[#0E1016]"}`}>
            神经认知星图
          </div>
          <p className={`text-[10.5px] mt-0.5 ${isDark ? "text-white/45" : "text-[#646B7A]"}`}>
            {linkMode ? "点选 2 个星点，发起跨界对撞" : "点击星点查看详情，或开启双题跨界"}
          </p>
        </div>
        {onCrossCollide && (
          <button
            type="button"
            onClick={() => {
              setLinkMode((v) => !v);
              setPickedIds([]);
            }}
            className={`px-3 py-1 rounded-full text-[10.5px] font-medium inline-flex items-center gap-1 shrink-0 tactile-press transition ${
              linkMode
                ? "apple-white-cta"
                : isDark
                ? "bg-white/10 hover:bg-white/15 border border-white/[0.12] text-white"
                : "bg-[#F1F3F7] hover:bg-[#E5E8EF] border border-black/[0.06] text-[#0E1016]"
            }`}
          >
            <GitCompareArrows className="w-3 h-3" />
            <span>{linkMode ? "退出" : "双题跨界"}</span>
          </button>
        )}
      </div>

      {/* 认知拓扑 SVG */}
      <div
        className={`relative rounded-ios-md border overflow-hidden ${
          isDark ? "bg-[#090B0F] border-white/[0.08]" : "bg-[#F8F9FC] border-black/[0.06]"
        }`}
      >
        <svg viewBox="0 0 344 256" className="w-full h-[228px] select-none">
          <circle
            cx="172"
            cy="128"
            r="56"
            fill="none"
            stroke={isDark ? "rgba(148,163,184,0.12)" : "rgba(15,23,42,0.09)"}
            strokeDasharray="3 4"
          />
          <circle
            cx="172"
            cy="128"
            r="102"
            fill="none"
            stroke={isDark ? "rgba(148,163,184,0.1)" : "rgba(15,23,42,0.07)"}
            strokeDasharray="3 5"
          />

          {nodes.slice(1).map((n) => {
            const isSel = selected.id === n.id || selected.id === "core" || pickedIds.includes(n.id);
            const edgeColor = isDark
              ? isSel
                ? "rgba(203,213,225,0.45)"
                : "rgba(148,163,184,0.18)"
              : n.kind === "hot"
              ? isSel
                ? "rgba(59,130,246,0.65)"
                : "rgba(59,130,246,0.24)"
              : n.kind === "collision"
              ? isSel
                ? "rgba(244,63,94,0.65)"
                : "rgba(244,63,94,0.24)"
              : isSel
              ? "rgba(16,185,129,0.6)"
              : "rgba(16,185,129,0.22)";
            return (
              <line
                key={`edge_${n.id}`}
                x1={172}
                y1={128}
                x2={n.x}
                y2={n.y}
                stroke={edgeColor}
                strokeWidth={selected.id === n.id || pickedIds.includes(n.id) ? 1.8 : 1}
                strokeDasharray={n.kind === "global" ? "4 3" : undefined}
              />
            );
          })}

          {pickedNodes.length === 2 && (
            <line
              x1={pickedNodes[0].x}
              y1={pickedNodes[0].y}
              x2={pickedNodes[1].x}
              y2={pickedNodes[1].y}
              stroke={isDark ? "#CBD5E1" : "#F59E0B"}
              strokeWidth="2.4"
              strokeDasharray="6 4"
            />
          )}

          {nodes.map((n) => {
            const isPicked = pickedIds.includes(n.id);
            const active = selected.id === n.id || isPicked;
            const c = getColors(n.kind, active);
            return (
              <g
                key={n.id}
                onClick={() => handleNodeClick(n)}
                className="cursor-pointer transition-transform"
              >
                {active && <circle cx={n.x} cy={n.y} r={n.r + 6} fill={c.glow} />}
                <circle
                  cx={n.x}
                  cy={n.y}
                  r={n.r}
                  fill={c.fill}
                  stroke={isPicked ? (isDark ? "#E2E8F0" : "#F59E0B") : c.stroke}
                  strokeWidth={active ? 2 : 1.3}
                />
                <text
                  x={n.x}
                  y={n.kind === "core" ? n.y + 3 : n.y + n.r + 12}
                  textAnchor="middle"
                  fill={
                    n.kind === "core"
                      ? "#FFFFFF"
                      : isDark
                      ? "rgba(237,240,245,0.85)"
                      : "#1E2430"
                  }
                  fontSize={n.kind === "core" ? "9.5" : "9"}
                  fontWeight={active || n.kind === "core" ? "600" : "400"}
                >
                  {n.label}
                </text>
                {n.kind !== "core" && (
                  <text
                    x={n.x}
                    y={n.y + 3.5}
                    textAnchor="middle"
                    fill={c.text}
                    fontSize="8.5"
                    fontWeight="600"
                  >
                    {isPicked ? "✓" : n.kind === "hot" ? "热" : n.kind === "collision" ? "撞" : "外"}
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      </div>

      {linkMode ? (
        <div
          className={`rounded-ios-md border p-3 flex items-center justify-between gap-2.5 ${
            isDark ? "bg-white/[0.05] border-white/[0.08]" : "bg-[#F4F5F9] border-black/[0.06]"
          }`}
        >
          <div className="min-w-0 space-y-0.5">
            <div className={`text-[11.5px] font-medium truncate ${isDark ? "text-white" : "text-[#0E1016]"}`}>
              {pickedNodes.length === 0
                ? "请点选第 1 个话题星点"
                : pickedNodes.length === 1
                ? `已选「${pickedNodes[0].label}」，再点第 2 个`
                : `${pickedNodes[0].label} × ${pickedNodes[1].label}`}
            </div>
          </div>
          <button
            type="button"
            disabled={pickedNodes.length < 2 || !onCrossCollide}
            onClick={() => {
              if (pickedNodes.length === 2 && onCrossCollide) {
                onCrossCollide(pickedNodes[0].fullTitle, pickedNodes[1].fullTitle);
                setLinkMode(false);
                setPickedIds([]);
              }
            }}
            className="px-3 py-1.5 rounded-full apple-white-cta text-[10.5px] font-medium shrink-0 tactile-press disabled:opacity-40"
          >
            跨界对撞
          </button>
        </div>
      ) : (
        <div
          className={`rounded-ios-md border p-3 flex items-center justify-between gap-2.5 ${
            isDark ? "bg-white/[0.05] border-white/[0.08]" : "bg-[#F4F5F9] border-black/[0.06]"
          }`}
        >
          <div className="min-w-0 space-y-0.5">
            <div className={`text-[12px] font-medium line-clamp-1 ${isDark ? "text-white" : "text-[#0E1016]"}`}>
              {selected.fullTitle}
            </div>
            <p className={`text-[10.5px] line-clamp-1 ${isDark ? "text-white/50" : "text-[#5A6170]"}`}>
              {selected.subtitle}
            </p>
          </div>

          {selected.hotItem && (
            <button
              type="button"
              onClick={() => onStartCollision(selected.hotItem!)}
              className="px-3 py-1.5 rounded-full apple-white-cta text-[10.5px] font-medium shrink-0 tactile-press"
            >
              进圆桌
            </button>
          )}
          {selected.collision && (
            <button
              type="button"
              onClick={() => onOpenCollision(selected.collision!)}
              className="px-3 py-1.5 rounded-full apple-white-cta text-[10.5px] font-medium shrink-0 tactile-press"
            >
              看对撞
            </button>
          )}
          {selected.resource && (
            <a
              href={selected.resource.url}
              target="_blank"
              rel="noreferrer"
              className="px-3 py-1.5 rounded-full apple-white-cta text-[10.5px] font-medium inline-flex items-center gap-1 shrink-0 tactile-press"
            >
              直达 <ExternalLink className="w-2.5 h-2.5" />
            </a>
          )}
        </div>
      )}
    </div>
  );
}
