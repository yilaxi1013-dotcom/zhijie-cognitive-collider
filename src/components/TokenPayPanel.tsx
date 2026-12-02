"use client";

import React, { useState } from "react";
import { Drawer } from "vaul";
import {
  Bell,
  ChevronRight,
  Cpu,
  Download,
  PauseCircle,
  PlayCircle,
  Receipt,
  RefreshCw,
  Send,
  Sparkles,
  X,
  Zap,
} from "lucide-react";
import type { PlanCode, SubscriptionPlanDef } from "@/lib/types";
import { LedEnergyArray } from "./Instruments";

export interface SubscriptionView {
  id: string;
  plan_code: string;
  plan_name: string;
  effective_plan: SubscriptionPlanDef;
  status: string;
  agreement_no: string | null;
  alipay_mode: string;
  amount_fen: number;
  period_days: number;
  token_quota: number;
  token_used: number;
  patrol_count_cycle: number;
  noise_filtered_cycle: number;
  signed_at: string | null;
  next_deduct_at: string | null;
  cancelled_at: string | null;
}

export interface BillingCycleView {
  id: string;
  out_trade_no: string;
  plan_name: string;
  amount_fen: number;
  status: string;
  alipay_trade_no: string | null;
  alipay_mode: string;
  period_label: string;
  paid_at: string | null;
}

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

const CHANNEL_PILLS = [
  { id: "feishu", label: "飞书" },
  { id: "wecom", label: "企微" },
  { id: "dingtalk", label: "钉钉" },
  { id: "custom", label: "自定义" },
];

const TIME_PILLS = ["07:30", "08:00", "12:30", "21:00"];

