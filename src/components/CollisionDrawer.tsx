"use client";

import React, { useState } from "react";
import { Drawer } from "vaul";
import {
  Check,
  Copy,
  ExternalLink,
  Flame,
  Globe,
  Scale,
  Sparkles,
  X,
  Zap,
} from "lucide-react";
import type { CognitiveCollisionView } from "@/lib/types";

export function CollisionDrawer({
  collision,
  onClose,
  onToggleAction,
  onAskAiFollowup,
  onToast,
}: {
  collision: CognitiveCollisionView | null;
  onClose: () => void;
  onToggleAction: (id: string, done: boolean) => Promise<void>;
  onAskAiFollowup: (prompt: string) => void;
  onToast: (msg: string) => void;
}) {
  const [copied, setCopied] = useState(false);

  const handleCopyZhihu = async () => {
    if (!collision) return;
    try {
      await navigator.clipboard.writeText(collision.zhihu_share_md);
      setCopied(true);
      onToast("已复制「知乎想法 / 回答体」Markdown，可直接粘贴发知乎！");
      setTimeout(() => setCopied(false), 2200);
    } catch {
      onToast("复制失败，请前往「护照」页一键导出 Markdown");
    }
  };

  return (
    <Drawer.Root
      open={Boolean(collision)}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <Drawer.Portal>
        <Drawer.Overlay className="fixed inset-0 z-50 bg-slate-900/35 backdrop-blur-sm" />
        <Drawer.Content className="fixed bottom-4 inset-x-0 mx-auto z-50 w-[calc(100%-24px)] max-w-[386px] max-h-[86dvh] rounded-[30px] bg-white/95 backdrop-blur-3xl border border-white shadow-[0_24px_64px_rgba(15,23,42,0.24)] outline-none flex flex-col overflow-hidden text-[#0F172A]">
          <div className="pt-3 pb-2 shrink-0 flex justify-center">
            <div className="w-9 h-1 rounded-full bg-slate-300" />
          </div>

          {collision && (
            <div className="overflow-y-auto px-5 pb-6 pt-1 space-y-4 no-scrollbar">
              {/* 顶部实时 AI 溯源条 */}
              <div className="flex items-start justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5 min-w-0 flex-1">
                  <span
                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full font-mono text-[9.5px] font-semibold max-w-full truncate ${
                      collision.is_live_ai
                        ? "bg-emerald-50 text-emerald-700 border border-emerald-200/80"
                        : "bg-amber-50 text-amber-700 border border-amber-200/80"
                    }`}
                  >
                    <span
                      className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                        collision.is_live_ai ? "bg-emerald-500" : "bg-amber-500"
                      }`}
                    />
                    <span className="truncate">
                      {collision.is_live_ai ? `真AI · ${collision.provider}` : "离线兜底"}
                    </span>
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-blue-50 text-[#0066FF] text-[10px] font-semibold shrink-0">
                    {collision.blindspot_tag}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  className="w-7 h-7 rounded-full bg-slate-100 flex items-center justify-center text-slate-500 hover:text-[#0F172A] shrink-0"
                  aria-label="关闭"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* 标题与观点分裂条 */}
              <div className="space-y-2.5">
                <Drawer.Title className="text-[16px] font-semibold leading-[1.4] text-[#0F172A]">
                  {collision.topic}
                </Drawer.Title>
                <Drawer.Description className="sr-only">
                  三方认知对撞分析结果，包含主流共识、知乎反共识避坑与国际一手信息差。
                </Drawer.Description>

                {/* 可视化正反共识分裂仪 */}
                <div className="rounded-[18px] bg-slate-50 border border-slate-200/80 p-3 space-y-2">
                  <div className="flex items-center justify-between text-[10.5px]">
                    <span className="font-semibold text-[#0066FF]">
                      主流共识 {collision.consensus_pct}%
                    </span>
                    <span className="text-slate-500 font-medium">{collision.split_label}</span>
                    <span className="font-semibold text-amber-600">
                      反共识 {collision.contrarian_pct}%
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-amber-100 overflow-hidden flex">
                    <div
                      className="h-full bg-gradient-to-r from-[#0066FF] to-sky-400 transition-all duration-500"
                      style={{ width: `${collision.consensus_pct}%` }}
                    />
                    <div
                      className="h-full bg-gradient-to-r from-amber-400 to-orange-500 transition-all duration-500"
                      style={{ width: `${collision.contrarian_pct}%` }}
                    />
                  </div>
                </div>
              </div>

              {/* 曜黑核心洞察金句卡（一键复制发知乎想法） */}
              <div className="rounded-[20px] bg-gradient-to-br from-[#161923] via-[#10131A] to-[#0B0D12] p-4 text-white space-y-2.5 shadow-md">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1 text-[10.5px] font-semibold text-amber-300">
                    <Zap className="w-3 h-3" /> 核心认知洞察
                  </span>
                  <button
                    type="button"
                    onClick={() => void handleCopyZhihu()}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/15 hover:bg-white/25 text-[10px] font-medium text-white tactile-press"
                  >
                    {copied ? (
                      <>
                        <Check className="w-3 h-3 text-emerald-400" /> 已复制知乎体
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3" /> 复制发知乎
                      </>
                    )}
                  </button>
                </div>
                <p className="text-[13px] font-medium leading-[1.6] text-white">
                  “{collision.insight_quote}”
                </p>
              </div>

              {/* 三方视角深度对撞卡片 */}
              <div className="space-y-2.5">
                <div className="rounded-[18px] bg-blue-50/70 border border-blue-100 p-3.5 space-y-1">
                  <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#0066FF]">
                    <Scale className="w-3.5 h-3.5" />
                    视角 1 · 主流共识怎么看
                  </div>
                  <p className="text-[12px] leading-[1.68] text-slate-700">
                    {collision.mainstream_view}
                  </p>
                </div>

                <div className="rounded-[18px] bg-amber-50/80 border border-amber-200/70 p-3.5 space-y-1">
                  <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-amber-700">
                    <Flame className="w-3.5 h-3.5" />
                    视角 2 · 知乎亲历者反共识与避坑真话
                  </div>
                  <p className="text-[12px] leading-[1.68] text-slate-800">
                    {collision.contrarian_view}
                  </p>
                </div>

                <div className="rounded-[18px] bg-emerald-50/70 border border-emerald-200/70 p-3.5 space-y-1">
                  <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-emerald-700">
                    <Globe className="w-3.5 h-3.5" />
                    视角 3 · 国际一手对照与信息差
                  </div>
                  <p className="text-[12px] leading-[1.68] text-slate-700">
                    {collision.global_gap_view}
                  </p>
                </div>
              </div>

              {/* 今日 5 分钟可验证微行动 */}
              <button
                type="button"
                onClick={() => void onToggleAction(collision.id, !collision.action_done)}
                className={`w-full text-left rounded-[20px] p-3.5 flex items-start gap-3 tactile-press ${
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
                  <div className="text-[10.5px] font-medium opacity-70">
                    今日 5 分钟可验证微行动
                  </div>
                  <div
                    className={`text-[12.5px] font-semibold leading-[1.5] ${
                      collision.action_done ? "line-through" : ""
                    }`}
                  >
                    {collision.action_item}
                  </div>
                </div>
              </button>

              {/* 核验信源（含真实知乎问题与国际一手链接） */}
              {collision.sources && collision.sources.length > 0 && (
                <div className="space-y-2 pt-1 border-t border-slate-200/70">
                  <div className="text-[11px] font-semibold text-slate-500">
                    本次对撞核验信源（{collision.sources.length} 条真实链接）
                  </div>
                  <div className="space-y-1.5">
                    {collision.sources.map((src, idx) => (
                      <a
                        key={src.url + idx}
                        href={src.url}
                        target="_blank"
                        rel="noreferrer"
                        className="flex items-center justify-between gap-2 rounded-[14px] bg-slate-50 hover:bg-slate-100 border border-slate-200/70 px-3 py-2 transition"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span
                              className={`px-1.5 py-0.5 rounded text-[9px] font-semibold shrink-0 ${
                                src.source_kind === "zhihu" || src.badge.includes("知乎")
                                  ? "bg-blue-50 text-[#0066FF] border border-blue-100"
                                  : src.region === "global"
                                  ? "bg-indigo-50 text-indigo-600"
                                  : "bg-emerald-50 text-emerald-700"
                              }`}
                            >
                              {src.badge}
                            </span>
                            <span className="text-[11.5px] font-medium text-[#0F172A] truncate">
                              {src.title}
                            </span>
                          </div>
                        </div>
                        <ExternalLink className="w-3 h-3 text-slate-400 shrink-0" />
                      </a>
                    ))}
                  </div>
                </div>
              )}

              {/* 追问 AI 参谋 */}
              <button
                type="button"
                onClick={() => {
                  const p = `围绕刚才的认知对撞「${collision.topic}」，帮我进一步拆解反共识论据并给我可执行判断清单`;
                  onClose();
                  onAskAiFollowup(p);
                }}
                className="w-full py-2.5 rounded-full bg-blue-50 hover:bg-blue-100/80 text-[#0066FF] text-[12px] font-semibold inline-flex items-center justify-center gap-1.5 tactile-press"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>让知界 AI 参谋继续深挖该议题</span>
              </button>
            </div>
          )}
        </Drawer.Content>
      </Drawer.Portal>
    </Drawer.Root>
  );
}
