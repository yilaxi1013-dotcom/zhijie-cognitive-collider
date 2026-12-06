"use client";

import React, { useState } from "react";
import { motion } from "framer-motion";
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
      {/* 1. 极简黑白 3D 扇形哑光黑卡叠卡（对标参考图右上高定黑卡！） */}
      <section className="relative pt-2 pb-1">
        <div className="relative h-[222px] w-full flex items-center justify-center">
          {/* 后排卡 2：浅银灰哑光卡 */}
          <div className="absolute w-[238px] h-[142px] rounded-ios-lg bg-gradient-to-br from-[#52525B] via-[#3F3F46] to-[#27272A] border border-white/15 rotate-[13deg] translate-x-7 -translate-y-4 shadow-[0_18px_36px_-14px_rgba(0,0,0,0.38)] px-4 py-3 flex flex-col justify-between text-white/75 pointer-events-none select-none">
            <div className="flex items-center justify-between text-[9.5px] font-mono tracking-[0.14em]">
              <span>FILTERED</span>
              <span>LIVE</span>
            </div>
            <div className="text-right font-mono text-[15px] font-semibold text-white">
              -{stats.total_noise_filtered}
            </div>
          </div>

          {/* 后排卡 1：深碳灰哑光卡 */}
          <div className="absolute w-[246px] h-[148px] rounded-ios-lg bg-gradient-to-br from-[#2E2E34] via-[#222227] to-[#18181B] border border-white/15 -rotate-[9deg] -translate-x-5 -translate-y-2 shadow-[0_18px_38px_-14px_rgba(0,0,0,0.45)] px-4 py-3 flex flex-col justify-between text-white/80 pointer-events-none select-none">
            <div className="flex items-center justify-between text-[9.5px] font-mono tracking-[0.14em] text-white/60">
              <span>ZHIJIE S3</span>
              <span>{stats.collisions_count} CARDS</span>
            </div>
            <div className="font-mono text-[11px] text-white/55">
              已省盲搜 {stats.total_minutes_saved} 分钟
            </div>
          </div>

          {/* 前排纯黑高定主卡（苹果式微浮触感 + 金属扫光） */}
          <motion.div
            whileHover={{ y: -4, scale: 1.015 }}
            whileTap={{ scale: 0.985 }}
            transition={{ type: "spring", stiffness: 380, damping: 28 }}
            className="relative z-10 w-[294px] h-[176px] rounded-ios-xl bg-gradient-to-br from-[#222226] via-[#141416] to-[#0A0A0C] border border-white/15 shadow-[0_28px_56px_-18px_rgba(0,0,0,0.6)] p-5 flex flex-col justify-between text-white overflow-hidden obsidian-sheen"
          >
            <div className="relative flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <ZhiJieMark className="w-6 h-6 shrink-0" inverted />
                <div className="min-w-0">
                  <div className="font-mono text-[9px] tracking-[0.18em] text-white/45 uppercase">
                    ZHIJIE PASS
                  </div>
                  <div className="text-[12.5px] font-medium text-white truncate">
                    {nickname} · {profession || "知识探索者"}
                  </div>
                </div>
              </div>
              <span className="px-2 py-0.5 rounded-full bg-white/10 font-mono text-[9.5px] text-white/80 shrink-0">
                FREE
              </span>
            </div>

            <div className="relative flex items-end justify-between gap-2">
              <div>
                <div className="text-[10px] text-white/45">防信息茧房指数</div>
                <div className="flex items-baseline gap-1">
                  <span className="font-mono text-[34px] font-semibold leading-none tracking-[-0.03em] text-white">
                    {purityScore}
                  </span>
                  <span className="font-mono text-[12px] text-white/45 font-medium">/ 100</span>
                </div>
              </div>
              <div className="text-right space-y-0.5">
                <div className="font-mono text-[10px] text-white/75">
                  对撞 {stats.collisions_count} · 打卡 {stats.actions_completed}
                </div>
                <div className="font-mono text-[9.5px] text-white/40 truncate max-w-[140px]">
                  {aiConfig.effective_provider || aiConfig.model_name}
                </div>
              </div>
            </div>

            <div className="relative flex items-center justify-between pt-2 border-t border-white/10 text-[10px] text-white/50">
              <span className="truncate">知界 · 知乎黑客松 S3</span>
              <a
                href="/api/export"
                className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-white text-[#141416] font-semibold text-[10px] whitespace-nowrap tactile-press"
              >
                <Download className="w-2.5 h-2.5" /> 导出
              </a>
            </div>
          </motion.div>
        </div>
      </section>

      {/* 2. 我的洞察卡包 */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between px-0.5">
          <h2 className="text-[15px] font-semibold text-[#141416]">对撞卡包</h2>
          <span className="font-mono text-[11px] text-zinc-400">{collisions.length} 张</span>
        </div>

        {collisions.length === 0 ? (
          <div className="crystal-card rounded-ios-lg p-4 text-center space-y-1">
            <div className="text-[12.5px] font-medium text-[#141416]">暂无对撞卡</div>
            <p className="text-[11px] text-zinc-400">回到首页点击任意热榜的「对撞」即可生成。</p>
          </div>
        ) : (
          <div className="crystal-card rounded-ios-lg px-4 py-1.5 divide-y divide-black/[0.05]">
            {collisions.slice(0, 6).map((c) => (
              <div key={c.id} className="py-3 flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => onSelectCollision(c)}
                  className="text-left min-w-0 flex-1 space-y-0.5"
                >
                  <div className="text-[12.5px] font-medium text-[#141416] line-clamp-1">
                    {c.topic}
                  </div>
                  <div className="text-[10.5px] text-zinc-400 line-clamp-1">
                    {c.blindspot_tag} · {c.consensus_pct}/{c.contrarian_pct}
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => void handleCopyShare(c)}
                  className="px-2.5 py-1.5 rounded-full bg-[#141416] text-white text-[10px] font-medium inline-flex items-center gap-1 shrink-0 tactile-press"
                >
                  {copiedId === c.id ? (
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
            ))}
          </div>
        )}
      </section>

      {/* 3. 知乎开放能力 & 大模型引擎 */}
      <section className="crystal-card rounded-ios-lg p-4 space-y-3.5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-[14px] font-semibold text-[#141416]">知乎接口与模型</h2>
          <button
            type="button"
            onClick={onOpenAiSettings}
            className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#F4F4F5] hover:bg-zinc-200 text-[10.5px] font-medium text-[#141416] tactile-press"
          >
            <Cpu className="w-3 h-3" />
            <span>切换模型</span>
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div className="rounded-ios-md bg-[#F6F6F7] p-3 space-y-0.5">
            <div className="text-[10px] text-zinc-400">当前引擎</div>
            <div className="font-mono text-[11px] font-medium text-[#141416] truncate">
              {aiConfig.effective_provider || aiConfig.model_name}
            </div>
          </div>
          <div className="rounded-ios-md bg-[#F6F6F7] p-3 space-y-0.5">
            <div className="text-[10px] text-zinc-400">知乎连接</div>
            <div className="font-mono text-[11px] font-medium text-[#141416] truncate">
              {zhihuConfig.mode === "zhihu_cli" ? "官方开放平台" : "实时公开流"}
            </div>
          </div>
        </div>

        {zhihuConfig.quotas && zhihuConfig.quotas.length > 0 && (
          <div className="rounded-ios-md bg-[#F6F6F7] p-3 space-y-2">
            <div className="flex items-center justify-between gap-2 text-[10.5px]">
              <span className="font-medium text-[#141416]">知乎官方实时配额</span>
              <span className="font-mono text-[9.5px] text-zinc-500">已连通</span>
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {zhihuConfig.quotas
                .filter((q) =>
                  ["zhihu_search", "global_search", "zhida_openai", "question_discovery"].includes(q.api_id)
                )
                .map((q) => (
                  <div
                    key={q.api_id}
                    className="rounded-ios-sm bg-white border border-black/[0.05] px-2.5 py-1.5 flex items-center justify-between gap-1.5"
                  >
                    <span className="text-[10px] text-zinc-500 truncate">{q.api_name}</span>
                    <span className="font-mono text-[10.5px] font-semibold text-[#141416] shrink-0">
                      {q.remaining}/{q.total}
                    </span>
                  </div>
                ))}
            </div>
            <a
              href="https://www.zhihu.com/hackathon/register?activity_code=zhihu_hackathon_2026_p3"
              target="_blank"
              rel="noreferrer"
              className="flex items-center justify-between gap-1.5 pt-1 text-[10px] font-medium text-zinc-600 hover:text-[#141416]"
            >
              <span>完成实名与参赛组队解锁 5,000 次/天额度</span>
              <ExternalLink className="w-3 h-3 shrink-0" />
            </a>
          </div>
        )}

        <div className="pt-2 border-t border-black/[0.05] space-y-2">
          <div className="flex items-center justify-between text-[11px]">
            <span className="text-zinc-500 inline-flex items-center gap-1">
              <KeyRound className="w-3 h-3 text-[#141416]" />
              Access Secret
            </span>
            {zhihuConfig.has_token && (
              <span className="font-mono text-[10px] text-zinc-400">
                {zhihuConfig.masked_token}
              </span>
            )}
          </div>
          <input
            value={zhBaseInput}
            onChange={(e) => setZhBaseInput(e.target.value)}
            placeholder="https://developer.zhihu.com"
            className="w-full rounded-full bg-[#F4F4F5] px-3.5 py-1.5 font-mono text-[11px] text-[#141416] placeholder:text-zinc-400 focus:outline-none"
          />
          <div className="flex gap-1.5">
            <input
              type="password"
              value={zhTokenInput}
              onChange={(e) => setZhTokenInput(e.target.value)}
              placeholder={
                zhihuConfig.has_token
                  ? "已挂载 hackathon-s3（留空不变）"
                  : "输入 Access Secret"
              }
              className="flex-1 min-w-0 rounded-full bg-[#F4F4F5] px-3.5 py-1.5 font-mono text-[11px] text-[#141416] placeholder:text-zinc-400 focus:outline-none"
            />
            <button
              type="button"
              disabled={savingZhihu}
              onClick={() => void handleSaveZhihu()}
              className="px-3.5 py-1.5 rounded-full apple-white-cta text-[11px] font-medium shrink-0 tactile-press disabled:opacity-50"
            >
              {savingZhihu ? "校验中..." : "保存实测"}
            </button>
          </div>
        </div>
      </section>

      {/* 4. 免费多端每日洞察推送（飞书 / 企微 / 钉钉） */}
      <section className="crystal-card rounded-ios-lg p-4 space-y-3">
        <div className="flex items-center justify-between">
          <div className="text-[12.5px] font-semibold text-[#141416]">每日定时推送通道</div>
          <span className="font-mono text-[10px] text-zinc-500 font-medium">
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
                  ? "bg-[#141416] text-white"
                  : "bg-[#F4F4F5] text-zinc-600"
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
          className="w-full rounded-full bg-[#F4F4F5] px-3.5 py-1.5 font-mono text-[11px] text-[#141416] placeholder:text-zinc-400 focus:outline-none"
        />
        <div className="flex gap-2">
          <button
            type="button"
            disabled={savingWh}
            onClick={() => void handleSaveWebhook(false)}
            className="flex-1 py-2 rounded-full bg-[#F4F4F5] text-[11.5px] font-medium text-[#141416] tactile-press"
          >
            保存配置
          </button>
          <button
            type="button"
            disabled={savingWh || !whUrl.trim()}
            onClick={() => void handleSaveWebhook(true)}
            className="flex-1 py-2 rounded-full apple-white-cta text-[11.5px] font-medium inline-flex items-center justify-center gap-1 tactile-press disabled:opacity-45"
          >
            <Send className="w-3 h-3" /> 实测推送
          </button>
        </div>
      </section>

      {/* 5. 透明 AI 推理记录 */}
      {tokenLogs.length > 0 && (
        <section className="space-y-2.5">
          <div className="flex items-center justify-between px-0.5">
            <h2 className="text-[14px] font-semibold text-[#141416]">AI 推理记录</h2>
            <span className="font-mono text-[10.5px] text-zinc-400">
              {(stats.total_tokens_used / 1000).toFixed(1)}k tok
            </span>
          </div>
          <div className="crystal-card rounded-ios-lg px-4 py-1.5 divide-y divide-black/[0.05]">
            {tokenLogs.slice(0, 5).map((l) => (
              <div key={l.id} className="py-2.5 flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-[11.5px] font-medium text-[#141416] truncate">{l.note}</div>
                  <div className="font-mono text-[9.5px] text-zinc-400">
                    {l.provider} · 滤噪 {l.noise_filtered}
                  </div>
                </div>
                <span className="font-mono text-[10px] text-zinc-400 shrink-0">
                  {l.input_tokens + l.output_tokens}
                </span>
              </div>
            ))}
          </div>
        </section>
      )}

      <footer className="pt-1 pb-2 flex flex-col items-center gap-2 text-[10.5px] text-zinc-400">
        <div className="flex items-center gap-3">
          <a
            href="https://hackathon-s3.event.zhihu.com/"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 text-[#141416] hover:underline"
          >
            知乎黑客松 S3 <ExternalLink className="w-2.5 h-2.5" />
          </a>
          <span>·</span>
          <a href="/privacy" className="hover:text-[#141416]">隐私</a>
          <span>·</span>
          <a href="/terms" className="hover:text-[#141416]">协议</a>
        </div>
        {!confirmReset ? (
          <button
            type="button"
            onClick={() => setConfirmReset(true)}
            className="inline-flex items-center gap-1 text-[10px] text-zinc-400 hover:text-[#141416]"
          >
            <Trash2 className="w-2.5 h-2.5" /> 清除本地数据
          </button>
        ) : (
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={resetting}
              onClick={() => void handleResetAccount()}
              className="px-3 py-1 rounded-full bg-[#141416] text-white text-[10.5px] font-medium"
            >
              {resetting ? "清除中..." : "确认清除"}
            </button>
            <button
              type="button"
              onClick={() => setConfirmReset(false)}
              className="px-2.5 py-1 rounded-full bg-zinc-200 text-zinc-600 text-[10.5px]"
            >
              取消
            </button>
          </div>
        )}
      </footer>
    </div>
  );
}
