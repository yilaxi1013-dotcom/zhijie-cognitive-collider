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
import { NumberTicker, SpotlightCard } from "./MotionPrimitives";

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

  const [fanExpanded, setFanExpanded] = useState(false);

  return (
    <div className="space-y-5">
      {/* 1. 旗舰 3D 可展开扇形哑光金属黑卡（灵感：参考图 4 银灰→曜黑 3D 扇形卡组，点击/悬停平滑展开！） */}
      <section className="relative pt-2 pb-1">
        <div
          onMouseEnter={() => setFanExpanded(true)}
          onMouseLeave={() => setFanExpanded(false)}
          onClick={() => setFanExpanded((v) => !v)}
          className="relative h-[232px] w-full flex items-center justify-center cursor-pointer"
        >
          {/* 后排卡 2：拉丝钛银灰卡 */}
          <motion.div
            animate={{
              rotate: fanExpanded ? 18 : 13,
              x: fanExpanded ? 42 : 28,
              y: fanExpanded ? -28 : -16,
              scale: fanExpanded ? 1.02 : 1,
            }}
            transition={{ type: "spring", stiffness: 320, damping: 24 }}
            className="absolute w-[240px] h-[146px] rounded-[24px] bg-gradient-to-br from-[#64646E] via-[#45454E] to-[#27272E] border border-white/20 shadow-[0_18px_36px_-14px_rgba(0,0,0,0.42),inset_0_1px_0_rgba(255,255,255,0.28)] px-4 py-3 flex flex-col justify-between text-white/80 pointer-events-none select-none"
          >
            <div className="flex items-center justify-between text-[9.5px] font-mono tracking-[0.14em]">
              <span>NOISE FILTERED</span>
              <span className="text-[#34D399]">● LIVE</span>
            </div>
            <div className="text-right font-mono text-[16px] font-semibold text-white">
              -{stats.total_noise_filtered}
            </div>
          </motion.div>

          {/* 后排卡 1：深石墨金属卡 */}
          <motion.div
            animate={{
              rotate: fanExpanded ? -14 : -9,
              x: fanExpanded ? -34 : -20,
              y: fanExpanded ? -18 : -8,
              scale: fanExpanded ? 1.02 : 1,
            }}
            transition={{ type: "spring", stiffness: 320, damping: 24 }}
            className="absolute w-[248px] h-[150px] rounded-[24px] bg-gradient-to-br from-[#343640] via-[#22242C] to-[#14161C] border border-white/15 shadow-[0_20px_40px_-14px_rgba(0,0,0,0.5),inset_0_1px_0_rgba(255,255,255,0.18)] px-4 py-3 flex flex-col justify-between text-white/80 pointer-events-none select-none"
          >
            <div className="flex items-center justify-between text-[9.5px] font-mono tracking-[0.14em] text-white/60">
              <span>ZHIJIE S3</span>
              <span>{stats.collisions_count} CARDS</span>
            </div>
            <div className="font-mono text-[11px] text-white/60">
              已省盲搜 {stats.total_minutes_saved} 分钟
            </div>
          </motion.div>

          {/* 前排纯黑光学高定主卡（3D 随动聚光 + 金属扫光） */}
          <SpotlightCard
            spotlightColor="rgba(96, 165, 250, 0.24)"
            className="relative z-10 w-[298px] h-[180px] rounded-[28px] obsidian-glass p-5 flex flex-col justify-between text-white obsidian-sheen"
          >
            <div className="relative z-10 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <ZhiJieMark className="w-6 h-6 shrink-0" inverted />
                <div className="min-w-0">
                  <div className="font-mono text-[9px] tracking-[0.18em] text-white/45 uppercase">
                    ZHIJIE PASS · 轻点展开
                  </div>
                  <div className="text-[12.5px] font-medium text-white truncate">
                    {nickname} · {profession || "知识探索者"}
                  </div>
                </div>
              </div>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white/10 border border-white/[0.12] font-mono text-[9.5px] text-white/85 shrink-0">
                <span className="w-1.5 h-1.5 rounded-full bg-[#60A5FA]" />
                CLOUD
              </span>
            </div>

            <div className="relative z-10 flex items-end justify-between gap-2">
              <div>
                <div className="text-[10px] text-white/45">防信息茧房指数</div>
                <div className="flex items-baseline gap-1">
                  <NumberTicker
                    value={purityScore}
                    className="font-mono text-[36px] font-semibold leading-none tracking-[-0.03em] text-white"
                  />
                  <span className="font-mono text-[12px] text-white/45 font-medium">/ 100</span>
                </div>
              </div>
              <div className="text-right space-y-0.5">
                <div className="font-mono text-[10px] text-white/80">
                  对撞 {stats.collisions_count} · 打卡 {stats.actions_completed}
                </div>
                <div className="font-mono text-[9.5px] text-white/45 truncate max-w-[140px]">
                  {aiConfig.effective_provider || aiConfig.model_name}
                </div>
              </div>
            </div>

            <div className="relative z-10 flex items-center justify-between pt-2 border-t border-white/10 text-[10px] text-white/50">
              <span className="truncate">知界 · 知乎黑客松 S3</span>
              <a
                href="/api/export"
                onClick={(e) => e.stopPropagation()}
                className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-white text-[#0E1016] font-semibold text-[10px] whitespace-nowrap tactile-press"
              >
                <Download className="w-2.5 h-2.5" /> 导出
              </a>
            </div>
          </SpotlightCard>
        </div>
      </section>

      {/* 2. 我的洞察卡包 */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between px-0.5">
          <h2 className="text-[15px] font-semibold text-white">对撞卡包</h2>
          <span className="font-mono text-[11px] text-white/45">{collisions.length} 张</span>
        </div>

        {collisions.length === 0 ? (
          <div className="crystal-card rounded-ios-lg p-4 text-center space-y-1">
            <div className="text-[12.5px] font-medium text-white">暂无对撞卡</div>
            <p className="text-[11px] text-white/45">回到首页点击任意热榜的「对撞」即可生成。</p>
          </div>
        ) : (
          <div className="crystal-card rounded-ios-lg px-4 py-1.5 divide-y divide-white/[0.06]">
            {collisions.slice(0, 6).map((c) => (
              <div key={c.id} className="py-3 flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => onSelectCollision(c)}
                  className="text-left min-w-0 flex-1 space-y-0.5"
                >
                  <div className="text-[12.5px] font-medium text-white line-clamp-1">
                    {c.topic}
                  </div>
                  <div className="text-[10.5px] text-white/50 line-clamp-1">
                    <span className="text-[#93C5FD]">{c.blindspot_tag}</span> · {c.consensus_pct}/{c.contrarian_pct}
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => void handleCopyShare(c)}
                  className="px-2.5 py-1.5 rounded-full bg-white/10 hover:bg-white/20 border border-white/[0.12] text-white text-[10px] font-medium inline-flex items-center gap-1 shrink-0 tactile-press"
                >
                  {copiedId === c.id ? (
                    <>
                      <Check className="w-3 h-3 text-[#34D399]" /> 已复制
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
          <h2 className="text-[14px] font-semibold text-white">知乎接口与云端模型</h2>
          <button
            type="button"
            onClick={onOpenAiSettings}
            className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#3B82F6]/20 hover:bg-[#3B82F6]/30 border border-[#60A5FA]/35 text-[10.5px] font-medium text-[#93C5FD] tactile-press"
          >
            <Cpu className="w-3 h-3" />
            <span>切换模型</span>
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div className="rounded-ios-md bg-white/[0.05] border border-white/[0.07] p-3 space-y-0.5">
            <div className="text-[10px] text-white/45">当前云端引擎</div>
            <div className="font-mono text-[11px] font-medium text-[#93C5FD] truncate">
              {aiConfig.effective_provider || aiConfig.model_name}
            </div>
          </div>
          <div className="rounded-ios-md bg-white/[0.05] border border-white/[0.07] p-3 space-y-0.5">
            <div className="text-[10px] text-white/45">知乎连接</div>
            <div className="font-mono text-[11px] font-medium text-[#6EE7B7] truncate">
              {zhihuConfig.mode === "zhihu_cli" ? "官方开放平台" : "实时公开流"}
            </div>
          </div>
        </div>

        {zhihuConfig.quotas && zhihuConfig.quotas.length > 0 && (
          <div className="rounded-ios-md bg-white/[0.04] border border-white/[0.08] p-3 space-y-2">
            <div className="flex items-center justify-between gap-2 text-[10.5px]">
              <span className="font-medium text-white">知乎官方实时配额</span>
              <span className="font-mono text-[9.5px] text-[#34D399]">● 已连通</span>
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {zhihuConfig.quotas
                .filter((q) =>
                  ["zhihu_search", "global_search", "zhida_openai", "question_discovery"].includes(q.api_id)
                )
                .map((q) => (
                  <div
                    key={q.api_id}
                    className="rounded-ios-sm bg-white/[0.05] border border-white/[0.07] px-2.5 py-1.5 flex items-center justify-between gap-1.5"
                  >
                    <span className="text-[10px] text-white/55 truncate">{q.api_name}</span>
                    <span className="font-mono text-[10.5px] font-semibold text-white shrink-0">
                      {q.remaining}/{q.total}
                    </span>
                  </div>
                ))}
            </div>
            <a
              href="https://www.zhihu.com/hackathon/register?activity_code=zhihu_hackathon_2026_p3"
              target="_blank"
              rel="noreferrer"
              className="flex items-center justify-between gap-1.5 pt-1 text-[10px] font-medium text-[#93C5FD]/85 hover:text-white"
            >
              <span>完成实名与参赛组队解锁 5,000 次/天额度</span>
              <ExternalLink className="w-3 h-3 shrink-0" />
            </a>
          </div>
        )}

        <div className="pt-2 border-t border-white/[0.08] space-y-2">
          <div className="flex items-center justify-between text-[11px]">
            <span className="text-white/60 inline-flex items-center gap-1">
              <KeyRound className="w-3 h-3 text-[#60A5FA]" />
              Access Secret
            </span>
            {zhihuConfig.has_token && (
              <span className="font-mono text-[10px] text-white/45">
                {zhihuConfig.masked_token}
              </span>
            )}
          </div>
          <input
            value={zhBaseInput}
            onChange={(e) => setZhBaseInput(e.target.value)}
            placeholder="https://developer.zhihu.com"
            className="w-full rounded-full bg-white/[0.06] border border-white/10 px-3.5 py-1.5 font-mono text-[11px] text-white placeholder:text-white/35 focus:outline-none"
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
              className="flex-1 min-w-0 rounded-full bg-white/[0.06] border border-white/10 px-3.5 py-1.5 font-mono text-[11px] text-white placeholder:text-white/35 focus:outline-none"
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
          <div className="text-[12.5px] font-semibold text-white">每日定时推送通道</div>
          <span className="font-mono text-[10px] text-[#6EE7B7] font-medium">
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
                  ? "bg-white text-[#090B12] font-semibold"
                  : "bg-white/[0.07] text-white/65 hover:text-white"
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
          className="w-full rounded-full bg-white/[0.06] border border-white/10 px-3.5 py-1.5 font-mono text-[11px] text-white placeholder:text-white/35 focus:outline-none"
        />
        <div className="flex gap-2">
          <button
            type="button"
            disabled={savingWh}
            onClick={() => void handleSaveWebhook(false)}
            className="flex-1 py-2 rounded-full bg-white/10 hover:bg-white/15 border border-white/10 text-[11.5px] font-medium text-white tactile-press"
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
            <h2 className="text-[14px] font-semibold text-white">AI 推理记录</h2>
            <span className="font-mono text-[10.5px] text-white/45">
              {(stats.total_tokens_used / 1000).toFixed(1)}k tok
            </span>
          </div>
          <div className="crystal-card rounded-ios-lg px-4 py-1.5 divide-y divide-white/[0.06]">
            {tokenLogs.slice(0, 5).map((l) => (
              <div key={l.id} className="py-2.5 flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-[11.5px] font-medium text-white/90 truncate">{l.note}</div>
                  <div className="font-mono text-[9.5px] text-white/45">
                    {l.provider} · 滤噪 {l.noise_filtered}
                  </div>
                </div>
                <span className="font-mono text-[10px] text-[#93C5FD] shrink-0">
                  {l.input_tokens + l.output_tokens}
                </span>
              </div>
            ))}
          </div>
        </section>
      )}

      <footer className="pt-1 pb-2 flex flex-col items-center gap-2 text-[10.5px] text-white/40">
        <div className="flex items-center gap-3">
          <a
            href="https://hackathon-s3.event.zhihu.com/"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 text-[#93C5FD] hover:text-white"
          >
            知乎黑客松 S3 <ExternalLink className="w-2.5 h-2.5" />
          </a>
          <span>·</span>
          <a href="/privacy" className="hover:text-white">隐私</a>
          <span>·</span>
          <a href="/terms" className="hover:text-white">协议</a>
        </div>
        {!confirmReset ? (
          <button
            type="button"
            onClick={() => setConfirmReset(true)}
            className="inline-flex items-center gap-1 text-[10px] text-white/40 hover:text-[#FB7185]"
          >
            <Trash2 className="w-2.5 h-2.5" /> 清除本地数据
          </button>
        ) : (
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={resetting}
              onClick={() => void handleResetAccount()}
              className="px-3 py-1 rounded-full bg-[#F43F5E] text-white text-[10.5px] font-medium"
            >
              {resetting ? "清除中..." : "确认清除"}
            </button>
            <button
              type="button"
              onClick={() => setConfirmReset(false)}
              className="px-2.5 py-1 rounded-full bg-white/10 text-white/75 text-[10.5px]"
            >
              取消
            </button>
          </div>
        )}
      </footer>
    </div>
  );
}
