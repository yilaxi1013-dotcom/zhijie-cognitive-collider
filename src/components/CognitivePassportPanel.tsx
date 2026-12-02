"use client";

import React, { useState } from "react";
import {
  Check,
  Copy,
  Cpu,
  Download,
  ExternalLink,
  KeyRound,
  Send,
  ShieldCheck,
  Sparkles,
  Trash2,
  Zap,
} from "lucide-react";
import type {
  AiModelConfig,
  CognitiveCollisionView,
  ZhihuIntegrationConfig,
} from "@/lib/types";
import { ZhiJieMark } from "./ZhiJieMark";

export interface TokenLogView {
  id: string;
  action_type: string;
  provider: string;
  input_tokens: number;
  output_tokens: number;
  noise_filtered: number;
  minutes_saved: number;
  note: string;
  created_at: string;
}

/**
 * 《知界 · 个人认知护照》（100% 保留 V6 3D 扇形黑卡叠卡美学，彻底去除支付墙，专为知乎黑客松 S3 知识洞察与社区共创打造！）
 */
export function CognitivePassportPanel({
  nickname,
  profession,
  aiConfig,
  zhihuConfig,
  collisions,
  tokenLogs,
  stats,
  webhookUrl,
  webhookType,
  pushSchedule,
  onSelectCollision,
  onOpenAiSettings,
  onRefresh,
  onToast,
}: {
  nickname: string;
  profession: string;
  aiConfig: AiModelConfig;
  zhihuConfig: ZhihuIntegrationConfig;
  collisions: CognitiveCollisionView[];
  tokenLogs: TokenLogView[];
  stats: {
    total_minutes_saved: number;
    total_noise_filtered: number;
    total_tokens_used: number;
    collisions_count: number;
    actions_completed: number;
  };
  webhookUrl: string;
  webhookType: string;
  pushSchedule: string;
  onSelectCollision: (c: CognitiveCollisionView) => void;
  onOpenAiSettings: () => void;
  onRefresh: () => Promise<void>;
  onToast: (msg: string) => void;
}) {
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [zhTokenInput, setZhTokenInput] = useState("");
  const [zhBaseInput, setZhBaseInput] = useState(zhihuConfig.api_base || "");
  const [savingZhihu, setSavingZhihu] = useState(false);

  const [whUrl, setWhUrl] = useState(webhookUrl);
  const [whType, setWhType] = useState(webhookType || "feishu");
  const [savingWh, setSavingWh] = useState(false);

  const [confirmReset, setConfirmReset] = useState(false);
  const [resetting, setResetting] = useState(false);

  const purityScore = Math.min(99, 82 + Math.min(17, collisions.length * 3 + Math.floor(stats.total_noise_filtered / 20)));

  const handleCopyShare = async (c: CognitiveCollisionView) => {
    try {
      await navigator.clipboard.writeText(c.zhihu_share_md);
      setCopiedId(c.id);
      onToast("已复制「知乎想法 / 回答体」Markdown！");
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      onToast("复制失败，请使用下方一键导出 .md");
    }
  };

  const handleSaveZhihu = async () => {
    setSavingZhihu(true);
    try {
      const res = await fetch("/api/zhihu/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          zhihu_api_token: zhTokenInput.trim() || undefined,
          zhihu_api_base: zhBaseInput.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        onToast(data.error || "保存知乎配置失败");
        return;
      }
      setZhTokenInput("");
      onToast(data.message || "知乎开放能力配置已更新");
      await onRefresh();
    } finally {
      setSavingZhihu(false);
    }
  };

  const handleSaveWebhook = async (testSend: boolean) => {
    setSavingWh(true);
    try {
      const res = await fetch("/api/settings/webhook", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          webhook_url: whUrl.trim(),
          webhook_type: whType,
          push_schedule: pushSchedule,
          test_send: testSend,
        }),
      });
      const data = await res.json();
      onToast(data.message || data.error || "已更新推送配置");
      await onRefresh();
    } finally {
      setSavingWh(false);
    }
  };

  const handleResetAccount = async () => {
    setResetting(true);
    try {
      const res = await fetch("/api/account", { method: "DELETE" });
      if (res.ok) {
        onToast("已重置本地认知档案");
        window.location.href = "/";
      }
    } finally {
      setResetting(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* 1. 完整保留 V6 3D 扇形黑卡叠卡美学：知界 · 个人认知护照 */}
      <section className="relative pt-2 pb-1">
        <div className="relative h-[222px] w-full flex items-center justify-center">
          {/* 后排卡 2：情绪噪音拦截战绩 */}
          <div className="absolute w-[238px] h-[142px] rounded-[24px] bg-gradient-to-br from-[#2B3140] via-[#1B202B] to-[#11141C] border border-white/15 rotate-[13deg] translate-x-7 -translate-y-4 shadow-[0_20px_38px_-14px_rgba(15,23,42,0.45)] px-4 py-3 flex flex-col justify-between text-white/80 pointer-events-none select-none">
            <div className="flex items-center justify-between text-[9.5px] font-mono tracking-[0.14em]">
              <span>NOISE FILTERED</span>
              <span className="text-emerald-300">LIVE</span>
            </div>
            <div className="text-right font-mono text-[15px] font-semibold text-white">
              -{stats.total_noise_filtered} 噪
            </div>
          </div>

          {/* 后排卡 1：击穿盲区卡数 */}
          <div className="absolute w-[246px] h-[148px] rounded-[24px] bg-gradient-to-br from-[#0F244A] via-[#121D35] to-[#0D1322] border border-blue-300/20 -rotate-[9deg] -translate-x-5 -translate-y-2 shadow-[0_20px_40px_-14px_rgba(0,102,255,0.35)] px-4 py-3 flex flex-col justify-between text-white/85 pointer-events-none select-none">
            <div className="flex items-center justify-between text-[9.5px] font-mono tracking-[0.14em] text-sky-300">
              <span>ZHIHU S3 · INSIGHT</span>
              <span>⚡ {stats.collisions_count}</span>
            </div>
            <div className="font-mono text-[11px] text-white/60">
              已省盲搜 {stats.total_minutes_saved} 分钟
            </div>
          </div>

          {/* 前排曜黑主卡：知界认知护照 */}
          <div className="relative z-10 w-[294px] h-[176px] rounded-[26px] bg-gradient-to-br from-[#1B1F2A] via-[#11141B] to-[#080A0F] border border-white/15 shadow-[0_26px_54px_-16px_rgba(15,23,42,0.58)] p-5 flex flex-col justify-between text-white overflow-hidden">
            <div className="pointer-events-none absolute -right-10 -top-10 w-36 h-36 rounded-full bg-[#0066FF]/20 blur-2xl" />
            <div className="relative flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <ZhiJieMark className="w-6 h-6 shrink-0" inverted />
                <div className="min-w-0">
                  <div className="font-mono text-[9px] tracking-[0.18em] text-sky-300/90 uppercase">
                    ZHIJIE COGNITIVE PASS
                  </div>
                  <div className="text-[12px] font-semibold text-white truncate">
                    {nickname} · {profession || "知识探索者"}
                  </div>
                </div>
              </div>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white/10 border border-white/15 font-mono text-[9.5px] text-emerald-300 shrink-0">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                开源免费
              </span>
            </div>

            <div className="relative flex items-end justify-between gap-2">
              <div>
                <div className="text-[10px] text-white/55">当前认知信噪指数</div>
                <div className="flex items-baseline gap-1">
                  <span className="font-mono text-[34px] font-semibold leading-none tracking-[-0.03em] text-white">
                    {purityScore}
                  </span>
                  <span className="font-mono text-[12px] text-sky-300 font-medium">/ 100</span>
                </div>
              </div>
              <div className="text-right space-y-0.5">
                <div className="font-mono text-[10px] text-amber-300">
                  对撞 {stats.collisions_count} 次 · 打卡 {stats.actions_completed}
                </div>
                <div className="font-mono text-[9.5px] text-white/50 truncate max-w-[140px]">
                  {aiConfig.effective_provider || aiConfig.model_name}
                </div>
              </div>
            </div>

            <div className="relative flex items-center justify-between pt-2 border-t border-white/10 text-[10px] text-white/60">
              <span className="truncate">知乎黑客松 S3 · 最佳知识洞察</span>
              <a
                href="/api/export"
                className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-white text-[#0F172A] font-semibold text-[10px] whitespace-nowrap tactile-press"
              >
                <Download className="w-2.5 h-2.5" /> 导出档案
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* 2. 一键分享到知乎社区：已沉淀的认知对撞档案 */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between">
          <h2 className="text-[13.5px] font-semibold text-[#0F172A] inline-flex items-center gap-1.5">
            <Zap className="w-3.5 h-3.5 text-[#0066FF]" />
            我的认知对撞卡包（可发知乎）
          </h2>
          <span className="font-mono text-[10.5px] text-slate-400">{collisions.length} 张</span>
        </div>

        {collisions.length === 0 ? (
          <div className="crystal-card rounded-[22px] p-4 text-center space-y-1.5">
            <div className="text-[12.5px] font-semibold text-[#0F172A]">尚未沉淀对撞卡</div>
            <p className="text-[11px] text-slate-500">
              回到「对撞」页点击任意知乎热榜的「⚡ 对撞」按钮，即可生成可一键发知乎的洞察卡。
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            {collisions.slice(0, 6).map((c) => (
              <div
                key={c.id}
                className="crystal-card rounded-[20px] p-3.5 space-y-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => onSelectCollision(c)}
                    className="text-left min-w-0 flex-1 space-y-1"
                  >
                    <div className="flex items-center gap-1.5">
                      <span className="px-1.5 py-0.5 rounded bg-blue-50 text-[#0066FF] text-[9.5px] font-semibold">
                        {c.blindspot_tag}
                      </span>
                      <span className="font-mono text-[9.5px] text-slate-400">
                        共识 {c.consensus_pct}% / 反共识 {c.contrarian_pct}%
                      </span>
                    </div>
                    <div className="text-[12.5px] font-semibold text-[#0F172A] line-clamp-1">
                      {c.topic}
                    </div>
                    <p className="text-[11px] text-slate-500 line-clamp-1">
                      “{c.insight_quote}”
                    </p>
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleCopyShare(c)}
                    className="px-2.5 py-1.5 rounded-full bg-[#111318] text-white text-[10px] font-semibold inline-flex items-center gap-1 shrink-0 tactile-press"
                  >
                    {copiedId === c.id ? (
                      <>
                        <Check className="w-3 h-3 text-emerald-400" /> 已复制
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3" /> 知乎体
                      </>
                    )}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* 3. 知乎开放能力 (zhihu-cli) & 真大模型引擎中心 */}
      <section className="crystal-card rounded-[24px] p-4 space-y-3.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-[#0066FF]" />
            <h2 className="text-[13px] font-semibold text-[#0F172A]">
              知乎开放能力 & 大模型引擎
            </h2>
          </div>
          <button
            type="button"
            onClick={onOpenAiSettings}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-slate-100 hover:bg-slate-200/80 text-[10.5px] font-semibold text-[#0F172A] tactile-press"
          >
            <Cpu className="w-3 h-3 text-[#0066FF]" />
            <span>切换大模型</span>
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div className="rounded-[16px] bg-slate-50 border border-slate-200/70 p-2.5 space-y-0.5">
            <div className="text-[10px] text-slate-400">当前推理引擎</div>
            <div className="font-mono text-[11px] font-semibold text-[#0F172A] truncate flex items-center gap-1">
              <span
                className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                  aiConfig.is_real_llm ? "bg-emerald-500" : "bg-amber-400"
                }`}
              />
              {aiConfig.effective_provider || aiConfig.model_name}
            </div>
          </div>
          <div className="rounded-[16px] bg-slate-50 border border-slate-200/70 p-2.5 space-y-0.5">
            <div className="text-[10px] text-slate-400">知乎数据源</div>
            <div className="font-mono text-[11px] font-semibold text-[#0066FF] truncate">
              {zhihuConfig.mode === "zhihu_cli"
                ? "官方开放平台直连"
                : zhihuConfig.hot_list_connected
                ? "实时热榜 + 问答直连"
                : "待同步"}
            </div>
          </div>
        </div>

        {/* 知乎开放平台实时配额仪表（0 额度消耗直查 /api/v1/quota） */}
        {zhihuConfig.quotas && zhihuConfig.quotas.length > 0 && (
          <div className="rounded-[18px] bg-blue-50/60 border border-blue-200/70 p-3 space-y-2">
            <div className="flex items-center justify-between gap-2 text-[10.5px]">
              <span className="font-semibold text-[#0052CC] inline-flex items-center gap-1">
                <Sparkles className="w-3 h-3 text-[#0066FF]" />
                知乎开发者平台实时配额
              </span>
              <span className="font-mono text-[9.5px] text-emerald-700 bg-emerald-50 border border-emerald-200/70 px-1.5 py-0.5 rounded-full">
                已连通
              </span>
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {zhihuConfig.quotas
                .filter((q) =>
                  ["zhihu_search", "global_search", "zhida_openai", "hot_list"].includes(q.api_id)
                )
                .map((q) => (
                  <div
                    key={q.api_id}
                    className="rounded-[12px] bg-white/90 border border-blue-100 px-2.5 py-1.5 flex items-center justify-between gap-1.5"
                  >
                    <span className="text-[10px] text-slate-600 truncate">{q.api_name}</span>
                    <span
                      className={`font-mono text-[10.5px] font-semibold shrink-0 ${
                        q.remaining > 0 ? "text-[#0066FF]" : "text-amber-600"
                      }`}
                    >
                      {q.remaining}/{q.total}
                    </span>
                  </div>
                ))}
            </div>
            <a
              href="https://www.zhihu.com/hackathon/register?activity_code=zhihu_hackathon_2026_p3"
              target="_blank"
              rel="noreferrer"
              className="flex items-center justify-between gap-1.5 pt-1 text-[10px] font-semibold text-[#0066FF] hover:underline"
            >
              <span>完成实名 & 报名知乎黑客松 S3 解锁 5,000 次/天额度</span>
              <ExternalLink className="w-3 h-3 shrink-0" />
            </a>
          </div>
        )}

        {/* 可选官方 developer.zhihu.com Token 槽位 */}
        <div className="pt-2 border-t border-slate-900/[0.06] space-y-2">
          <div className="flex items-center justify-between text-[11px]">
            <span className="font-medium text-slate-600 inline-flex items-center gap-1">
              <KeyRound className="w-3 h-3 text-[#0066FF]" />
              知乎开放平台 Access Secret
            </span>
            {zhihuConfig.has_token && (
              <span className="font-mono text-[10px] text-emerald-600">
                已挂载 {zhihuConfig.masked_token}
              </span>
            )}
          </div>
          <input
            value={zhBaseInput}
            onChange={(e) => setZhBaseInput(e.target.value)}
            placeholder="https://developer.zhihu.com（默认知乎官方开放平台）"
            className="w-full rounded-full bg-slate-100/90 border border-slate-200/80 px-3.5 py-1.5 font-mono text-[11px] text-[#0F172A] placeholder:text-slate-400 focus:outline-none"
          />
          <div className="flex gap-1.5">
            <input
              type="password"
              value={zhTokenInput}
              onChange={(e) => setZhTokenInput(e.target.value)}
              placeholder={
                zhihuConfig.has_token
                  ? "已自动挂载 hackathon-s3 密钥（留空保持不变）"
                  : "输入 developer.zhihu.com 申请的 Access Secret"
              }
              className="flex-1 min-w-0 rounded-full bg-slate-100/90 border border-slate-200/80 px-3.5 py-1.5 font-mono text-[11px] text-[#0F172A] placeholder:text-slate-400 focus:outline-none"
            />
            <button
              type="button"
              disabled={savingZhihu}
              onClick={() => void handleSaveZhihu()}
              className="px-3.5 py-1.5 rounded-full apple-white-cta text-[11px] font-semibold shrink-0 tactile-press disabled:opacity-50"
            >
              {savingZhihu ? "校验中..." : "保存实测"}
            </button>
          </div>
        </div>
      </section>

      {/* 4. 免费多端每日洞察推送（飞书 / 企微 / 钉钉） */}
      <section className="crystal-card rounded-[24px] p-4 space-y-3">
        <div className="flex items-center justify-between">
          <div className="text-[12.5px] font-semibold text-[#0F172A]">每日定时推送通道</div>
          <span className="font-mono text-[10px] text-emerald-600 font-medium">
            每日 {pushSchedule} · 全免费开放
          </span>
        </div>
        <div className="grid grid-cols-3 gap-1.5">
          {[
            { id: "feishu", label: "飞书" },
            { id: "wecom", label: "企业微信" },
            { id: "dingtalk", label: "钉钉" },
          ].map((w) => (
            <button
              key={w.id}
              type="button"
              onClick={() => setWhType(w.id)}
              className={`py-1.5 rounded-full text-[11px] font-medium transition ${
                whType === w.id
                  ? "bg-[#111318] text-white"
                  : "bg-slate-100 text-slate-600"
              }`}
            >
              {w.label}
            </button>
          ))}
        </div>
        <input
          value={whUrl}
          onChange={(e) => setWhUrl(e.target.value)}
          placeholder="粘贴机器人 Webhook https://..."
          className="w-full rounded-full bg-slate-100/90 border border-slate-200/80 px-3.5 py-1.5 font-mono text-[11px] text-[#0F172A] placeholder:text-slate-400 focus:outline-none"
        />
        <div className="flex gap-2">
          <button
            type="button"
            disabled={savingWh}
            onClick={() => void handleSaveWebhook(false)}
            className="flex-1 py-2 rounded-full bg-slate-100 text-[11.5px] font-medium text-[#0F172A] tactile-press"
          >
            保存配置
          </button>
          <button
            type="button"
            disabled={savingWh || !whUrl.trim()}
            onClick={() => void handleSaveWebhook(true)}
            className="flex-1 py-2 rounded-full apple-white-cta text-[11.5px] font-semibold inline-flex items-center justify-center gap-1 tactile-press disabled:opacity-45"
          >
            <Send className="w-3 h-3" /> 实测推送
          </button>
        </div>
      </section>

      {/* 5. 透明 AI 推理与降噪记录 */}
      {tokenLogs.length > 0 && (
        <section className="space-y-2">
          <div className="flex items-center justify-between">
            <h2 className="text-[13px] font-semibold text-[#0F172A] inline-flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-amber-500" />
              透明 AI 推理记录
            </h2>
            <span className="font-mono text-[10px] text-slate-400">
              累计 {(stats.total_tokens_used / 1000).toFixed(1)}k tok
            </span>
          </div>
          <div className="crystal-card rounded-[20px] p-3.5 divide-y divide-slate-900/[0.06]">
            {tokenLogs.slice(0, 5).map((l) => (
              <div key={l.id} className="py-2 first:pt-0 last:pb-0 flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-[11.5px] font-medium text-[#0F172A] truncate">{l.note}</div>
                  <div className="font-mono text-[9.5px] text-slate-400">
                    {l.provider} · 滤噪 {l.noise_filtered} 条
                  </div>
                </div>
                <span className="font-mono text-[10px] text-slate-500 shrink-0">
                  {l.input_tokens + l.output_tokens} tok
                </span>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* 底部参赛声明与合规链接 */}
      <footer className="pt-1 pb-2 flex flex-col items-center gap-2 text-[10.5px] text-slate-400">
        <div className="flex items-center gap-3">
          <a
            href="https://hackathon-s3.event.zhihu.com/"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 text-[#0066FF] hover:underline"
          >
            知乎黑客松 S3 · 湾区共创季 <ExternalLink className="w-2.5 h-2.5" />
          </a>
          <span>·</span>
          <a href="/privacy" className="hover:text-[#0F172A]">隐私政策</a>
          <span>·</span>
          <a href="/terms" className="hover:text-[#0F172A]">用户协议</a>
        </div>
        {!confirmReset ? (
          <button
            type="button"
            onClick={() => setConfirmReset(true)}
            className="inline-flex items-center gap-1 text-[10px] text-slate-400 hover:text-rose-500"
          >
            <Trash2 className="w-2.5 h-2.5" /> 重置并清除本地认知数据
          </button>
        ) : (
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={resetting}
              onClick={() => void handleResetAccount()}
              className="px-3 py-1 rounded-full bg-rose-500 text-white text-[10.5px] font-semibold"
            >
              {resetting ? "清除中..." : "确认彻底清除"}
            </button>
            <button
              type="button"
              onClick={() => setConfirmReset(false)}
              className="px-2.5 py-1 rounded-full bg-slate-200 text-slate-600 text-[10.5px]"
            >
              取消
            </button>
          </div>
        )}
      </footer>
    </div>
  );
}
