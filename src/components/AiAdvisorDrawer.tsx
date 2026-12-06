"use client";

import React, { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Check,
  Cpu,
  ExternalLink,
  PlusCircle,
  Send,
  Sliders,
  Trash2,
  Wifi,
  X,
} from "lucide-react";
import type { AiProviderPreset } from "@/lib/llm-router";
import type { AiMessageView, AiModelConfig, AiProviderId } from "@/lib/types";

const QUICK_AI_PROMPTS = [
  { label: "服装搭配国内外博主", text: "我想看服装搭配，请区分国内平台（知乎/B站/小红书）和国外平台（YouTube/Pinterest/Instagram），推荐靠谱不恰饭的博主和审美提升路线" },
  { label: "学英语推荐什么博主", text: "我想提升英语口语和听力，请区分国内外平台推荐高口碑英语博主（B站/知乎 vs YouTube/Podcast）与每天练习计划" },
  { label: "AI Agent 开发避坑", text: "我想深入做 AI Agent 工程开发，请结合知乎一线工程师真实避坑经验和海外一手文档，给我分阶段实战路线和权威官网" },
  { label: "独立开发出海评估", text: "我想评估独立开发者做 AI 产品出海，请拆解主流吹捧和一线踩坑的隐性成本，给我最小验证方案与权威资料" },
  { label: "雅思 7.5 避坑路线", text: "我准备考雅思A类冲刺7.5分，请给我听说读写分科计划、知乎高赞避坑和教育部/剑桥官方备考网址" },
  { label: "考研 408 路线规划", text: "我在备考计算机408考研，请给我四阶段复习计划、跨科重点和研招网等权威网址" },
];

