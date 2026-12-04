"use client";

import React, { useEffect, useRef, useState } from "react";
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
  Sparkles,
  ThumbsUp,
  X,
  Zap,
} from "lucide-react";
import { renderCollisionPosterDataUrl } from "@/lib/poster-generator";
import type {
  CognitiveCollisionView,
  CognitiveRadarScores,
  DebateTurn,
  DomainResourceLink,
} from "@/lib/types";

interface AgentStepLog {
  phase: string;
  agent: string;
  message: string;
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
    <div className="rounded-[20px] bg-slate-50 border border-slate-200/80 p-3 flex items-center justify-between gap-2">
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
            stroke="rgba(15,23,42,0.09)"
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
              stroke="rgba(15,23,42,0.08)"
              strokeWidth="1"
            />
          );
        })}
        <polygon
          points={polyStr}
          fill="rgba(0,102,255,0.18)"
          stroke="#0066FF"
          strokeWidth="2"
        />
        {axes.map((a, i) => {
          const p = pt(i, Math.max(0.18, a.val / 100));
          const lp = pt(i, 1.24);
          return (
            <g key={a.label}>
              <circle cx={p.x} cy={p.y} r="3" fill="#0066FF" />
              <text
                x={lp.x}
                y={lp.y + 3}
                textAnchor="middle"
                fontSize="9.5"
                fontWeight="600"
                fill="#334155"
              >
                {a.label}
              </text>
            </g>
          );
        })}
      </svg>

      <div className="flex-1 min-w-0 space-y-1.5">
        <div className="text-[10.5px] font-semibold text-[#0F172A]">AI 5 维真相体检</div>
        {axes.map((a) => (
          <div key={a.label} className="space-y-0.5">
            <div className="flex items-center justify-between text-[9.5px]">
              <span className="text-slate-500">{a.label}</span>
              <span className="font-mono font-semibold text-[#0F172A]">{a.val}</span>
            </div>
            <div className="h-1 rounded-full bg-slate-200 overflow-hidden">
              <div
                className={`h-full rounded-full ${
                  a.label === "炒作泡沫" || a.label === "踩坑风险"
                    ? "bg-amber-500"
                    : "bg-[#0066FF]"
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
  const [challengeRole, setChallengeRole] = useState<"contrarian" | "mainstream" | "global">("contrarian");
  const [challengeText, setChallengeText] = useState("");
  const [challenging, setChallenging] = useState(false);
  const challengeLockRef = useRef(false);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setPosterUrl(null);
  }, [collision?.id, open]);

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
        card: "bg-blue-50/75 border-blue-200/70",
        badge: "bg-[#0066FF] text-white",
        icon: <Scale className="w-3 h-3" />,
      };
    }
    if (role === "contrarian") {
      return {
        card: "bg-amber-50/85 border-amber-200/80",
        badge: "bg-amber-500 text-white",
        icon: <Flame className="w-3 h-3" />,
      };
    }
    if (role === "global") {
      return {
        card: "bg-emerald-50/75 border-emerald-200/70",
        badge: "bg-emerald-600 text-white",
        icon: <Globe className="w-3 h-3" />,
      };
    }
    return {
      card: "bg-[#111318] text-white border-[#111318]",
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
        <Drawer.Overlay className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm" />
        <Drawer.Content className="fixed bottom-4 inset-x-0 mx-auto z-50 w-[calc(100%-24px)] max-w-[386px] h-[min(736px,84dvh)] rounded-[30px] bg-white/95 backdrop-blur-3xl border border-white shadow-[0_24px_64px_rgba(15,23,42,0.28)] outline-none flex flex-col overflow-hidden text-[#0F172A]">
          <div className="pt-3 pb-2 shrink-0 flex justify-center">
            <div className="w-9 h-1 rounded-full bg-slate-300" />
          </div>

          {/* 顶栏 */}
          <div className="px-5 pb-3 flex items-start justify-between gap-2 shrink-0 border-b border-slate-200/70">
            <div className="min-w-0 space-y-1 flex-1">
              <div className="flex flex-wrap items-center gap-1.5">
                <span
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full font-mono text-[9.5px] font-semibold ${
                    streaming
                      ? "bg-blue-50 text-[#0066FF] border border-blue-200"
                      : collision?.is_live_ai
                      ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                      : "bg-amber-50 text-amber-700 border border-amber-200"
                  }`}
                >
                  <Radio className={`w-2.5 h-2.5 ${streaming ? "animate-ping" : ""}`} />
                  {streaming
                    ? "多智能体实时检索辩论中"
                    : collision?.is_live_ai
                    ? `AI圆桌 · ${collision.provider}`
                    : "AI 圆桌档案"}
                </span>
                {collision?.blindspot_tag && (
                  <span className="px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-100 text-[9.5px] font-semibold">
                    ⚡ {collision.blindspot_tag}
                  </span>
                )}
              </div>
              <Drawer.Title className="text-[14.5px] font-semibold leading-[1.35] text-[#0F172A] line-clamp-2">
                {collision?.topic || streamingTopic}
              </Drawer.Title>
              <Drawer.Description className="sr-only">
                实时多智能体知乎检索与三方专家圆桌辩论剧场
              </Drawer.Description>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="w-7 h-7 rounded-full bg-slate-100 flex items-center justify-center text-slate-500 hover:text-[#0F172A] shrink-0"
              aria-label="关闭圆桌剧场"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* 剧场主体滚动区 */}
          <div ref={scrollRef} className="flex-1 min-h-0 overflow-y-auto px-5 py-3.5 space-y-4 no-scrollbar">
            {/* 阶段 1：AI 实时查证过程可视化 */}
            {liveSteps.length > 0 && (
              <div className="rounded-[18px] bg-slate-950 text-white p-3 space-y-2">
                <div className="flex items-center justify-between text-[10px] text-sky-300">
                  <span className="inline-flex items-center gap-1 font-semibold">
                    <Search className="w-3 h-3" /> AI 实时查证 · 真实引用不编造
                  </span>
                  <span className="font-mono">{effectiveSources.length} 条原帖</span>
                </div>
                <div className="space-y-1.5">
                  {liveSteps.map((st, idx) => (
                    <div key={st.phase + idx} className="flex items-start gap-2 text-[10.5px]">
                      <span
                        className={`mt-1 w-1.5 h-1.5 rounded-full shrink-0 ${
                          idx === liveSteps.length - 1 && streaming
                            ? "bg-amber-400 animate-ping"
                            : "bg-emerald-400"
                        }`}
                      />
                      <div className="min-w-0 leading-relaxed text-white/80">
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
                  <span className="font-semibold text-slate-600 inline-flex items-center gap-1">
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                    严格实证溯源（{effectiveSources.length} 条真实原帖可点查）
                  </span>
                  <span className="text-[9.5px] font-medium text-emerald-700 bg-emerald-50 border border-emerald-200/70 px-1.5 py-0.5 rounded-full shrink-0">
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
                      className="shrink-0 w-[184px] rounded-[14px] bg-slate-50 hover:bg-blue-50/60 border border-slate-200/80 p-2.5 space-y-1 transition"
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span
                          className={`px-1.5 py-0.5 rounded text-[9px] font-semibold truncate ${
                            src.source_kind === "zhihu" || src.url.includes("zhihu.com")
                              ? "bg-blue-50 text-[#0066FF]"
                              : src.region === "global"
                              ? "bg-indigo-50 text-indigo-600"
                              : "bg-emerald-50 text-emerald-700"
                          }`}
                        >
                          [{i + 1}] {src.badge}
                        </span>
                        <ExternalLink className="w-2.5 h-2.5 text-slate-400 shrink-0" />
                      </div>
                      <div className="text-[11px] font-semibold text-[#0F172A] line-clamp-1">
                        {src.title}
                      </div>
                      {(src.author_name || src.vote_up_count) && (
                        <div className="flex items-center gap-1.5 text-[9.5px] text-slate-500 truncate">
                          {src.author_name && <span>@{src.author_name}</span>}
                          {src.vote_up_count && (
                            <span className="inline-flex items-center gap-0.5 text-[#0066FF] font-mono">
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

            {/* 阶段 3：三方 AI 专家圆桌现场交锋辩论 */}
            {effectiveTurns.length > 0 && (
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-[12px] font-semibold text-[#0F172A] inline-flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-[#0066FF]" />
                    三方 AI 专家圆桌实时交锋
                  </span>
                  {collision && (
                    <span className="font-mono text-[10px] text-slate-500">
                      共识 {collision.consensus_pct}% / 反共识 {collision.contrarian_pct}%
                    </span>
                  )}
                </div>

                {effectiveTurns.map((turn, idx) => {
                  const st = roleStyle(turn.role);
                  return (
                    <div
                      key={turn.role + idx}
                      className={`rounded-[18px] border p-3.5 space-y-1.5 app-sheet ${st.card}`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold ${st.badge}`}
                        >
                          {st.icon}
                          {turn.name}
                        </span>
                        <span
                          className={`text-[9.5px] font-medium truncate ${
                            turn.role === "user" ? "text-white/65" : "text-slate-500"
                          }`}
                        >
                          {turn.stance}
                        </span>
                      </div>
                      <p
                        className={`text-[12px] leading-[1.68] ${
                          turn.role === "user" ? "text-white" : "text-slate-800"
                        }`}
                      >
                        {turn.speech}
                      </p>
                    </div>
                  );
                })}
              </div>
            )}

            {/* 阶段 4：5 维认知诊断雷达图 + 曜黑裁决金句卡 + 微行动 */}
            {collision && !streaming && (
              <div className="space-y-3 app-sheet">
                {effectiveRadar && <FiveDimCognitiveRadar scores={effectiveRadar} />}

                <div className="rounded-[20px] bg-gradient-to-br from-[#161923] via-[#10131A] to-[#0B0D12] p-4 text-white space-y-3 shadow-md">
                  <div className="flex items-center justify-between gap-1.5">
                    <span className="inline-flex items-center gap-1 text-[10.5px] font-semibold text-amber-300 shrink-0">
                      <Zap className="w-3 h-3" /> 圆桌核心金句
                    </span>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={handleGeneratePoster}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#0066FF] hover:bg-[#0052CC] text-[10px] font-semibold text-white tactile-press"
                      >
                        <ImageIcon className="w-3 h-3" /> 存海报图
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleCopyZhihu()}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/15 hover:bg-white/25 text-[10px] font-medium text-white tactile-press"
                      >
                        {copied ? (
                          <>
                            <Check className="w-3 h-3 text-emerald-400" /> 已复制
                          </>
                        ) : (
                          <>
                            <Copy className="w-3 h-3" /> 复制知乎体
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                  <p className="text-[13px] font-medium leading-[1.6] text-white">
                    “{collision.insight_quote}”
                  </p>
                </div>

                {/* 一键生成的高清洞察长图海报预览与下载 */}
                {posterUrl && (
                  <div className="rounded-[20px] bg-slate-50 border border-blue-200/80 p-3 space-y-2.5 app-sheet">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-semibold text-[#0052CC] inline-flex items-center gap-1">
                        <ImageIcon className="w-3.5 h-3.5" /> 高清认知洞察海报（可直接配图发知乎）
                      </span>
                      <button
                        type="button"
                        onClick={() => setPosterUrl(null)}
                        className="text-[10px] text-slate-400 hover:text-slate-700"
                      >
                        收起
                      </button>
                    </div>
                    <img
                      src={posterUrl}
                      alt="知界认知洞察长图海报"
                      className="w-full rounded-[14px] border border-slate-200/80 shadow-sm"
                    />
                    <button
                      type="button"
                      onClick={handleDownloadPoster}
                      className="w-full py-2 rounded-full bg-[#0066FF] hover:bg-[#0052CC] text-white text-[11.5px] font-semibold inline-flex items-center justify-center gap-1.5 tactile-press"
                    >
                      <Download className="w-3.5 h-3.5" /> 下载高清 PNG 海报
                    </button>
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => void onToggleAction(collision.id, !collision.action_done)}
                  className={`w-full text-left rounded-[18px] p-3 flex items-start gap-2.5 tactile-press ${
                    collision.action_done ? "bg-slate-100 text-slate-400" : "apple-white-cta"
                  }`}
                >
                  <span
                    className={`w-4 h-4 rounded-full border-[1.8px] flex items-center justify-center shrink-0 mt-0.5 ${
                      collision.action_done
                        ? "bg-emerald-500 border-emerald-500 text-white"
                        : "border-white/50"
                    }`}
                  >
                    {collision.action_done && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                  </span>
                  <div className="space-y-0.5">
                    <div className="text-[10px] opacity-70">今日 5 分钟可验证微行动</div>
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

          {/* 底部互动条：用户亲自下场质问任意一位 AI 专家！ */}
          {!streaming && collision && (
            <div className="px-4 pt-2.5 pb-4 border-t border-slate-200/80 bg-white/95 space-y-2 shrink-0">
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
                    className="shrink-0 px-2.5 py-1 rounded-full bg-slate-100 hover:bg-blue-50 hover:text-[#0066FF] text-[10px] font-medium text-slate-600 transition tactile-press disabled:opacity-45"
                  >
                    ⚡ {q.label}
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
                  className="rounded-full bg-slate-100 border border-slate-200 px-2.5 py-1.5 text-[10.5px] font-semibold text-[#0F172A] focus:outline-none shrink-0"
                >
                  <option value="contrarian">问反方</option>
                  <option value="mainstream">问主流</option>
                  <option value="global">问国际</option>
                </select>
                <div className="flex-1 rounded-full bg-slate-100 border border-slate-200 pl-3 pr-1 py-1 flex items-center gap-1.5">
                  <input
                    value={challengeText}
                    onChange={(e) => setChallengeText(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") void handleSubmitChallenge();
                    }}
                    placeholder={challenging ? "AI 专家正在检索反驳中..." : "亲自插嘴质问圆桌专家..."}
                    disabled={challenging}
                    className="flex-1 min-w-0 bg-transparent text-[11.5px] text-[#0F172A] placeholder:text-slate-400 focus:outline-none"
                  />
                  <button
                    type="button"
                    disabled={challenging || challengeText.trim().length < 2}
                    onClick={() => void handleSubmitChallenge()}
                    className="w-7 h-7 rounded-full bg-[#0066FF] text-white flex items-center justify-center shrink-0 tactile-press disabled:opacity-40"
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
