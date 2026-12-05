"use client";

import React, { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { Drawer } from "vaul";
import {
  Check,
  Cpu,
  ExternalLink,
  PlusCircle,
  Send,
  Sliders,
  Sparkles,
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

  return (
    <Drawer.Root open={open} onOpenChange={onOpenChange}>
      <Drawer.Portal>
        <Drawer.Overlay className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm" />
        <Drawer.Content className="fixed bottom-4 inset-x-0 mx-auto z-50 w-[calc(100%-24px)] max-w-[386px] max-h-[84dvh] rounded-[30px] bg-white border border-black/[0.06] shadow-[0_24px_64px_rgba(0,0,0,0.22)] outline-none flex flex-col overflow-hidden text-[#141416]">
          <div className="pt-3 pb-2 shrink-0 flex justify-center">
            <div className="w-9 h-1 rounded-full bg-zinc-300" />
          </div>

          {/* 顶部极简黑白分段切换栏 */}
          <div className="px-5 pb-3 flex items-center justify-between gap-2 shrink-0 border-b border-black/[0.06]">
            <div>
              <Drawer.Title className="text-[14.5px] font-semibold tracking-[-0.02em] text-[#141416] flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-[#141416]" />
                <span>知界 AI 参谋</span>
              </Drawer.Title>
              <Drawer.Description className="text-[10.5px] font-mono text-zinc-400 truncate max-w-[180px] flex items-center gap-1.5">
                <span
                  className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                    aiConfig.is_real_llm ? "bg-[#141416]" : "bg-zinc-400"
                  }`}
                />
                <span className="truncate">
                  {aiConfig.effective_provider || aiConfig.model_name}
                </span>
              </Drawer.Description>
            </div>

            <div className="flex items-center gap-1.5">
              <div className="relative bg-[#EFEFF1] rounded-full p-0.5 flex items-center text-[11px]">
                <button
                  type="button"
                  onClick={() => setMode("chat")}
                  className={`relative z-10 px-2.5 py-1 rounded-full transition-colors ${
                    mode === "chat"
                      ? "text-[#141416] font-semibold"
                      : "text-zinc-500 hover:text-[#141416]"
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
                      ? "text-[#141416] font-semibold"
                      : "text-zinc-500 hover:text-[#141416]"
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
                className="w-7 h-7 rounded-full bg-[#F4F4F5] flex items-center justify-center text-zinc-500 hover:text-[#141416]"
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
                    <div className="rounded-[20px] bg-[#F6F6F7] border border-black/[0.05] p-4 space-y-1.5">
                      <div className="text-[12.5px] font-semibold text-[#141416]">
                        知界 AI 实时待命
                      </div>
                      <p className="text-[11.5px] leading-[1.65] text-zinc-600">
                        问任何方向（服装搭配、学英语、AI 开发、考研雅思或兴趣领域），自动对比国内外平台博主、避坑要点与可执行周计划。
                      </p>
                    </div>

                    <div className="space-y-1.5">
                      <div className="text-[10.5px] text-zinc-400 px-0.5">试试直接提问</div>
                      <div className="flex flex-wrap gap-1.5">
                        {QUICK_AI_PROMPTS.map((q) => (
                          <button
                            key={q.label}
                            type="button"
                            disabled={sending}
                            onClick={() => void handleSend(q.text)}
                            className="px-3 py-1.5 rounded-full bg-[#F4F4F5] hover:bg-[#141416] hover:text-white text-[11px] font-medium text-zinc-700 transition tactile-press text-left"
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
                      <span className="text-[10px] font-mono text-zinc-400">
                        {messages.length} 条记录
                      </span>
                      <button
                        type="button"
                        onClick={() => void handleClearChat()}
                        className="inline-flex items-center gap-1 text-[10.5px] text-zinc-400 hover:text-[#141416]"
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
                          <div className="max-w-[84%] rounded-[20px] rounded-tr-[6px] bg-[#141416] text-white px-3.5 py-2.5 text-[12px] leading-[1.55] font-medium shadow-sm">
                            {m.content}
                          </div>
                        ) : (
                          <div className="rounded-[20px] rounded-tl-[6px] bg-[#F6F6F7] border border-black/[0.05] p-3.5 space-y-3">
                            <div className="flex items-center justify-between text-[10px] font-mono text-zinc-400">
                              <span>{m.provider}</span>
                              <span>-{m.tokens_used} tok</span>
                            </div>

                            <div className="text-[12px] leading-[1.68] text-zinc-700 whitespace-pre-wrap">
                              {m.content.replace(/\*\*/g, "")}
                            </div>

                            {m.links && m.links.length > 0 && (
                              <div className="pt-2 border-t border-black/[0.06] space-y-1.5">
                                <div className="text-[10px] font-semibold text-zinc-400">
                                  核验直达入口
                                </div>
                                <div className="space-y-1.5">
                                  {m.links.slice(0, 4).map((lk) => (
                                    <a
                                      key={lk.url}
                                      href={lk.url}
                                      target="_blank"
                                      rel="noreferrer"
                                      className="flex items-center justify-between gap-2 rounded-[14px] bg-white hover:bg-zinc-50 border border-black/[0.06] px-3 py-2 transition"
                                    >
                                      <div className="min-w-0">
                                        <div className="flex items-center gap-1.5">
                                          <span className="text-[11.5px] font-semibold text-[#141416] truncate">
                                            {lk.title}
                                          </span>
                                          <span className="px-1.5 py-0.5 rounded bg-[#F4F4F5] text-zinc-600 text-[9.5px] font-medium shrink-0">
                                            {lk.badge}
                                          </span>
                                        </div>
                                        <div className="text-[10px] text-zinc-500 truncate mt-0.5">
                                          {lk.desc}
                                        </div>
                                      </div>
                                      <ExternalLink className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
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
              <div className="px-4 pt-2 pb-4 border-t border-black/[0.06] space-y-2 shrink-0 bg-white">
                {messages.length > 0 && (
                  <div className="flex gap-1.5 overflow-x-auto no-scrollbar">
                    {QUICK_AI_PROMPTS.slice(0, 4).map((q) => (
                      <button
                        key={q.label}
                        type="button"
                        disabled={sending}
                        onClick={() => void handleSend(q.text)}
                        className="shrink-0 px-2.5 py-1 rounded-full bg-[#F4F4F5] hover:bg-[#141416] hover:text-white text-[10px] font-medium text-zinc-600 transition"
                      >
                        {q.label}
                      </button>
                    ))}
                  </div>
                )}

                <div className="rounded-full bg-[#F4F4F5] border border-black/[0.06] pl-4 pr-1.5 py-1.5 flex items-center gap-2">
                  <input
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") void handleSend();
                    }}
                    placeholder="问穿搭/英语博主/AI 开发/备考路线..."
                    className="flex-1 min-w-0 bg-transparent text-[12px] text-[#141416] placeholder:text-zinc-400 focus:outline-none"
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
                <div className="text-[12px] font-semibold text-[#141416]">选择内置或外接模型</div>
                <div className="grid grid-cols-2 gap-2">
                  {aiPresets.map((p) => {
                    const selected = provider === p.id;
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => handleSelectProvider(p.id)}
                        className={`rounded-[18px] p-3 text-left transition tactile-press border ${
                          selected
                            ? "bg-[#141416] text-white border-[#141416] shadow-sm"
                            : "bg-[#F6F6F7] text-[#141416] border-black/[0.05] hover:bg-zinc-200/60"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-[12px] font-semibold truncate">{p.name}</span>
                          {selected && <Check className="w-3.5 h-3.5 text-white shrink-0" />}
                        </div>
                        <div
                          className={`text-[10px] mt-1 truncate ${
                            selected ? "text-white/60" : "text-zinc-500"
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
                <div className="rounded-[20px] bg-[#F6F6F7] border border-black/[0.05] p-3.5 space-y-3">
                  <div className="flex items-start gap-2 text-[11px] leading-[1.6] text-zinc-600">
                    <Cpu className="w-3.5 h-3.5 text-[#141416] shrink-0 mt-0.5" />
                    <span>{activePreset.description}</span>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-[10.5px] text-zinc-500">
                      <span>模型标识</span>
                      {provider === "ollama" &&
                        aiConfig.detected_local_models &&
                        aiConfig.detected_local_models.length > 0 && (
                          <span className="text-[#141416] font-medium">
                            本机已检测 {aiConfig.detected_local_models.length} 个模型
                          </span>
                        )}
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {(provider === "ollama" &&
                      aiConfig.detected_local_models &&
                      aiConfig.detected_local_models.length > 0
                        ? Array.from(
                            new Set([
                              ...aiConfig.detected_local_models,
                              ...activePreset.suggestedModels,
                            ])
                          )
                        : activePreset.suggestedModels
                      ).map((m) => (
                        <button
                          key={m}
                          type="button"
                          onClick={() => setModelName(m)}
                          className={`px-2.5 py-1 rounded-full font-mono text-[10.5px] transition ${
                            modelName === m
                              ? "bg-[#141416] text-white font-semibold"
                              : "bg-white border border-black/[0.08] text-zinc-600"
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
                      className="w-full rounded-full bg-white border border-black/[0.08] px-3.5 py-2 font-mono text-[11.5px] text-[#141416] placeholder:text-zinc-400 focus:outline-none"
                    />
                  </div>

                  {provider !== "panther_builtin" && (
                    <>
                      <div className="space-y-1">
                        <div className="text-[10.5px] text-zinc-500">API Base URL</div>
                        <input
                          value={baseUrl}
                          onChange={(e) => setBaseUrl(e.target.value)}
                          placeholder="https://..."
                          className="w-full rounded-full bg-white border border-black/[0.08] px-3.5 py-2 font-mono text-[11px] text-[#141416] placeholder:text-zinc-400 focus:outline-none"
                        />
                      </div>

                      {activePreset.needsApiKey && (
                        <div className="space-y-1">
                          <div className="flex items-center justify-between text-[10.5px] text-zinc-500">
                            <span>{provider === "zhihu_zhida" ? "知乎开放平台 Secret" : "API Key"}</span>
                            {provider === "zhihu_zhida" ? (
                              <span className="font-mono text-[#141416] font-medium">
                                已自动挂载 hackathon-s3
                              </span>
                            ) : (
                              aiConfig.has_api_key &&
                              aiConfig.provider === provider && (
                                <span className="font-mono text-[#141416] font-medium">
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
                            className="w-full rounded-full bg-white border border-black/[0.08] px-3.5 py-2 font-mono text-[11px] text-[#141416] placeholder:text-zinc-400 focus:outline-none"
                          />
                        </div>
                      )}
                    </>
                  )}
                </div>
              )}

              {probeBanner && (
                <div
                  className={`rounded-[16px] px-3.5 py-2.5 text-[11px] leading-relaxed border ${
                    probeBanner.ok
                      ? "bg-[#141416] border-[#141416] text-white"
                      : "bg-[#F4F4F5] border-black/[0.08] text-zinc-700"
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
                  className="flex-1 py-2.5 rounded-full bg-[#F4F4F5] hover:bg-zinc-200/80 text-[12px] font-medium text-[#141416] inline-flex items-center justify-center gap-1.5 tactile-press disabled:opacity-45"
                >
                  <Wifi className="w-3.5 h-3.5 text-[#141416]" /> 实测连通性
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
        </Drawer.Content>
      </Drawer.Portal>
    </Drawer.Root>
  );
}