export function AiAdvisorDrawer({
  open,
  initialMode = "chat",
  initialPrompt,
  onOpenChange,
  aiConfig,
  aiPresets,
  messages,
  onRefresh,
  onAdopted,
  onToast,
}: {
  open: boolean;
  initialMode?: "chat" | "model";
  initialPrompt?: string;
  onOpenChange: (open: boolean) => void;
  aiConfig: AiModelConfig;
  aiPresets: AiProviderPreset[];
  messages: AiMessageView[];
  onRefresh: () => Promise<void>;
  onAdopted: () => Promise<void>;
  onToast: (msg: string) => void;
}) {
  const [mode, setMode] = useState<"chat" | "model">(initialMode);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [adoptingId, setAdoptingId] = useState<string | null>(null);

  const [provider, setProvider] = useState<AiProviderId>(aiConfig.provider);
  const [modelName, setModelName] = useState(aiConfig.model_name);
  const [baseUrl, setBaseUrl] = useState(aiConfig.base_url);
  const [apiKeyInput, setApiKeyInput] = useState("");
  const [savingModel, setSavingModel] = useState(false);
  const [probeBanner, setProbeBanner] = useState<{ ok: boolean; text: string } | null>(null);

  const scrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (open) {
      setMode(initialMode);
      setProvider(aiConfig.provider);
      setModelName(aiConfig.model_name);
      setBaseUrl(aiConfig.base_url);
      setApiKeyInput("");
      setProbeBanner(null);
      if (initialPrompt && initialPrompt.trim().length > 0) {
        setInput(initialPrompt.trim());
      }
    }
  }, [open, initialMode, initialPrompt, aiConfig]);

  useEffect(() => {
    if (open && mode === "chat" && scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [open, mode, messages.length]);

  const activePreset = aiPresets.find((p) => p.id === provider) ?? aiPresets[0];

  const handleSelectProvider = (nextId: AiProviderId) => {
    setProvider(nextId);
    const p = aiPresets.find((x) => x.id === nextId);
    if (p) {
      setModelName(p.defaultModel);
      setBaseUrl(p.defaultBaseUrl);
    }
    setProbeBanner(null);
  };

  const handleSend = async (overrideText?: string) => {
    const text = (overrideText ?? input).trim();
    if (text.length < 2 || sending) return;
    setSending(true);
    setInput("");
    try {
      const res = await fetch("/api/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: text }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        onToast(data.error || "发送失败");
        return;
      }
      await onRefresh();
    } catch {
      onToast("请求异常，请重试");
    } finally {
      setSending(false);
    }
  };

  const handleClearChat = async () => {
    await fetch("/api/ai/chat", { method: "DELETE" });
    onToast("对话已清空");
    await onRefresh();
  };

  const handleAdoptPlan = async (msg: AiMessageView) => {
    if (!msg.plan_draft) return;
    setAdoptingId(msg.id);
    try {
      const res = await fetch("/api/ai/adopt-plan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(msg.plan_draft),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        onToast(data.error || "采纳失败");
        return;
      }
      onToast(data.message || "已采纳为战役与专属雷达");
      await onAdopted();
      onOpenChange(false);
    } finally {
      setAdoptingId(null);
    }
  };

  const handleSaveModel = async (testConnection: boolean) => {
    setSavingModel(true);
    setProbeBanner(null);
    try {
      const res = await fetch("/api/ai/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          provider,
          model_name: modelName,
          base_url: baseUrl,
          api_key: apiKeyInput.trim() || undefined,
          test_connection: testConnection,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        onToast(data.error || "保存失败");
        return;
      }
      setApiKeyInput("");
      if (data.probe) {
        setProbeBanner({ ok: Boolean(data.probe.ok), text: data.probe.message });
      }
      onToast(data.message || "AI 模型引擎已更新");
      await onRefresh();
    } finally {
      setSavingModel(false);
    }
  };

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onOpenChange(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onOpenChange]);

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-end justify-center px-3 pb-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={() => onOpenChange(false)}
            className="fixed inset-0 bg-black/65 backdrop-blur-md"
          />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="看山 AI 参谋"
            initial={{ opacity: 0, y: 40, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 32, scale: 0.97 }}
            transition={{ type: "spring", stiffness: 420, damping: 32 }}
            className="relative z-10 w-full max-w-[386px] h-[min(640px,82dvh)] rounded-ios-xl aurora-drawer outline-none flex flex-col overflow-hidden text-white"
          >
            <div className="pt-3 pb-2 shrink-0 flex justify-center">
              <div className="w-9 h-1 rounded-full bg-white/20" />
            </div>

            {/* 顶部深空极光分段切换栏 */}
            <div className="px-5 pb-3 flex items-center justify-between gap-2 shrink-0 border-b border-white/[0.08]">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-full liquid-glass-pill flex items-center justify-center shrink-0">
                  <img
                    src="/images/kanshan-front.png"
                    alt="刘看山"
                    className="w-7 h-7 object-contain drop-shadow"
                  />
                </div>
                <div className="min-w-0">
                  <h2 className="text-[14.5px] font-semibold tracking-[-0.02em] text-white flex items-center gap-1.5">
                    <span>看山 AI 参谋</span>
                  </h2>
                  <p className="text-[10px] font-mono text-white/50 truncate max-w-[140px] flex items-center gap-1.5">
                    <span
                      className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                        aiConfig.is_real_llm
                          ? "bg-[#6EE7A8] shadow-[0_0_6px_#6EE7A8]"
                          : "bg-white/40"
                      }`}
                    />
                    <span className="truncate">
                      {aiConfig.effective_provider || aiConfig.model_name}
                    </span>
                  </p>
                </div>
              </div>

            <div className="flex items-center gap-1.5">
              <div className="relative bg-white/[0.08] border border-white/10 rounded-full p-0.5 flex items-center text-[11px]">
                <button
                  type="button"
                  onClick={() => setMode("chat")}
                  className={`relative z-10 px-2.5 py-1 rounded-full transition-colors ${
                    mode === "chat"
                      ? "text-[#090B12] font-semibold"
                      : "text-white/60 hover:text-white"
                  }`}
                >
                  {mode === "chat" && (
                    <motion.span
                      layoutId="advisorModePill"
                      transition={{ type: "spring", stiffness: 460, damping: 34 }}
                      className="absolute inset-0 rounded-full bg-white shadow-sm -z-10"
                    />
                  )}
                  参谋
                </button>
                <button
                  type="button"
                  onClick={() => setMode("model")}
                  className={`relative z-10 px-2.5 py-1 rounded-full transition-colors inline-flex items-center gap-1 ${
                    mode === "model"
                      ? "text-[#090B12] font-semibold"
                      : "text-white/60 hover:text-white"
                  }`}
                >
                  {mode === "model" && (
                    <motion.span
                      layoutId="advisorModePill"
                      transition={{ type: "spring", stiffness: 460, damping: 34 }}
                      className="absolute inset-0 rounded-full bg-white shadow-sm -z-10"
                    />
                  )}
                  <Sliders className="w-2.5 h-2.5" />
                  模型
                </button>
              </div>
              <button
                type="button"
                onClick={() => onOpenChange(false)}
                className="w-7 h-7 rounded-full crystal-orb flex items-center justify-center text-white/65 hover:text-white"
                aria-label="关闭"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {mode === "chat" ? (
            <>
              {/* 对话滚动体 */}
              <div
                ref={scrollRef}
                className="flex-1 overflow-y-auto px-5 py-3.5 space-y-3.5 no-scrollbar"
              >
                {messages.length === 0 ? (
                  <div className="space-y-3.5 pt-1">
                    <div className="rounded-[22px] bg-white/[0.06] border border-white/10 p-4 flex items-center gap-3.5">
                      <img
                        src="/images/kanshan-hero.png"
                        alt="刘看山"
                        className="w-16 h-16 object-contain shrink-0 drop-shadow-[0_8px_16px_rgba(0,0,0,0.5)]"
                      />
                      <div className="space-y-1 min-w-0">
                        <div className="text-[13px] font-bold text-white">
                          看山已就位
                        </div>
                        <p className="text-[11px] leading-[1.58] text-white/65">
                          问穿搭、学英语、AI 开发或备考，直出国内外博主、避坑要点与周计划。
                        </p>
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <div className="text-[10.5px] text-white/45 px-0.5">试试直接提问</div>
                      <div className="flex flex-wrap gap-1.5">
                        {QUICK_AI_PROMPTS.map((q) => (
                          <button
                            key={q.label}
                            type="button"
                            disabled={sending}
                            onClick={() => void handleSend(q.text)}
                            className="px-3 py-1.5 rounded-full bg-white/[0.08] border border-white/10 hover:bg-white hover:text-[#090B12] text-[11px] font-medium text-white/80 transition tactile-press text-left"
                          >
                            {q.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-mono text-white/45">
                        {messages.length} 条记录
                      </span>
                      <button
                        type="button"
                        onClick={() => void handleClearChat()}
                        className="inline-flex items-center gap-1 text-[10.5px] text-white/45 hover:text-[#FB7185] transition"
                      >
                        <Trash2 className="w-3 h-3" /> 清空
                      </button>
                    </div>

                    {messages.map((m) => (
                      <div
                        key={m.id}
                        className={`space-y-2 ${m.role === "user" ? "flex justify-end" : ""}`}
                      >
                        {m.role === "user" ? (
                          <div className="max-w-[84%] rounded-ios-lg rounded-tr-[6px] bg-gradient-to-br from-[#3B82F6] to-[#4F46E5] text-white px-3.5 py-2.5 text-[12px] leading-[1.55] font-medium shadow-sm">
                            {m.content}
                          </div>
                        ) : (
                          <div className="rounded-ios-lg rounded-tl-[6px] bg-white/[0.06] border border-white/10 p-3.5 space-y-3">
                            <div className="flex items-center justify-between text-[10px] font-mono text-white/45">
                              <span>{m.provider}</span>
                              <span>-{m.tokens_used} tok</span>
                            </div>

                            <div className="text-[12px] leading-[1.68] text-white/85 whitespace-pre-wrap">
                              {m.content.replace(/\*\*/g, "")}
                            </div>

                            {m.links && m.links.length > 0 && (
                              <div className="pt-2 border-t border-white/[0.08] space-y-1.5">
                                <div className="text-[10px] font-semibold text-white/50">
                                  核验直达入口
                                </div>
                                <div className="space-y-1.5">
                                  {m.links.slice(0, 4).map((lk) => (
                                    <a
                                      key={lk.url}
                                      href={lk.url}
                                      target="_blank"
                                      rel="noreferrer"
                                      className="flex items-center justify-between gap-2 rounded-ios-md bg-white/[0.06] hover:bg-white/10 border border-white/10 px-3 py-2 transition"
                                    >
                                      <div className="min-w-0">
                                        <div className="flex items-center gap-1.5">
                                          <span className="text-[11.5px] font-semibold text-white truncate">
                                            {lk.title}
                                          </span>
                                          <span className="px-1.5 py-0.5 rounded bg-[#3B82F6]/20 text-[#93C5FD] text-[9.5px] font-medium shrink-0">
                                            {lk.badge}
                                          </span>
                                        </div>
                                        <div className="text-[10px] text-white/55 truncate mt-0.5">
                                          {lk.desc}
                                        </div>
                                      </div>
                                      <ExternalLink className="w-3.5 h-3.5 text-white/40 shrink-0" />
                                    </a>
                                  ))}
                                </div>
                              </div>
                            )}

                            {m.plan_draft && (
                              <button
                                type="button"
                                disabled={adoptingId === m.id}
                                onClick={() => void handleAdoptPlan(m)}
                                className="w-full py-2.5 rounded-full apple-white-cta text-[12px] font-semibold tactile-press flex items-center justify-center gap-1.5 disabled:opacity-50"
                              >
                                <PlusCircle className="w-3.5 h-3.5 text-white" />
                                <span>
                                  {adoptingId === m.id
                                    ? "正在写入计划与雷达..."
                                    : `采纳「${m.plan_draft.campaign.title.slice(0, 14)}」为计划`}
                                </span>
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    ))}
                  </>
                )}
              </div>

              {/* 快捷指令 + 输入框 */}
              <div className="px-4 pt-2 pb-4 border-t border-white/[0.08] space-y-2 shrink-0 bg-[#0D101A]">
                {messages.length > 0 && (
                  <div className="flex gap-1.5 overflow-x-auto no-scrollbar">
                    {QUICK_AI_PROMPTS.slice(0, 4).map((q) => (
                      <button
                        key={q.label}
                        type="button"
                        disabled={sending}
                        onClick={() => void handleSend(q.text)}
                        className="shrink-0 px-2.5 py-1 rounded-full bg-white/[0.08] border border-white/10 hover:bg-white hover:text-[#090B12] text-[10px] font-medium text-white/75 transition"
                      >
                        {q.label}
                      </button>
                    ))}
                  </div>
                )}

                <div className="rounded-full bg-white/[0.07] border border-white/10 pl-4 pr-1.5 py-1.5 flex items-center gap-2">
                  <input
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") void handleSend();
                    }}
                    placeholder="问穿搭/英语博主/AI 开发/备考路线..."
                    className="flex-1 min-w-0 bg-transparent text-[12px] text-white placeholder:text-white/40 focus:outline-none"
                  />
                  <button
                    type="button"
                    disabled={sending || input.trim().length < 2}
                    onClick={() => void handleSend()}
                    className="w-8 h-8 rounded-full apple-white-cta flex items-center justify-center shrink-0 tactile-press disabled:opacity-40"
                    aria-label="发送"
                  >
                    <Send className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </>
          ) : (
            /* 模型引擎配置视图 */
            <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4 no-scrollbar">
              <div className="space-y-2">
                <div className="text-[12px] font-semibold text-white">选择云端或内置引擎</div>
                <div className="grid grid-cols-2 gap-2">
                  {aiPresets.map((p) => {
                    const selected = provider === p.id;
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => handleSelectProvider(p.id)}
                        className={`rounded-ios-md p-3 text-left transition tactile-press border ${
                          selected
                            ? "bg-[#3B82F6]/20 text-white border-[#60A5FA]/60 shadow-[0_0_20px_-6px_rgba(59,130,246,0.55)]"
                            : "bg-white/[0.05] text-white/85 border-white/10 hover:bg-white/10"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-[12px] font-semibold truncate">{p.name}</span>
                          {selected && <Check className="w-3.5 h-3.5 text-[#60A5FA] shrink-0" />}
                        </div>
                        <div
                          className={`text-[10px] mt-1 truncate ${
                            selected ? "text-[#93C5FD]" : "text-white/50"
                          }`}
                        >
                          {p.badge}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {activePreset && (
                <div className="rounded-ios-lg bg-white/[0.05] border border-white/10 p-3.5 space-y-3">
                  <div className="flex items-start gap-2 text-[11px] leading-[1.6] text-white/70">
                    <Cpu className="w-3.5 h-3.5 text-[#60A5FA] shrink-0 mt-0.5" />
                    <span>{activePreset.description}</span>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-[10.5px] text-white/55">
                      <span>模型标识</span>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {activePreset.suggestedModels.map((m) => (
                        <button
                          key={m}
                          type="button"
                          onClick={() => setModelName(m)}
                          className={`px-2.5 py-1 rounded-full font-mono text-[10.5px] transition ${
                            modelName === m
                              ? "bg-white text-[#090B12] font-semibold"
                              : "bg-white/[0.08] border border-white/10 text-white/70 hover:text-white"
                          }`}
                        >
                          {m}
                        </button>
                      ))}
                    </div>
                    <input
                      value={modelName}
                      onChange={(e) => setModelName(e.target.value)}
                      placeholder="模型名称"
                      className="w-full rounded-full bg-[#0B0E17] border border-white/10 px-3.5 py-2 font-mono text-[11.5px] text-white placeholder:text-white/35 focus:outline-none focus:border-[#60A5FA]/50"
                    />
                  </div>

                  {provider !== "panther_builtin" && (
                    <>
                      <div className="space-y-1">
                        <div className="text-[10.5px] text-white/55">API Base URL</div>
                        <input
                          value={baseUrl}
                          onChange={(e) => setBaseUrl(e.target.value)}
                          placeholder="https://..."
                          className="w-full rounded-full bg-[#0B0E17] border border-white/10 px-3.5 py-2 font-mono text-[11px] text-white placeholder:text-white/35 focus:outline-none focus:border-[#60A5FA]/50"
                        />
                      </div>

                      {activePreset.needsApiKey && (
                        <div className="space-y-1">
                          <div className="flex items-center justify-between text-[10.5px] text-white/55">
                            <span>{provider === "zhihu_zhida" ? "知乎开放平台 Secret" : "API Key"}</span>
                            {provider === "zhihu_zhida" ? (
                              <span className="font-mono text-[#34D399] font-medium">
                                已自动挂载 hackathon-s3
                              </span>
                            ) : (
                              aiConfig.has_api_key &&
                              aiConfig.provider === provider && (
                                <span className="font-mono text-[#34D399] font-medium">
                                  已存 {aiConfig.masked_api_key}
                                </span>
                              )
                            )}
                          </div>
                          <input
                            type="password"
                            value={apiKeyInput}
                            onChange={(e) => setApiKeyInput(e.target.value)}
                            placeholder={
                              provider === "zhihu_zhida"
                                ? "留空即使用已绑定的知乎开放平台 hackathon-s3 凭证"
                                : aiConfig.has_api_key && aiConfig.provider === provider
                                ? "留空则继续使用已保存的 Key"
                                : "输入你的 API Key（异常自动回退内置引擎）"
                            }
                            className="w-full rounded-full bg-[#0B0E17] border border-white/10 px-3.5 py-2 font-mono text-[11px] text-white placeholder:text-white/35 focus:outline-none focus:border-[#60A5FA]/50"
                          />
                        </div>
                      )}
                    </>
                  )}
                </div>
              )}

              {probeBanner && (
                <div
                  className={`rounded-ios-md px-3.5 py-2.5 text-[11px] leading-relaxed border ${
                    probeBanner.ok
                      ? "bg-[#34D399]/15 border-[#34D399]/35 text-[#6EE7B7]"
                      : "bg-[#FB7185]/15 border-[#FB7185]/35 text-[#FDA4AF]"
                  }`}
                >
                  {probeBanner.text}
                </div>
              )}

              <div className="flex gap-2 pb-2">
                <button
                  type="button"
                  disabled={savingModel}
                  onClick={() => void handleSaveModel(true)}
                  className="flex-1 py-2.5 rounded-full crystal-orb text-[12px] font-medium text-white inline-flex items-center justify-center gap-1.5 tactile-press disabled:opacity-45"
                >
                  <Wifi className="w-3.5 h-3.5 text-[#34D399]" /> 实测连通性
                </button>
                <button
                  type="button"
                  disabled={savingModel}
                  onClick={() => void handleSaveModel(false)}
                  className="flex-1 py-2.5 rounded-full apple-white-cta text-[12px] font-semibold tactile-press disabled:opacity-45"
                >
                  {savingModel ? "保存中..." : "启用该引擎"}
                </button>
              </div>
            </div>
          )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
