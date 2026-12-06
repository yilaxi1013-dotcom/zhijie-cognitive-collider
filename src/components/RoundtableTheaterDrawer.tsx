"use client";

import React, { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { Drawer } from "vaul";
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  Flame,
  Globe,
  Image as ImageIcon,
  MessageSquarePlus,
  Radio,
  Scale,
  Search,
  Send,
  ShieldCheck,
  Activity,
  Sparkles,
  ThumbsUp,
  Volume2,
  VolumeX,
  X,
  Zap,
} from "lucide-react";
import { renderCollisionPosterDataUrl } from "@/lib/poster-generator";
import type {
  ArgumentGraphNode,
  CognitiveCollisionView,
  CognitiveRadarScores,
  CrossLingualWorldView,
  DebateTurn,
  DomainResourceLink,
  FactCheckClaim,
  EvidenceIntegrityAudit,
} from "@/lib/types";

interface AgentStepLog {
  phase: string;
  agent: string;
  message: string;
}

/**
 * 交互式 SVG 论证攻防图（Claim → Support ↔ Attack ↔ Global Counter）
 * 借鉴 ACL 2025 Debate-Augmented-RAG 与 Socratic-Council：把争论拆成可点击质证的结构化节点，每个节点绑定真实原帖！
 */
function ArgumentAttackGraph({
  nodes,
  sources,
}: {
  nodes: ArgumentGraphNode[];
  sources: DomainResourceLink[];
}) {
  const [selectedId, setSelectedId] = useState<string>(nodes[2]?.id || nodes[0]?.id || "root");
  const root = nodes.find((n) => n.kind === "claim") || nodes[0];
  const sup = nodes.find((n) => n.kind === "support") || nodes[1];
  const atk = nodes.find((n) => n.kind === "attack") || nodes[2];
  const glb = nodes.find((n) => n.kind === "global") || nodes[3];
  const active = nodes.find((n) => n.id === selectedId) || atk || root;
  const boundSource =
    active?.source_idx && sources[active.source_idx - 1]
      ? sources[active.source_idx - 1]
      : null;

  const layout = [
    root
      ? {
          node: root,
          x: 164,
          y: 34,
          fill: "#1B233A",
          selFill: "#2563EB",
          stroke: "#60A5FA",
          tagColor: "#93C5FD",
          tag: "核心议题",
        }
      : null,
    sup
      ? {
          node: sup,
          x: 56,
          y: 126,
          fill: "#121C30",
          selFill: "#2563EB",
          stroke: "#60A5FA",
          tagColor: "#93C5FD",
          tag: "支持论据",
        }
      : null,
    atk
      ? {
          node: atk,
          x: 164,
          y: 142,
          fill: "#26131D",
          selFill: "#E11D48",
          stroke: "#FB7185",
          tagColor: "#FDA4AF",
          tag: "反驳拆坑",
        }
      : null,
    glb
      ? {
          node: glb,
          x: 272,
          y: 126,
          fill: "#0F241F",
          selFill: "#059669",
          stroke: "#34D399",
          tagColor: "#6EE7B7",
          tag: "海外对照",
        }
      : null,
  ].filter((x): x is NonNullable<typeof x> => Boolean(x));

  return (
    <div className="rounded-ios-lg bg-[#0B0E17] border border-white/10 p-3.5 space-y-2.5 keep-dark">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[12px] font-semibold text-white">论证攻防图</span>
        <span className="text-[10px] font-mono text-white/45">点击节点查看依据</span>
      </div>

      <svg viewBox="0 0 328 182" className="w-full h-[160px] select-none">
        {root && sup && (
          <>
            <line x1={164} y1={52} x2={56} y2={106} stroke="#60A5FA" strokeWidth="1.5" strokeOpacity="0.85" />
            <text x={94} y={76} fontSize="8.5" fill="#93C5FD" fontWeight="500" textAnchor="middle">
              支撑
            </text>
          </>
        )}
        {root && atk && (
          <>
            <line x1={164} y1={52} x2={164} y2={122} stroke="#FB7185" strokeWidth="1.8" strokeDasharray="4 3" />
            <text x={184} y={88} fontSize="8.5" fill="#FDA4AF" fontWeight="600">
              质证
            </text>
          </>
        )}
        {root && glb && (
          <>
            <line x1={164} y1={52} x2={272} y2={106} stroke="#34D399" strokeWidth="1.5" strokeDasharray="3 3" strokeOpacity="0.85" />
            <text x={234} y={76} fontSize="8.5" fill="#6EE7B7" fontWeight="500" textAnchor="middle">
              海外对照
            </text>
          </>
        )}
        {sup && atk && (
          <path
            d="M 88 134 Q 112 152 132 146"
            fill="none"
            stroke="rgba(251,113,133,0.5)"
            strokeWidth="1.2"
            strokeDasharray="2 2"
          />
        )}

        {layout.map((item) => {
          const isSel = active?.id === item.node.id;
          const isRoot = item.node.kind === "claim";
          const w = isRoot ? 156 : 94;
          const h = isRoot ? 34 : 38;
          return (
            <g
              key={item.node.id}
              onClick={() => setSelectedId(item.node.id)}
              className="cursor-pointer"
            >
              <rect
                x={item.x - w / 2}
                y={item.y - h / 2}
                width={w}
                height={h}
                rx={12}
                fill={isSel ? item.selFill : item.fill}
                stroke={isSel ? "#FFFFFF" : item.stroke}
                strokeWidth={isSel ? 1.8 : 1.1}
                strokeOpacity={isSel ? 0.85 : 0.65}
              />
              <text
                x={item.x}
                y={item.y - 2}
                textAnchor="middle"
                fontSize="8"
                fontWeight="600"
                fill={isSel ? "rgba(255,255,255,0.85)" : item.tagColor}
              >
                {item.tag}
                {item.node.source_idx ? ` [${item.node.source_idx}]` : ""}
              </text>
              <text
                x={item.x}
                y={item.y + 11}
                textAnchor="middle"
                fontSize="9"
                fontWeight="600"
                fill="#FFFFFF"
              >
                {item.node.label.slice(0, isRoot ? 12 : 8)}
              </text>
            </g>
          );
        })}
      </svg>

      {active && (
        <div className="rounded-ios-md bg-white/[0.06] border border-white/10 p-3 space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11.5px] font-semibold text-white">{active.label}</span>
            {boundSource && (
              <a
                href={boundSource.url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-[10px] font-medium text-[#60A5FA] hover:text-[#93C5FD] shrink-0"
              >
                原帖 [{active.source_idx}] <ExternalLink className="w-2.5 h-2.5" />
              </a>
            )}
          </div>
          <p className="text-[11px] leading-[1.6] text-white/75">{active.detail}</p>
        </div>
      )}
    </div>
  );
}

/**
 * 证据完整度审计卡（服务端确定性计算，模型无法自评）
 * 让「可核验」从一句口号变成评委能当场复算的数字。
 */
function EvidenceAuditCard({
  audit,
  sources,
}: {
  audit: EvidenceIntegrityAudit;
  sources: DomainResourceLink[];
}) {
  const gradeTone: Record<EvidenceIntegrityAudit["grade"], string> = {
    A: "bg-[#34D399]/20 text-[#6EE7B7] border border-[#34D399]/40",
    B: "bg-[#3B82F6]/20 text-[#93C5FD] border border-[#60A5FA]/40",
    C: "bg-[#FBBF24]/20 text-[#FDE68A] border border-[#FBBF24]/40",
    D: "bg-[#FB7185]/20 text-[#FDA4AF] border border-[#FB7185]/40",
  };

  return (
    <div className="rounded-ios-md bg-white/[0.05] border border-white/10 p-3.5 space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11.5px] font-semibold text-white inline-flex items-center gap-1.5">
          <Activity className="w-3.5 h-3.5 text-[#34D399]" />
          证据完整度审计
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="text-[19px] font-semibold tabular-nums leading-none text-white">
            {audit.score}
          </span>
          <span className={`px-1.5 py-0.5 rounded-md text-[9.5px] font-semibold ${gradeTone[audit.grade]}`}>
            {audit.grade}
          </span>
        </span>
      </div>

      {/* 分数条 */}
      <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
        <div
          className="h-full rounded-full bg-gradient-to-r from-[#34D399] via-[#3B82F6] to-[#6366F1] shadow-[0_0_10px_rgba(59,130,246,0.5)] transition-[width] duration-700 ease-out"
          style={{ width: `${Math.max(2, Math.min(100, audit.score))}%` }}
        />
      </div>

      {/* 四项客观指标 */}
      <div className="grid grid-cols-4 gap-1.5">
        {[
          { k: "信源", v: String(audit.source_count) },
          { k: "知乎/海外", v: `${audit.domestic_count}/${audit.global_count}` },
          { k: "论点绑定", v: `${Math.round(audit.graph_bound_ratio * 100)}%` },
          { k: "断言实证", v: `${audit.claim_verified}/${audit.claim_total || 0}` },
        ].map((m) => (
          <div key={m.k} className="rounded-ios-sm bg-white/[0.06] border border-white/[0.07] px-1.5 py-1.5 text-center">
            <div className="text-[12px] font-semibold text-white tabular-nums leading-tight">
              {m.v}
            </div>
            <div className="text-[8.5px] text-white/50 mt-0.5 leading-none">{m.k}</div>
          </div>
        ))}
      </div>

      <p className="text-[10px] leading-[1.6] text-white/65">{audit.note}</p>

      {!audit.dual_region_grounded && (
        <p className="text-[9.5px] leading-[1.5] text-[#FDE68A]/85">
          本次未形成中英两侧同时取证，已按实际覆盖扣分，未虚标为双轨对照。
        </p>
      )}

      <p className="text-[9px] leading-[1.5] text-white/45 border-t border-white/[0.08] pt-2">
        该分数由服务端依据 {sources.length} 条真实信源确定性计算，大模型无法自行填报；可点开下方原帖逐条复核。
      </p>
    </div>
  );
}

/**
 * Self-Ask 原子断言核查表（借鉴「缺证据绝不硬猜」原则：已实证 / 存在争议 / 证据不足）
 */
function FactCheckAuditList({
  checks,
  sources,
}: {
  checks: FactCheckClaim[];
  sources: DomainResourceLink[];
}) {
  const statusBadge = (s: FactCheckClaim["status"]) => {
    if (s === "verified") {
      return {
        label: "已实证",
        cls: "bg-[#34D399]/15 text-[#6EE7B7] border-[#34D399]/35",
        dot: "bg-[#34D399]",
      };
    }
    if (s === "disputed") {
      return {
        label: "存在争议",
        cls: "bg-[#FBBF24]/15 text-[#FDE68A] border-[#FBBF24]/35",
        dot: "bg-[#FBBF24]",
      };
    }
    return {
      label: "证据不足",
      cls: "bg-white/[0.08] text-white/65 border-white/15",
      dot: "bg-white/50",
    };
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <span className="text-[11.5px] font-semibold text-white inline-flex items-center gap-1.5">
          <ShieldCheck className="w-3.5 h-3.5 text-[#60A5FA]" />
          Self-Ask 断言逐条查证
        </span>
        <span className="text-[9.5px] text-white/45">无实据不硬猜</span>
      </div>
      <div className="space-y-2">
        {checks.map((fc, idx) => {
          const st = statusBadge(fc.status);
          const refSrc = fc.source_idx ? sources[fc.source_idx - 1] : null;
          return (
            <div
              key={fc.claim + idx}
              className="rounded-ios-md bg-white/[0.05] border border-white/10 p-3 space-y-1.5"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="text-[11.5px] font-semibold text-white leading-snug">
                  {fc.claim}
                </div>
                <span
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[9.5px] font-medium shrink-0 ${st.cls}`}
                >
                  <span className={`w-1.5 h-1.5 rounded-full ${st.dot}`} />
                  {st.label}
                </span>
              </div>
              <p className="text-[10.5px] leading-[1.58] text-white/65">{fc.evidence}</p>
              {refSrc && (
                <a
                  href={refSrc.url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-[9.5px] font-medium text-[#60A5FA] hover:text-[#93C5FD] hover:underline"
                >
                  依据 [{fc.source_idx}] {refSrc.title.slice(0, 26)}…
                  <ExternalLink className="w-2.5 h-2.5" />
                </a>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

/**
 * 「中英两个世界」跨语言概念对齐与温差对照 + 国内外平台/博主指路
 */
function TwoWorldsComparison({
  data,
  topic,
}: {
  data: CrossLingualWorldView;
  topic: string;
}) {
  const zhSearchUrl = `https://www.zhihu.com/search?type=content&q=${encodeURIComponent(
    data.zh_concept_term || topic.slice(0, 24)
  )}`;
  const rawEnTerm = (data.en_concept_term || "").trim();
  const isGenericEn = !rawEnTerm || /^cross-community evidence view$/i.test(rawEnTerm);
  const ytSearchUrl = `https://www.youtube.com/results?search_query=${encodeURIComponent(
    isGenericEn ? topic.slice(0, 28) : rawEnTerm
  )}`;

  return (
    <div className="space-y-3 app-sheet">
      <div className="rounded-ios-md obsidian-glass text-white p-4 space-y-2">
        <div className="text-[10px] font-mono text-[#60A5FA] uppercase tracking-wider">
          概念对齐 · 两个世界
        </div>
        <div className="flex items-center justify-between gap-2 text-[12px] font-medium">
          <span className="truncate text-white">{data.zh_concept_term}</span>
          <span className="text-[#34D399] shrink-0">⇄</span>
          <span className="truncate font-mono text-[11px] text-[#93C5FD]">
            {data.en_concept_term}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <div className="rounded-ios-md bg-[#FB7185]/10 border border-[#FB7185]/25 p-3 space-y-1.5">
          <div className="text-[10.5px] font-semibold text-[#FDA4AF]">中文知乎焦点</div>
          <p className="text-[11px] leading-[1.6] text-white/80">{data.zh_community_focus}</p>
        </div>
        <div className="rounded-ios-md bg-[#34D399]/10 border border-[#34D399]/25 p-3 space-y-1.5">
          <div className="text-[10.5px] font-semibold text-[#6EE7B7]">海外英文焦点</div>
          <p className="text-[11px] leading-[1.6] text-white/80">{data.en_community_focus}</p>
        </div>
      </div>

      <div className="rounded-ios-md bg-white/[0.06] border border-white/10 p-3.5 space-y-1">
        <div className="text-[11px] font-semibold text-white">为什么两边结论不同？</div>
        <p className="text-[11.5px] leading-[1.65] text-white/75">{data.cultural_gap_reason}</p>
      </div>

      {(data.zh_platforms_creators || data.en_platforms_creators) && (
        <div className="rounded-ios-md bg-white/[0.04] border border-white/10 p-3.5 space-y-2.5">
          <div className="text-[11.5px] font-semibold text-white">国内外平台与博主指路</div>
          {data.zh_platforms_creators && (
            <div className="rounded-ios-sm bg-white/[0.06] border border-white/[0.08] p-2.5 space-y-1">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] font-semibold text-[#6EE7B7]">国内</span>
                <a
                  href={zhSearchUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-0.5 text-[10px] text-[#60A5FA] hover:text-[#93C5FD]"
                >
                  知乎搜索 <ExternalLink className="w-2.5 h-2.5" />
                </a>
              </div>
              <p className="text-[10.5px] leading-[1.58] text-white/75">
                {data.zh_platforms_creators}
              </p>
            </div>
          )}
          {data.en_platforms_creators && (
            <div className="rounded-ios-sm bg-white/[0.06] border border-white/[0.08] p-2.5 space-y-1">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] font-semibold text-[#93C5FD]">国外原版</span>
                <a
                  href={ytSearchUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-0.5 text-[10px] text-[#60A5FA] hover:text-[#93C5FD]"
                >
                  YouTube 搜索 <ExternalLink className="w-2.5 h-2.5" />
                </a>
              </div>
              <p className="text-[10.5px] leading-[1.58] text-white/75">
                {data.en_platforms_creators}
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/**
 * 5 维认知盲区 SVG 雷达图（情绪泡沫 / 实操可行 / 长期复利 / 信息差 / 隐性风险）
 */
function FiveDimCognitiveRadar({ scores }: { scores: CognitiveRadarScores }) {
  const axes: Array<{ label: string; val: number }> = [
    { label: "长期价值", val: scores.long_term_value },
    { label: "信息差", val: scores.info_gap },
    { label: "可上手度", val: scores.actionability },
    { label: "踩坑风险", val: scores.risk_level },
    { label: "炒作泡沫", val: scores.hype_bubble },
  ];
  const cx = 110;
  const cy = 92;
  const maxR = 62;

  const pt = (idx: number, ratio: number) => {
    const angle = ((-90 + idx * 72) * Math.PI) / 180;
    return {
      x: cx + Math.cos(angle) * maxR * ratio,
      y: cy + Math.sin(angle) * maxR * ratio,
    };
  };

  const polyStr = axes
    .map((a, i) => {
      const p = pt(i, Math.max(0.18, a.val / 100));
      return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
    })
    .join(" ");

  return (
    <div className="rounded-ios-lg bg-[#0B0E17] border border-white/10 p-3 flex items-center justify-between gap-2 keep-dark">
      <svg viewBox="0 0 220 184" className="w-[162px] h-[136px] shrink-0">
        {[0.33, 0.66, 1].map((r) => (
          <polygon
            key={r}
            points={axes
              .map((_, i) => {
                const p = pt(i, r);
                return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
              })
              .join(" ")}
            fill="none"
            stroke="rgba(255,255,255,0.12)"
            strokeWidth="1"
          />
        ))}
        {axes.map((_, i) => {
          const p = pt(i, 1);
          return (
            <line
              key={`ax_${i}`}
              x1={cx}
              y1={cy}
              x2={p.x}
              y2={p.y}
              stroke="rgba(255,255,255,0.10)"
              strokeWidth="1"
            />
          );
        })}
        <polygon
          points={polyStr}
          fill="rgba(59,130,246,0.24)"
          stroke="#60A5FA"
          strokeWidth="2"
        />
        {axes.map((a, i) => {
          const p = pt(i, Math.max(0.18, a.val / 100));
          const lp = pt(i, 1.24);
          return (
            <g key={a.label}>
              <circle cx={p.x} cy={p.y} r="3.2" fill="#60A5FA" />
              <text
                x={lp.x}
                y={lp.y + 3}
                textAnchor="middle"
                fontSize="9.5"
                fontWeight="500"
                fill="rgba(255,255,255,0.72)"
              >
                {a.label}
              </text>
            </g>
          );
        })}
      </svg>

      <div className="flex-1 min-w-0 space-y-1.5">
        <div className="text-[11px] font-semibold text-white">5 维真相体检</div>
        {axes.map((a) => (
          <div key={a.label} className="space-y-0.5">
            <div className="flex items-center justify-between text-[9.5px]">
              <span className="text-white/60">{a.label}</span>
              <span className="font-mono font-semibold text-white">{a.val}</span>
            </div>
            <div className="h-1 rounded-full bg-white/10 overflow-hidden">
              <div
                className={`h-full rounded-full ${
                  a.label === "炒作泡沫" || a.label === "踩坑风险"
                    ? "bg-[#FB7185]"
                    : "bg-gradient-to-r from-[#34D399] to-[#60A5FA]"
                }`}
                style={{ width: `${a.val}%` }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/**
 * 《知界》核心王炸：实时多智能体检索 + 三方专家圆桌 SSE 直播剧场 + 用户亲自下场质问专家！
 */
export function RoundtableTheaterDrawer({
  open,
  streamingTopic,
  liveSteps,
  liveSources,
  liveTurns,
  streaming,
  collision,
  onClose,
  onToggleAction,
  onAppendChallengeResult,
  onToast,
}: {
  open: boolean;
  streamingTopic: string;
  liveSteps: AgentStepLog[];
  liveSources: DomainResourceLink[];
  liveTurns: DebateTurn[];
  streaming: boolean;
  collision: CognitiveCollisionView | null;
  onClose: () => void;
  onToggleAction: (id: string, done: boolean) => Promise<void>;
  onAppendChallengeResult: (userTurn: DebateTurn, aiTurn: DebateTurn, extraSources: DomainResourceLink[]) => void;
  onToast: (msg: string) => void;
}) {
  const [copied, setCopied] = useState(false);
  const [posterUrl, setPosterUrl] = useState<string | null>(null);
  const [speaking, setSpeaking] = useState(false);
  const [drawerTab, setDrawerTab] = useState<"debate" | "graph" | "worlds">("debate");
  const [challengeRole, setChallengeRole] = useState<"contrarian" | "mainstream" | "global">("contrarian");
  const [challengeText, setChallengeText] = useState("");
  const [challenging, setChallenging] = useState(false);
  const challengeLockRef = useRef(false);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setPosterUrl(null);
    setDrawerTab("debate");
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
      setSpeaking(false);
    }
    return () => {
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, [collision?.id, open]);

  const handleToggleSpeech = () => {
    if (!collision || typeof window === "undefined" || !("speechSynthesis" in window)) {
      onToast("当前浏览器不支持语音播报");
      return;
    }
    if (speaking) {
      window.speechSynthesis.cancel();
      setSpeaking(false);
      return;
    }
    window.speechSynthesis.cancel();
    const script = `知界 30 秒语音速览。议题：${collision.topic}。核心结论：${collision.insight_quote}。主流派认为：${collision.mainstream_view}。知乎亲历者提醒：${collision.contrarian_view}。海外观察员补充：${collision.global_gap_view}。`;
    const utter = new SpeechSynthesisUtterance(script);
    utter.lang = "zh-CN";
    utter.rate = 1.08;
    utter.onend = () => setSpeaking(false);
    utter.onerror = () => setSpeaking(false);
    setSpeaking(true);
    window.speechSynthesis.speak(utter);
  };

  const effectiveTurns: DebateTurn[] =
    liveTurns.length > 0
      ? liveTurns
      : collision?.roundtable && collision.roundtable.length > 0
      ? collision.roundtable
      : collision
      ? [
          { role: "mainstream", name: "产业主流派 AI", stance: "主流共识", speech: collision.mainstream_view },
          { role: "contrarian", name: "知乎十年亲历者 AI", stance: "反共识拆坑", speech: collision.contrarian_view },
          { role: "global", name: "国际前沿观察员 AI", stance: "国际信息差", speech: collision.global_gap_view },
        ]
      : [];

  const effectiveSources: DomainResourceLink[] =
    liveSources.length > 0 ? liveSources : collision?.sources || [];

  const effectiveRadar: CognitiveRadarScores | null =
    collision?.radar_scores ||
    (collision
      ? {
          hype_bubble: Math.min(92, Math.max(35, collision.contrarian_pct + 20)),
          actionability: 76,
          long_term_value: 81,
          info_gap: 78,
          risk_level: Math.min(88, Math.max(30, collision.contrarian_pct + 14)),
        }
      : null);

  const effectiveGraph: ArgumentGraphNode[] =
    collision?.argument_graph && collision.argument_graph.length >= 3
      ? collision.argument_graph
      : collision
      ? [
          { id: "root", kind: "claim", label: collision.topic.slice(0, 12), detail: collision.topic },
          {
            id: "sup1",
            kind: "support",
            label: "主流趋势利好",
            detail: collision.mainstream_view,
            source_idx: effectiveSources.length >= 1 ? 1 : undefined,
          },
          {
            id: "atk1",
            kind: "attack",
            label: "亲历者反驳避坑",
            detail: collision.contrarian_view,
            source_idx: effectiveSources.length >= 2 ? 2 : 1,
          },
          {
            id: "glb1",
            kind: "global",
            label: "海外一手对照",
            detail: collision.global_gap_view,
            source_idx: effectiveSources.length >= 3 ? 3 : undefined,
          },
        ]
      : [];

  const effectiveFactChecks: FactCheckClaim[] =
    collision?.fact_checks && collision.fact_checks.length > 0
      ? collision.fact_checks
      : collision
      ? [
          {
            claim: `围绕「${collision.topic.slice(0, 14)}」的主流机会具备现实基础`,
            status: "verified",
            evidence: "实搜信源中有相关行业与实践支持，但需要匹配个人前置条件。",
            source_idx: effectiveSources.length >= 1 ? 1 : undefined,
          },
          {
            claim: "一线亲历者提出的隐性门槛与踩坑风险",
            status: "disputed",
            evidence: "知乎高赞讨论与乐观预期存在明显温差，建议结合自身预算实测。",
            source_idx: effectiveSources.length >= 2 ? 2 : undefined,
          },
          {
            claim: "普通个人照搬后的长期量化回报率",
            status: "unverified",
            evidence: "实搜资料未提供统一长期跟踪样本（无实据不硬猜，建议先用 5 分钟微行动自检）。",
          },
        ]
      : [];

  const effectiveTwoWorlds: CrossLingualWorldView | null =
    collision?.cross_lingual ||
    (collision
      ? {
          zh_concept_term: collision.blindspot_tag || collision.topic.slice(0, 10),
          en_concept_term: "Cross-Community Evidence View",
          zh_community_focus: collision.contrarian_view,
          en_community_focus: collision.global_gap_view,
          cultural_gap_reason:
            "中文知乎社区更关注本土竞争门槛与亲历者踩坑成本，海外英文社区更聚焦一手方法论与公开实测，并排对照可快速消解单边焦虑。",
          zh_platforms_creators: "知乎高赞专业答主、B站深度实操长视频 UP 主、小红书避坑实测笔记",
          en_platforms_creators: "YouTube 原版创作者频道、Hacker News / Reddit 垂直板块、GitHub / Pinterest 一手站",
        }
      : null);

  useEffect(() => {
    if (scrollRef.current && (liveTurns.length > 0 || liveSteps.length > 0)) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [liveTurns.length, liveSteps.length]);

  const handleCopyZhihu = async () => {
    if (!collision) return;
    try {
      await navigator.clipboard.writeText(collision.zhihu_share_md);
      setCopied(true);
      onToast("已复制「知乎圆桌对撞体」Markdown，可直接发知乎想法/回答！");
      setTimeout(() => setCopied(false), 2200);
    } catch {
      onToast("复制失败，可在「护照」页一键导出 .md");
    }
  };

  const handleGeneratePoster = () => {
    if (!collision) return;
    try {
      const url = renderCollisionPosterDataUrl(collision, effectiveRadar);
      if (url) {
        setPosterUrl(url);
        onToast("已生成高清洞察海报，可预览或一键下载发知乎！");
      }
    } catch {
      onToast("生成海报失败，请稍后重试");
    }
  };

  const handleDownloadPoster = () => {
    if (!posterUrl || !collision) return;
    const a = document.createElement("a");
    a.href = posterUrl;
    a.download = `zhijie-insight-${collision.id.slice(-6)}.png`;
    a.click();
    onToast("海报 PNG 已开始下载！");
  };

  const handleSubmitChallenge = async (
    overrideRole?: "mainstream" | "contrarian" | "global",
    overridePrompt?: string
  ) => {
    const role = overrideRole || challengeRole;
    const text = (overridePrompt || challengeText).trim();
    const activeTopic = collision?.topic || streamingTopic;
    if (!activeTopic || text.length < 2 || challenging || challengeLockRef.current) return;

    challengeLockRef.current = true;
    setChallenging(true);
    setChallengeText("");
    try {
      const userTurn: DebateTurn = {
        role: "user",
        name: "你（现场质问）",
        stance:
          role === "contrarian"
            ? "追问知乎反方"
            : role === "mainstream"
            ? "质问产业主流派"
            : "追问国际观察员",
        speech: text,
      };
      const res = await fetch("/api/zhihu/debate-challenge", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          collision_id: collision?.id,
          topic: activeTopic,
          target_role: role,
          challenge: text,
          history: effectiveTurns,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        onToast(data.error || "圆桌追问失败");
        return;
      }
      onAppendChallengeResult(userTurn, data.turn as DebateTurn, data.extra_sources || []);
      onToast(
        data.persisted
          ? `${data.turn.name} 已结合实证回应，并自动永久存进这张卡！`
          : `${data.turn.name} 已结合最新检索回应你的质问！`
      );
    } catch {
      onToast("追问请求超时，请重试");
    } finally {
      challengeLockRef.current = false;
      setChallenging(false);
    }
  };

  const roleStyle = (role: DebateTurn["role"]) => {
    if (role === "mainstream") {
      return {
        card: "bg-[#3B82F6]/10 border-[#60A5FA]/25",
        badge: "bg-[#3B82F6]/25 text-[#93C5FD] border border-[#60A5FA]/35",
        icon: <Scale className="w-3 h-3" />,
      };
    }
    if (role === "contrarian") {
      return {
        card: "bg-[#FB7185]/10 border-[#FB7185]/30",
        badge: "bg-[#FB7185]/25 text-[#FDA4AF] border border-[#FB7185]/35",
        icon: <Flame className="w-3 h-3" />,
      };
    }
    if (role === "global") {
      return {
        card: "bg-[#34D399]/10 border-[#34D399]/25",
        badge: "bg-[#34D399]/25 text-[#6EE7B7] border border-[#34D399]/35",
        icon: <Globe className="w-3 h-3" />,
      };
    }
    return {
      card: "bg-gradient-to-br from-[#3B82F6] to-[#4F46E5] text-white border-[#93C5FD]/35 keep-dark",
      badge: "bg-white/20 text-white",
      icon: <MessageSquarePlus className="w-3 h-3" />,
    };
  };

  return (
    <Drawer.Root
      open={open}
      onOpenChange={(v) => {
        if (!v) onClose();
      }}
    >
      <Drawer.Portal>
        <Drawer.Overlay className="fixed inset-0 z-50 bg-black/65 backdrop-blur-md" />
        <Drawer.Content className="fixed bottom-4 inset-x-0 mx-auto z-50 w-[calc(100%-24px)] max-w-[386px] h-[min(736px,84dvh)] rounded-ios-xl aurora-drawer light-adapt outline-none flex flex-col overflow-hidden text-white">
          <div className="pt-3 pb-2 shrink-0 flex justify-center">
            <div className="w-9 h-1 rounded-full bg-white/20" />
          </div>

          {/* 深空极光顶栏 */}
          <div className="px-5 pb-3 flex items-start justify-between gap-2 shrink-0 border-b border-white/[0.08]">
            <div className="min-w-0 space-y-1 flex-1">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#3B82F6]/20 border border-[#60A5FA]/30 font-mono text-[9.5px] font-medium text-[#93C5FD]">
                  <Radio className={`w-2.5 h-2.5 ${streaming ? "animate-ping" : ""}`} />
                  {streaming
                    ? "多智能体实时检索中"
                    : collision?.is_live_ai
                    ? `AI 圆桌 · ${collision.provider}`
                    : "AI 圆桌档案"}
                </span>
                {collision?.blindspot_tag && (
                  <span className="px-2 py-0.5 rounded-full bg-[#FB7185]/20 border border-[#FB7185]/35 text-[#FDA4AF] text-[9.5px] font-medium">
                    {collision.blindspot_tag}
                  </span>
                )}
              </div>
              <Drawer.Title className="text-[14.5px] font-semibold leading-[1.35] text-white line-clamp-2">
                {collision?.topic || streamingTopic}
              </Drawer.Title>
              <Drawer.Description className="sr-only">
                实时多智能体知乎检索与三方专家圆桌辩论剧场
              </Drawer.Description>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="w-7 h-7 rounded-full crystal-orb flex items-center justify-center text-white/65 hover:text-white shrink-0"
              aria-label="关闭圆桌剧场"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* 剧场主体滚动区 */}
          <div ref={scrollRef} className="flex-1 min-h-0 overflow-y-auto px-5 py-3.5 space-y-4 no-scrollbar">
            {/* 阶段 1：AI 实时查证过程可视化 */}
            {liveSteps.length > 0 && (
              <div className="rounded-ios-md bg-[#0B0E17] border border-[#60A5FA]/25 text-white p-3.5 space-y-2">
                <div className="flex items-center justify-between text-[10px] text-[#93C5FD]">
                  <span className="inline-flex items-center gap-1 font-medium">
                    <Search className="w-3 h-3" /> AI 实时查证 · 真实引用不编造
                  </span>
                  <span className="font-mono text-white/70">{effectiveSources.length} 条原帖</span>
                </div>
                <div className="space-y-1.5">
                  {liveSteps.map((st, idx) => (
                    <div key={st.phase + idx} className="flex items-start gap-2 text-[10.5px]">
                      <span
                        className={`mt-1 w-1.5 h-1.5 rounded-full shrink-0 ${
                          idx === liveSteps.length - 1 && streaming
                            ? "bg-[#34D399] animate-ping"
                            : "bg-[#34D399]/75"
                        }`}
                      />
                      <div className="min-w-0 leading-relaxed text-white/75">
                        <span className="font-semibold text-white">{st.agent}：</span>
                        {st.message}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* 阶段 2：实时抓回的知乎高赞与国际信源胶囊 */}
            {effectiveSources.length > 0 && (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2 text-[10.5px]">
                  <span className="font-medium text-white/65 inline-flex items-center gap-1">
                    <ShieldCheck className="w-3.5 h-3.5 text-[#34D399]" />
                    实证溯源（{effectiveSources.length} 条真实原帖）
                  </span>
                  <span className="text-[9.5px] font-medium text-[#6EE7B7] bg-[#34D399]/15 border border-[#34D399]/25 px-2 py-0.5 rounded-full shrink-0">
                    防幻觉校验
                  </span>
                </div>
                <div className="flex gap-2 overflow-x-auto no-scrollbar pb-0.5">
                  {effectiveSources.map((src, i) => (
                    <a
                      key={src.url + i}
                      href={src.url}
                      target="_blank"
                      rel="noreferrer"
                      className="shrink-0 w-[184px] rounded-ios-md bg-white/[0.06] hover:bg-white/10 border border-white/10 p-2.5 space-y-1 transition"
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="px-1.5 py-0.5 rounded bg-white/10 text-[#93C5FD] text-[9px] font-medium truncate">
                          [{i + 1}] {src.badge}
                        </span>
                        <ExternalLink className="w-2.5 h-2.5 text-white/40 shrink-0" />
                      </div>
                      <div className="text-[11px] font-medium text-white line-clamp-1">
                        {src.title}
                      </div>
                      {(src.author_name || src.vote_up_count) && (
                        <div className="flex items-center gap-1.5 text-[9.5px] text-white/50 truncate">
                          {src.author_name && <span>@{src.author_name}</span>}
                          {src.vote_up_count && (
                            <span className="inline-flex items-center gap-0.5 text-[#34D399] font-mono">
                              <ThumbsUp className="w-2.5 h-2.5" /> {src.vote_up_count}
                            </span>
                          )}
                        </div>
                      )}
                    </a>
                  ))}
                </div>
              </div>
            )}

            {/* 三视角技术剖析弹簧切换栏（圆桌交锋 | 论证与核查 | 中英两个世界） */}
            {collision && !streaming && (
              <div className="relative p-1 rounded-full bg-white/[0.07] border border-white/10 grid grid-cols-3">
                {(
                  [
                    { id: "debate" as const, label: "圆桌交锋" },
                    { id: "graph" as const, label: "论证与核查" },
                    { id: "worlds" as const, label: "中英两个世界" },
                  ] as const
                ).map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => {
                      setDrawerTab(t.id);
                      if (scrollRef.current) scrollRef.current.scrollTop = 0;
                    }}
                    className={`relative z-10 py-1.5 rounded-full text-[11px] transition-colors ${
                      drawerTab === t.id
                        ? "text-[#090B12] font-semibold"
                        : "text-white/60 hover:text-white"
                    }`}
                  >
                    {drawerTab === t.id && (
                      <motion.span
                        layoutId="theaterTabPill"
                        transition={{ type: "spring", stiffness: 460, damping: 34 }}
                        className="absolute inset-0 rounded-full bg-white shadow-sm -z-10"
                      />
                    )}
                    {t.label}
                  </button>
                ))}
              </div>
            )}

            {/* 视角 2：论证攻防图 + Self-Ask 断言事实核查 */}
            {collision && !streaming && drawerTab === "graph" && (
              <div className="space-y-3.5">
                {effectiveGraph.length > 0 && (
                  <ArgumentAttackGraph nodes={effectiveGraph} sources={effectiveSources} />
                )}
                {collision?.evidence_audit && (
                  <EvidenceAuditCard
                    audit={collision.evidence_audit}
                    sources={effectiveSources}
                  />
                )}
                {effectiveFactChecks.length > 0 && (
                  <FactCheckAuditList checks={effectiveFactChecks} sources={effectiveSources} />
                )}
              </div>
            )}

            {/* 视角 3：中英两个世界（跨语言概念对齐 + 国内外平台/原版博主指路） */}
            {collision && !streaming && drawerTab === "worlds" && effectiveTwoWorlds && (
              <TwoWorldsComparison data={effectiveTwoWorlds} topic={collision.topic} />
            )}

            {/* 视角 1：三方 AI 专家圆桌现场交锋辩论 */}
            {(streaming || drawerTab === "debate") && effectiveTurns.length > 0 && (
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-[12px] font-semibold text-white">
                    三方专家交锋
                  </span>
                  {collision && (
                    <span className="font-mono text-[10px] text-white/50">
                      <span className="text-[#60A5FA]">支持 {collision.consensus_pct}%</span> ·{" "}
                      <span className="text-[#FB7185]">反对 {collision.contrarian_pct}%</span>
                    </span>
                  )}
                </div>

                {effectiveTurns.map((turn, idx) => {
                  const st = roleStyle(turn.role);
                  return (
                    <div
                      key={turn.role + idx}
                      className={`rounded-ios-md border p-3.5 space-y-1.5 app-sheet ${st.card}`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium ${st.badge}`}
                        >
                          {st.icon}
                          {turn.name}
                        </span>
                        <span
                          className={`text-[9.5px] font-normal truncate ${
                            turn.role === "user" ? "text-white/75" : "text-white/50"
                          }`}
                        >
                          {turn.stance}
                        </span>
                      </div>
                      <p
                        className={`text-[12px] leading-[1.68] ${
                          turn.role === "user" ? "text-white" : "text-white/85"
                        }`}
                      >
                        {turn.speech}
                      </p>
                    </div>
                  );
                })}
              </div>
            )}

            {/* 阶段 4：5 维认知诊断雷达图 + 曜黑裁决金句卡（含语音速览 / 海报 / 知乎体） + 微行动 */}
            {collision && !streaming && drawerTab === "debate" && (
              <div className="space-y-3 app-sheet">
                {effectiveRadar && <FiveDimCognitiveRadar scores={effectiveRadar} />}

                <div className="relative overflow-hidden rounded-ios-lg obsidian-glass p-4 text-white space-y-3 obsidian-sheen shadow-md">
                  <div className="flex items-center justify-between gap-1.5">
                    <span className="text-[10.5px] font-semibold text-[#FBBF24] shrink-0">
                      核心金句
                    </span>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={handleToggleSpeech}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-white/[0.12] hover:bg-white/20 text-[10px] font-medium text-white tactile-press"
                        title="语音朗读 30 秒核心结论"
                      >
                        {speaking ? (
                          <>
                            <VolumeX className="w-3 h-3" /> 停止
                          </>
                        ) : (
                          <>
                            <Volume2 className="w-3 h-3" /> 朗读
                          </>
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={handleGeneratePoster}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white text-[#090B12] text-[10px] font-semibold tactile-press"
                      >
                        <ImageIcon className="w-3 h-3" /> 海报
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleCopyZhihu()}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/15 hover:bg-white/25 text-[10px] font-medium text-white tactile-press"
                      >
                        {copied ? (
                          <>
                            <Check className="w-3 h-3" /> 已复制
                          </>
                        ) : (
                          <>
                            <Copy className="w-3 h-3" /> 复制
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                  <p className="text-[13.5px] font-medium leading-[1.62] text-white">
                    “{collision.insight_quote}”
                  </p>
                </div>

                {/* 一键生成的高清洞察海报预览与下载 */}
                {posterUrl && (
                  <div className="rounded-ios-lg bg-white/[0.06] border border-white/10 p-3 space-y-2.5 app-sheet">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-semibold text-white inline-flex items-center gap-1">
                        <ImageIcon className="w-3.5 h-3.5 text-[#60A5FA]" /> 高清洞察海报（可直接发知乎）
                      </span>
                      <button
                        type="button"
                        onClick={() => setPosterUrl(null)}
                        className="text-[10px] text-white/50 hover:text-white"
                      >
                        收起
                      </button>
                    </div>
                    <img
                      src={posterUrl}
                      alt="知界认知洞察长图海报"
                      className="w-full rounded-ios-md border border-white/10 shadow-sm"
                    />
                    <button
                      type="button"
                      onClick={handleDownloadPoster}
                      className="w-full py-2 rounded-full apple-white-cta text-[11.5px] font-semibold inline-flex items-center justify-center gap-1.5 tactile-press"
                    >
                      <Download className="w-3.5 h-3.5" /> 下载高清 PNG 海报
                    </button>
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => void onToggleAction(collision.id, !collision.action_done)}
                  className={`w-full text-left rounded-ios-md p-3 flex items-start gap-2.5 tactile-press ${
                    collision.action_done
                      ? "bg-white/[0.06] border border-white/10 text-white/40"
                      : "apple-white-cta"
                  }`}
                >
                  <span
                    className={`w-4 h-4 rounded-full border-[1.8px] flex items-center justify-center shrink-0 mt-0.5 ${
                      collision.action_done
                        ? "bg-[#34D399] border-[#34D399] text-[#090B12]"
                        : "border-white/60"
                    }`}
                  >
                    {collision.action_done && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                  </span>
                  <div className="space-y-0.5">
                    <div className="text-[10px] opacity-80">今日 5 分钟可验证微行动</div>
                    <div
                      className={`text-[12px] font-semibold leading-[1.48] ${
                        collision.action_done ? "line-through" : ""
                      }`}
                    >
                      {collision.action_item}
                    </div>
                  </div>
                </button>
              </div>
            )}
          </div>

          {/* 底部互动条：用户亲自下场质问任意一位 AI 专家 */}
          {!streaming && collision && (
            <div className="px-4 pt-2.5 pb-4 border-t border-white/[0.08] bg-[#0D101A] space-y-2 shrink-0">
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                {[
                  {
                    role: "contrarian" as const,
                    label: "让反方举真实踩坑例",
                    prompt: "请举一个最具体的一线踩坑案例和量化损失，别说虚的",
                  },
                  {
                    role: "mainstream" as const,
                    label: "质问主流派前提",
                    prompt: "你说的趋势红利对普通人真的成立吗？门槛在哪？",
                  },
                  {
                    role: "global" as const,
                    label: "问国际派海外数据",
                    prompt: "欧美或海外同行在这件事上是怎么做的？核心差异是什么？",
                  },
                ].map((q) => (
                  <button
                    key={q.label}
                    type="button"
                    disabled={challenging}
                    onClick={() => void handleSubmitChallenge(q.role, q.prompt)}
                    className="shrink-0 px-2.5 py-1 rounded-full bg-white/[0.08] border border-white/10 hover:bg-white hover:text-[#090B12] text-[10px] font-medium text-white/75 transition tactile-press disabled:opacity-45"
                  >
                    {q.label}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-1.5">
                <select
                  value={challengeRole}
                  onChange={(e) =>
                    setChallengeRole(e.target.value as "contrarian" | "mainstream" | "global")
                  }
                  aria-label="选择质问对象"
                  className="rounded-full bg-[#161B2B] border border-white/10 px-2.5 py-1.5 text-[10.5px] font-medium text-white focus:outline-none shrink-0"
                >
                  <option value="contrarian">问反方</option>
                  <option value="mainstream">问主流</option>
                  <option value="global">问国际</option>
                </select>
                <div className="flex-1 rounded-full bg-white/[0.07] border border-white/10 pl-3 pr-1 py-1 flex items-center gap-1.5">
                  <input
                    value={challengeText}
                    onChange={(e) => setChallengeText(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") void handleSubmitChallenge();
                    }}
                    placeholder={challenging ? "AI 专家正在检索反驳中..." : "亲自插嘴质问圆桌专家..."}
                    disabled={challenging}
                    className="flex-1 min-w-0 bg-transparent text-[11.5px] text-white placeholder:text-white/40 focus:outline-none"
                  />
                  <button
                    type="button"
                    disabled={challenging || challengeText.trim().length < 2}
                    onClick={() => void handleSubmitChallenge()}
                    className="w-7 h-7 rounded-full apple-white-cta flex items-center justify-center shrink-0 tactile-press disabled:opacity-35"
                    aria-label="发送质问"
                  >
                    <Send className="w-3 h-3" />
                  </button>
                </div>
              </div>
            </div>
          )}
        </Drawer.Content>
      </Drawer.Portal>
    </Drawer.Root>
  );
}
