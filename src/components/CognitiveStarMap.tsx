"use client";

import React, { useMemo, useState } from "react";
import { ExternalLink, Flame, GitCompareArrows, Globe, Sparkles, Zap } from "lucide-react";
import type {
  CognitiveCollisionView,
  DomainResourceLink,
  ZhihuHotItem,
} from "@/lib/types";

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
    if (kind === "core") {
      return { fill: "#0F1117", stroke: "#0066FF", text: "#FFFFFF", glow: "rgba(0,102,255,0.45)" };
    }
    if (kind === "hot") {
      return {
        fill: active ? "#0066FF" : "#EFF6FF",
        stroke: "#0066FF",
        text: active ? "#FFFFFF" : "#0052CC",
        glow: "rgba(0,102,255,0.35)",
      };
    }
    if (kind === "collision") {
      return {
        fill: active ? "#D97706" : "#FFFBEB",
        stroke: "#F59E0B",
        text: active ? "#FFFFFF" : "#B45309",
        glow: "rgba(245,158,11,0.38)",
      };
    }
    return {
      fill: active ? "#059669" : "#ECFDF5",
      stroke: "#10B981",
      text: active ? "#FFFFFF" : "#047857",
      glow: "rgba(16,185,129,0.35)",
    };
  };

  return (
    <div className="crystal-card rounded-[24px] p-3.5 space-y-2.5 overflow-hidden">
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-[#0066FF]" />
            <span className="text-[12.5px] font-semibold text-[#0F172A]">话题关系星图</span>
          </div>
          <p className="text-[10px] text-slate-500 mt-0.5">
            {linkMode
              ? "点选任意 2 个话题节点，让 AI 跨界撞出新洞察"
              : "蓝=知乎热榜 · 橙=已破盲区 · 绿=海外参考，点圆点可查看"}
          </p>
        </div>
        {onCrossCollide && (
          <button
            type="button"
            onClick={() => {
              setLinkMode((v) => !v);
              setPickedIds([]);
            }}
            className={`px-2.5 py-1 rounded-full text-[10px] font-semibold inline-flex items-center gap-1 shrink-0 tactile-press transition ${
              linkMode
                ? "bg-[#0066FF] text-white shadow-sm"
                : "bg-slate-100 hover:bg-blue-50 text-slate-700 hover:text-[#0066FF]"
            }`}
          >
            <GitCompareArrows className="w-3 h-3" />
            <span>{linkMode ? "退出连线" : "双题跨界"}</span>
          </button>
        )}
      </div>

      {/* 交互式神经拓扑 SVG 画布 */}
      <div className="relative rounded-[18px] bg-gradient-to-b from-slate-50/90 via-white to-blue-50/40 border border-slate-200/70 overflow-hidden">
        <svg viewBox="0 0 344 256" className="w-full h-[232px] select-none">
          {/* 背景极细星轨环 */}
          <circle cx="172" cy="128" r="56" fill="none" stroke="rgba(15,23,42,0.05)" strokeDasharray="3 4" />
          <circle cx="172" cy="128" r="102" fill="none" stroke="rgba(0,102,255,0.07)" strokeDasharray="3 5" />

          {/* 节点突触连线 */}
          {nodes.slice(1).map((n) => {
            const isSel = selected.id === n.id || selected.id === "core" || pickedIds.includes(n.id);
            const strokeColor =
              n.kind === "hot"
                ? "rgba(0,102,255,0.45)"
                : n.kind === "collision"
                ? "rgba(245,158,11,0.5)"
                : "rgba(16,185,129,0.45)";
            return (
              <line
                key={`edge_${n.id}`}
                x1={172}
                y1={128}
                x2={n.x}
                y2={n.y}
                stroke={isSel ? strokeColor : "rgba(148,163,184,0.22)"}
                strokeWidth={selected.id === n.id || pickedIds.includes(n.id) ? 2 : 1.1}
                strokeDasharray={n.kind === "global" ? "4 3" : undefined}
              />
            );
          })}

          {/* 双节点跨界合成闪电连线 */}
          {pickedNodes.length === 2 && (
            <line
              x1={pickedNodes[0].x}
              y1={pickedNodes[0].y}
              x2={pickedNodes[1].x}
              y2={pickedNodes[1].y}
              stroke="#0066FF"
              strokeWidth="2.6"
              strokeDasharray="6 4"
            />
          )}

          {/* 可点击发光节点 */}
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
                {active && (
                  <circle
                    cx={n.x}
                    cy={n.y}
                    r={n.r + 6}
                    fill={isPicked ? "rgba(0,102,255,0.28)" : c.glow}
                    className="animate-pulse"
                  />
                )}
                <circle
                  cx={n.x}
                  cy={n.y}
                  r={n.r}
                  fill={c.fill}
                  stroke={isPicked ? "#0066FF" : c.stroke}
                  strokeWidth={active ? 2.2 : 1.3}
                />
                <text
                  x={n.x}
                  y={n.kind === "core" ? n.y + 3 : n.y + n.r + 12}
                  textAnchor="middle"
                  fill={n.kind === "core" ? "#FFFFFF" : "#0F172A"}
                  fontSize={n.kind === "core" ? "9.5" : "9"}
                  fontWeight={active || n.kind === "core" ? "700" : "500"}
                >
                  {n.label}
                </text>
                {n.kind !== "core" && (
                  <text
                    x={n.x}
                    y={n.y + 3.5}
                    textAnchor="middle"
                    fill={c.text}
                    fontSize="9"
                    fontWeight="700"
                  >
                    {isPicked ? "✓" : n.kind === "hot" ? "热" : n.kind === "collision" ? "⚡" : "🌐"}
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      </div>

      {/* 双题跨界碰撞栏（连线模式）或单节点检视操作栏 */}
      {linkMode ? (
        <div className="rounded-[16px] bg-blue-50/80 border border-blue-200/80 p-3 flex items-center justify-between gap-2.5">
          <div className="min-w-0 space-y-0.5">
            <div className="text-[11.5px] font-semibold text-[#0052CC]">
              {pickedNodes.length === 0
                ? "请点击图中第 1 个话题圆点"
                : pickedNodes.length === 1
                ? `已选「${pickedNodes[0].label}」，再点第 2 个圆点`
                : `跨界组合：${pickedNodes[0].label} × ${pickedNodes[1].label}`}
            </div>
            <p className="text-[10px] text-slate-600 line-clamp-1">
              {pickedNodes.length === 2
                ? "把这两个话题丢进三方圆桌，看看能撞出什么普通人想不到的机会"
                : "任意组合「知乎热榜 / 已破盲区 / 海外参考」都能发起跨界推演"}
            </p>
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
            className="px-3 py-1.5 rounded-full bg-[#0066FF] text-white text-[10.5px] font-semibold inline-flex items-center gap-1 shrink-0 tactile-press disabled:opacity-40"
          >
            <Zap className="w-3 h-3 text-amber-300" /> 跨界对撞
          </button>
        </div>
      ) : (
        <div className="rounded-[16px] bg-slate-50 border border-slate-200/80 p-3 flex items-start justify-between gap-2.5">
          <div className="min-w-0 space-y-0.5">
            <div className="text-[12px] font-semibold text-[#0F172A] line-clamp-1">
              {selected.fullTitle}
            </div>
            <p className="text-[10.5px] text-slate-500 leading-relaxed line-clamp-2">
              {selected.subtitle}
            </p>
          </div>

          {selected.hotItem && (
            <button
              type="button"
              onClick={() => onStartCollision(selected.hotItem!)}
              className="px-2.5 py-1.5 rounded-full bg-[#0066FF] text-white text-[10.5px] font-semibold inline-flex items-center gap-1 shrink-0 tactile-press"
            >
              <Zap className="w-3 h-3 text-amber-300" /> 进圆桌
            </button>
          )}
          {selected.collision && (
            <button
              type="button"
              onClick={() => onOpenCollision(selected.collision!)}
              className="px-2.5 py-1.5 rounded-full bg-[#111318] text-white text-[10.5px] font-semibold inline-flex items-center gap-1 shrink-0 tactile-press"
            >
              <Flame className="w-3 h-3 text-amber-300" /> 看对撞
            </button>
          )}
          {selected.resource && (
            <a
              href={selected.resource.url}
              target="_blank"
              rel="noreferrer"
              className="px-2.5 py-1.5 rounded-full bg-emerald-600 text-white text-[10.5px] font-semibold inline-flex items-center gap-1 shrink-0 tactile-press"
            >
              <Globe className="w-3 h-3" /> 直达 <ExternalLink className="w-2.5 h-2.5" />
            </a>
          )}
        </div>
      )}
    </div>
  );
}