export function TokenPayPanel({
  subscription,
  plans,
  billingCycles,
  tokenLogs,
  webhookUrl,
  webhookType,
  pushSchedule,
  onOpenAiSettings,
  onRefresh,
  onToast,
}: {
  subscription: SubscriptionView | null;
  plans: SubscriptionPlanDef[];
  billingCycles: BillingCycleView[];
  tokenLogs: TokenLogView[];
  webhookUrl: string;
  webhookType: string;
  pushSchedule: string;
  onOpenAiSettings?: () => void;
  onRefresh: () => Promise<void>;
  onToast: (msg: string) => void;
}) {
  const [selectedPlanCode, setSelectedPlanCode] = useState<PlanCode>("scout_weekly");
  const [checkoutPlan, setCheckoutPlan] = useState<{
    plan: SubscriptionPlanDef;
    mode: string;
    sign_url: string;
    external_agreement_no: string;
    out_trade_no: string;
    amount_yuan: string;
  } | null>(null);
  const [busy, setBusy] = useState(false);

  const [showPushSettings, setShowPushSettings] = useState(false);
  const [whUrl, setWhUrl] = useState(webhookUrl);
  const [whType, setWhType] = useState(webhookType || "feishu");
  const [schedule, setSchedule] = useState(pushSchedule || "08:00");
  const [pushBusy, setPushBusy] = useState(false);
  const [ledgerTab, setLedgerTab] = useState<"tokens" | "bills">("tokens");

  const usedPct = subscription
    ? Math.min(100, Math.round((subscription.token_used / Math.max(1, subscription.token_quota)) * 100))
    : 0;
  const remainingPct = Math.max(0, 100 - usedPct);
  const remainingTokens = Math.max(
    0,
    (subscription?.token_quota ?? 18000) - (subscription?.token_used ?? 0)
  );
  const chosenPlan = plans.find((p) => p.code === selectedPlanCode) ?? plans[1];

  const startSubscribe = async (planCode: PlanCode) => {
    setBusy(true);
    try {
      const res = await fetch("/api/token-pay/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ plan_code: planCode }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        onToast(data.error || "发起签约失败");
        return;
      }
      setCheckoutPlan(data);
    } finally {
      setBusy(false);
    }
  };

  const confirmDemoSign = async () => {
    if (!checkoutPlan) return;
    setBusy(true);
    try {
      const res = await fetch("/api/token-pay/activate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          plan_code: checkoutPlan.plan.code,
          external_agreement_no: checkoutPlan.external_agreement_no,
          out_trade_no: checkoutPlan.out_trade_no,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        onToast(data.error || "签约失败");
        return;
      }
      setCheckoutPlan(null);
      import("canvas-confetti")
        .then((m) =>
          m.default({
            particleCount: 48,
            spread: 58,
            origin: { y: 0.7 },
            colors: ["#0F172A", "#1677FF", "#10B981", "#F59E0B"],
          })
        )
        .catch(() => {});
      onToast(data.message);
      await onRefresh();
    } finally {
      setBusy(false);
    }
  };

  const handleRenewDemo = async () => {
    setBusy(true);
    try {
      const res = await fetch("/api/token-pay/renew", { method: "POST" });
      const data = await res.json();
      onToast(data.message || data.error || "已完成续期");
      if (res.ok) await onRefresh();
    } finally {
      setBusy(false);
    }
  };

  const handleTopupPack = async () => {
    setBusy(true);
    try {
      const res = await fetch("/api/token-pay/topup", { method: "POST" });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        onToast(data.error || "充值失败");
        return;
      }
      if (data.pay_url) {
        window.open(data.pay_url, "_blank", "noopener,noreferrer");
        onToast("已跳转支付宝应急电量加油包收银台");
      } else {
        onToast(data.message || "已充入 +100k Token 电量");
        await onRefresh();
      }
    } finally {
      setBusy(false);
    }
  };

  const handleManage = async (action: "pause" | "resume" | "cancel") => {
    setBusy(true);
    try {
      const res = await fetch("/api/token-pay/manage", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      const data = await res.json();
      onToast(data.message || data.error);
      if (res.ok) await onRefresh();
    } finally {
      setBusy(false);
    }
  };

  const handleSaveWebhook = async (testSend: boolean) => {
    setPushBusy(true);
    try {
      const res = await fetch("/api/settings/webhook", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          webhook_url: whUrl,
          webhook_type: whType,
          push_schedule: schedule,
          test_send: testSend,
        }),
      });
      const data = await res.json();
      onToast(data.message || data.error || "已更新");
      await onRefresh();
    } finally {
      setPushBusy(false);
    }
  };

  const isActivePaid = subscription?.status === "ACTIVE" && subscription.plan_code !== "free";

  return (
    <div className="space-y-5">
      {/* 极简标题 */}
      <div className="flex items-end justify-between pt-0.5">
        <div className="space-y-0.5">
          <div className="text-[11px] font-medium text-[#1677FF]">支付宝 Token Pay</div>
          <h1 className="text-[19.5px] font-semibold leading-tight tracking-[-0.02em] text-[#0F172A]">
            黑豹通行证
          </h1>
        </div>
        <div className="flex items-center gap-1.5">
          <a
            href="/api/export"
            download
            className="w-8 h-8 rounded-full crystal-orb inline-flex items-center justify-center text-slate-600 hover:text-[#0F172A] tactile-press"
            title="一键导出个人档案与账单 (.md)"
            aria-label="导出档案"
          >
            <Download className="w-3.5 h-3.5" />
          </a>
          {onOpenAiSettings && (
            <button
              type="button"
              onClick={onOpenAiSettings}
              className="inline-flex items-center gap-1 px-2.5 h-8 rounded-full crystal-orb text-[11px] font-medium text-slate-700 hover:text-[#0F172A] tactile-press"
            >
              <Cpu className="w-3 h-3 text-[#2563EB]" />
              <span>模型</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setShowPushSettings((v) => !v)}
            className={`inline-flex items-center gap-1 px-2.5 h-8 rounded-full text-[11px] font-medium tactile-press ${
              showPushSettings ? "apple-white-cta" : "crystal-orb text-slate-700 hover:text-[#0F172A]"
            }`}
          >
            <Bell className={`w-3 h-3 ${showPushSettings ? "text-white" : "text-emerald-600"}`} />
            <span>推送</span>
          </button>
        </div>
      </div>

      {/* 1. 原版 V6 3D 扇形堆叠黑曜通行卡布局 100% 保留（在雪瓷亮白底上更像实体钛黑金属黑卡！） */}
      <div className="relative pt-7 pb-1">
        {/* 后层倾斜冷银拉丝卡 1 */}
        <div
          className="pointer-events-none absolute top-0 left-6 right-6 h-[156px] rounded-[24px] border border-slate-300/70 bg-gradient-to-br from-slate-200/90 via-slate-300/75 to-slate-400/60 shadow-sm"
          style={{ transform: "rotate(-4.5deg) translateY(4px)" }}
        />
        {/* 后层倾斜深石墨灰卡 2 */}
        <div
          className="pointer-events-none absolute top-2 left-3 right-3 h-[160px] rounded-[24px] border border-slate-600/40 bg-gradient-to-br from-slate-700/90 via-slate-800/90 to-slate-900/90 shadow-md"
          style={{ transform: "rotate(2.4deg)" }}
        />

        {/* 前景主纯黑曜石金属通行卡 */}
        <div className="relative rounded-[26px] p-5 bg-gradient-to-br from-[#1C202A] via-[#12151C] to-[#0A0C10] border border-white/15 shadow-[0_24px_48px_-14px_rgba(15,23,42,0.45)] space-y-4 overflow-hidden text-white">
          <div className="flex items-center justify-between">
            <span className="font-mono text-[10px] tracking-[0.16em] text-white/55">
              PANTHER PASS · {subscription?.effective_plan.name ?? "体验版"}
            </span>
            <span className="text-[10.5px] font-medium text-emerald-300">
              {subscription?.status === "ACTIVE"
                ? "连续订阅中"
                : subscription?.status === "PAUSED"
                ? "已暂停"
                : "体验模式"}
            </span>
          </div>

          <div className="flex items-baseline justify-between gap-2">
            <div>
              <div className="font-mono text-[28px] font-semibold leading-none tracking-[-0.03em] text-white">
                {remainingTokens.toLocaleString()}
              </div>
              <div className="text-[10.5px] text-white/50 mt-1">
                剩余可用 Token 电量 · {remainingPct}%
              </div>
            </div>
            <div className="w-7 h-7 rounded-full bg-[#1677FF] text-white text-[11px] font-bold flex items-center justify-center shadow-[0_4px_12px_rgba(22,119,255,0.45)]">
              支
            </div>
          </div>

          <LedEnergyArray percent={remainingPct} segments={24} />

          <div className="flex items-center justify-between pt-1 text-[10.5px] text-white/50 font-mono">
            <span>
              {subscription?.agreement_no
                ? `•••• ${subscription.agreement_no.slice(-4)}`
                : "TOKEN PAY READY"}
            </span>
            <span>
              {subscription?.next_deduct_at
                ? `续期 ${new Date(subscription.next_deduct_at).toLocaleDateString("zh-CN").slice(5)}`
                : `雷达 ${subscription?.effective_plan.max_radars ?? 2} · 战役 ${
                    subscription?.effective_plan.max_campaigns ?? 1
                  }`}
            </span>
          </div>
        </div>
      </div>

      {/* 2. 极简方案选择分段胶囊 + 黑曜高定主 CTA */}
      <div className="space-y-3">
        <div className="crystal-track rounded-full p-1 grid grid-cols-2 gap-1">
          {plans
            .filter((p) => p.code !== "free")
            .map((p) => {
              const selected = selectedPlanCode === p.code;
              return (
                <button
                  key={p.code}
                  type="button"
                  onClick={() => setSelectedPlanCode(p.code)}
                  className={`py-2 px-3 rounded-full text-[12px] transition flex items-center justify-center gap-1.5 ${
                    selected
                      ? "crystal-pill-active text-[#0F172A] font-semibold"
                      : "text-slate-500 hover:text-[#0F172A]"
                  }`}
                >
                  <span>{p.name}</span>
                  <span className="font-mono text-[11.5px] opacity-80">{p.price_label}</span>
                </button>
              );
            })}
        </div>

        {chosenPlan && (
          <div className="flex items-center justify-between px-1 text-[11px] text-slate-500">
            <span>
              {chosenPlan.max_radars} 条雷达 · {chosenPlan.max_campaigns} 个战役 ·{" "}
              {(chosenPlan.token_quota / 1000).toFixed(0)}k 电量
            </span>
            <span className="text-emerald-600 font-medium">随时一键解约</span>
          </div>
        )}

        <button
          type="button"
          disabled={busy || (isActivePaid && subscription?.plan_code === selectedPlanCode)}
          onClick={() => void startSubscribe(selectedPlanCode)}
          className="w-full py-3 rounded-full apple-white-cta font-semibold text-[13.5px] tactile-press flex items-center justify-center gap-1 disabled:opacity-45"
        >
          <span>
            {isActivePaid && subscription?.plan_code === selectedPlanCode
              ? "当前方案生效中"
              : `支付宝 Token Pay 签约 · ${chosenPlan?.price_label}/${
                  chosenPlan?.period_days === 7 ? "周" : "月"
                }`}
          </span>
          <ChevronRight className="w-4 h-4" />
        </button>

        {/* 已签约轻量操作胶囊 + 应急电量加油包 */}
        <div className="space-y-2">
          {subscription && subscription.plan_code !== "free" && (
            <div className="flex items-center gap-2">
              {subscription.status === "ACTIVE" && (
                <>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void handleRenewDemo()}
                    className="flex-1 inline-flex items-center justify-center gap-1 py-2 rounded-full crystal-orb text-[11px] font-medium text-[#0F172A] whitespace-nowrap tactile-press"
                  >
                    <RefreshCw className="w-3 h-3 text-[#2563EB] shrink-0" /> 模拟下期续电
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void handleManage("pause")}
                    className="inline-flex items-center gap-1 px-3 py-2 rounded-full crystal-orb text-[11px] text-slate-600 whitespace-nowrap tactile-press"
                  >
                    <PauseCircle className="w-3 h-3 shrink-0" /> 暂停
                  </button>
                </>
              )}
              {subscription.status === "PAUSED" && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void handleManage("resume")}
                  className="flex-1 inline-flex items-center justify-center gap-1 py-2 rounded-full crystal-orb text-[11px] font-medium text-emerald-600 whitespace-nowrap tactile-press"
                >
                  <PlayCircle className="w-3 h-3 shrink-0" /> 恢复自动续期
                </button>
              )}
              {(subscription.status === "ACTIVE" || subscription.status === "PAUSED") && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void handleManage("cancel")}
                  className="px-3 py-2 rounded-full crystal-orb text-rose-600 text-[11px] font-medium whitespace-nowrap tactile-press"
                >
                  解约
                </button>
              )}
            </div>
          )}

          <button
            type="button"
            disabled={busy}
            onClick={() => void handleTopupPack()}
            className="w-full inline-flex items-center justify-center gap-1.5 py-2 rounded-full crystal-orb text-[11px] font-medium text-amber-700 hover:text-amber-800 whitespace-nowrap tactile-press"
            title="单次扩容 +100,000 Token 电量"
          >
            <Zap className="w-3 h-3 text-amber-500 shrink-0" /> 应急电量加油包（+100k Token · ¥0.99）
          </button>
        </div>
      </div>

      {/* 可折叠每日主动推送设置 */}
      {showPushSettings && (
        <div className="crystal-card rounded-[24px] p-4 space-y-3 app-sheet">
          <div className="flex items-center justify-between">
            <span className="text-[12.5px] font-semibold text-[#0F172A]">每日主动推送</span>
            <span className="font-mono text-[11px] text-slate-500">{schedule}</span>
          </div>
          <div className="crystal-track rounded-full p-1 grid grid-cols-4 gap-1">
            {CHANNEL_PILLS.map((ch) => (
              <button
                key={ch.id}
                type="button"
                onClick={() => setWhType(ch.id)}
                className={`py-1.5 rounded-full text-[11.5px] transition ${
                  whType === ch.id
                    ? "crystal-pill-active text-[#0F172A] font-semibold"
                    : "text-slate-500"
                }`}
              >
                {ch.label}
              </button>
            ))}
          </div>
          <div className="crystal-track rounded-full p-1 grid grid-cols-4 gap-1">
            {TIME_PILLS.map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setSchedule(t)}
                className={`py-1.5 rounded-full font-mono text-[11px] transition ${
                  schedule === t
                    ? "crystal-pill-active text-[#0F172A] font-semibold"
                    : "text-slate-500"
                }`}
              >
                {t}
              </button>
            ))}
          </div>
          <input
            value={whUrl}
            onChange={(e) => setWhUrl(e.target.value)}
            placeholder="粘贴群机器人 Webhook URL..."
            className="w-full rounded-full bg-slate-100/90 border border-slate-200/80 px-3.5 py-2 text-[11.5px] text-[#0F172A] placeholder:text-slate-400 focus:outline-none"
          />
          <div className="flex gap-2">
            <button
              type="button"
              disabled={pushBusy}
              onClick={() => void handleSaveWebhook(false)}
              className="flex-1 py-2 rounded-full crystal-orb text-[11.5px] font-medium text-[#0F172A] tactile-press"
            >
              保存
            </button>
            <button
              type="button"
              disabled={pushBusy}
              onClick={() => void handleSaveWebhook(true)}
              className="flex-1 inline-flex items-center justify-center gap-1 py-2 rounded-full apple-white-cta text-[11.5px] font-semibold tactile-press"
            >
              <Send className="w-3 h-3" /> 测试推送
            </button>
          </div>
        </div>
      )}

      {/* 3. 无框轻盈 `近期记录` 列表 */}
      <section className="space-y-2 pt-1">
        <div className="flex items-center justify-between">
          <h2 className="text-[13.5px] font-semibold text-[#0F172A]">近期记录</h2>
          <div className="flex items-center gap-3 text-[11px]">
            <button
              type="button"
              onClick={() => setLedgerTab("tokens")}
              className={ledgerTab === "tokens" ? "text-[#0F172A] font-semibold" : "text-slate-400"}
            >
              算力 ({tokenLogs.length})
            </button>
            <button
              type="button"
              onClick={() => setLedgerTab("bills")}
              className={ledgerTab === "bills" ? "text-[#0F172A] font-semibold" : "text-slate-400"}
            >
              账单 ({billingCycles.length})
            </button>
          </div>
        </div>

        <div className="divide-y divide-slate-900/[0.06]">
          {ledgerTab === "tokens" ? (
            tokenLogs.length === 0 ? (
              <div className="py-6 text-center text-[11.5px] text-slate-400">暂无算力记录</div>
            ) : (
              tokenLogs.slice(0, 6).map((l) => (
                <div key={l.id} className="py-3 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-8 h-8 rounded-full crystal-orb flex items-center justify-center text-[#2563EB] shrink-0">
                      <Sparkles className="w-3.5 h-3.5" />
                    </span>
                    <div className="min-w-0">
                      <div className="text-[12.5px] font-medium text-[#0F172A] truncate">
                        {l.note}
                      </div>
                      <div className="font-mono text-[10px] text-slate-400 mt-0.5">
                        省时 {l.minutes_saved}m ·{" "}
                        {new Date(l.created_at).toLocaleTimeString("zh-CN", {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </div>
                    </div>
                  </div>
                  <span className="font-mono text-[12px] font-semibold text-slate-700 shrink-0">
                    -{(l.input_tokens + l.output_tokens).toLocaleString()}
                  </span>
                </div>
              ))
            )
          ) : billingCycles.length === 0 ? (
            <div className="py-6 text-center text-[11.5px] text-slate-400">
              签约后每笔周期扣款清晰可查
            </div>
          ) : (
            billingCycles.map((b) => (
              <div key={b.id} className="py-3 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <span className="w-8 h-8 rounded-full crystal-orb flex items-center justify-center text-emerald-600 shrink-0">
                    <Receipt className="w-3.5 h-3.5" />
                  </span>
                  <div className="min-w-0">
                    <div className="text-[12.5px] font-medium text-[#0F172A] truncate">
                      {b.plan_name}
                    </div>
                    <div className="font-mono text-[10px] text-slate-400 mt-0.5">
                      {b.period_label}
                    </div>
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <div className="font-mono text-[12.5px] font-semibold text-[#0F172A]">
                    ¥{(b.amount_fen / 100).toFixed(2)}
                  </div>
                  <div className="text-[10px] text-emerald-600 font-medium">已入账</div>
                </div>
              </div>
            ))
          )}
        </div>
      </section>

      {/* 应用商店合规底栏：隐私政策 / 用户协议 / 一键注销清空数据 */}
      <footer className="pt-2 pb-1 flex items-center justify-center gap-3 text-[10.5px] text-slate-400">
        <a href="/privacy" className="hover:text-[#0F172A] transition">
          隐私政策
        </a>
        <span>·</span>
        <a href="/terms" className="hover:text-[#0F172A] transition">
          用户协议与续费规则
        </a>
        <span>·</span>
        <button
          type="button"
          onClick={async () => {
            if (!window.confirm("确认彻底注销当前账号并清除所有云端简报、战役与订阅记录？")) return;
            const res = await fetch("/api/account", { method: "DELETE" });
            const data = await res.json();
            if (res.ok && data.ok) {
              onToast(data.message || "账号数据已清除");
              window.location.reload();
            }
          }}
          className="hover:text-rose-600 transition"
        >
          注销并清空数据
        </button>
      </footer>

      {/* 支付宝 Token Pay 清澈白水晶签约抽屉 */}
      <Drawer.Root
        open={Boolean(checkoutPlan)}
        onOpenChange={(open) => {
          if (!open) setCheckoutPlan(null);
        }}
      >
        <Drawer.Portal>
          <Drawer.Overlay className="fixed inset-0 z-50 bg-slate-900/35 backdrop-blur-sm" />
          <Drawer.Content className="fixed bottom-4 inset-x-0 mx-auto z-50 w-[calc(100%-24px)] max-w-[386px] max-h-[80dvh] overflow-y-auto no-scrollbar rounded-[30px] bg-white/95 backdrop-blur-3xl border border-white p-6 pb-7 space-y-4 shadow-[0_24px_64px_rgba(15,23,42,0.22)] outline-none text-[#0F172A]">
            <div className="w-9 h-1 rounded-full bg-slate-300 mx-auto" />
            {checkoutPlan && (
              <>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-[12px] bg-[#1677FF] text-white font-bold text-[14px] flex items-center justify-center shadow-sm">
                      支
                    </div>
                    <div>
                      <Drawer.Title className="text-[14.5px] font-semibold text-[#0F172A]">
                        支付宝 Token Pay
                      </Drawer.Title>
                      <Drawer.Description className="text-[10.5px] text-slate-400">
                        AI 连续订阅协议 · 透明账本 · 一键解约
                      </Drawer.Description>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setCheckoutPlan(null)}
                    className="w-7 h-7 rounded-full bg-slate-100 flex items-center justify-center text-slate-500"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="rounded-[20px] bg-slate-50 border border-slate-200/70 p-4 space-y-2 text-[12.5px]">
                  <div className="flex justify-between">
                    <span className="text-slate-500">订阅方案</span>
                    <span className="font-semibold text-[#0F172A]">
                      黑豹 · {checkoutPlan.plan.name}
                    </span>
                  </div>
                  <div className="flex justify-between items-baseline">
                    <span className="text-slate-500">周期扣款</span>
                    <span className="font-mono text-[19px] font-semibold text-[#0F172A]">
                      ¥{checkoutPlan.amount_yuan}
                      <span className="text-[11px] font-sans font-normal text-slate-400">
                        {" "}
                        / {checkoutPlan.plan.period_days} 天
                      </span>
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">周期电量</span>
                    <span className="font-mono font-medium text-[#0F172A]">
                      {checkoutPlan.plan.token_quota.toLocaleString()} tok
                    </span>
                  </div>
                </div>

                <p className="text-[11px] text-slate-500 leading-relaxed">
                  承诺：每次续期扣款前透明提醒，支持在《黑豹》或支付宝内
                  <strong className="text-[#0F172A]">一键随时解约</strong>
                  ，解约后永久保留你的历史简报与战役笔记并支持随时导出。
                </p>

                {checkoutPlan.mode === "live" || checkoutPlan.mode === "sandbox" ? (
                  <a
                    href={checkoutPlan.sign_url}
                    target="_blank"
                    rel="noreferrer"
                    className="block w-full py-3 rounded-full apple-white-cta text-center font-semibold text-[13.5px]"
                  >
                    前往支付宝完成签约
                  </a>
                ) : (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void confirmDemoSign()}
                    className="w-full py-3 rounded-full apple-white-cta font-semibold text-[13.5px] tactile-press disabled:opacity-50"
                  >
                    {busy ? "签约处理中..." : `同意协议并开通 · ¥${checkoutPlan.amount_yuan}`}
                  </button>
                )}
              </>
            )}
          </Drawer.Content>
        </Drawer.Portal>
      </Drawer.Root>
    </div>
  );
}
