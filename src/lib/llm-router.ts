import type { AiModelConfig, AiProviderId } from "./types";

export interface AiProviderPreset {
  id: AiProviderId;
  name: string;
  badge: string;
  defaultModel: string;
  defaultBaseUrl: string;
  needsApiKey: boolean;
  description: string;
  suggestedModels: string[];
}

export const AI_PROVIDER_PRESETS: AiProviderPreset[] = [
  {
    id: "zhihu_zhida",
    name: "知乎直答云端 AI",
    badge: "官方直连 · 无需本地模型",
    defaultModel: "zhida-fast-1p5",
    defaultBaseUrl: "https://developer.zhihu.com/v1",
    needsApiKey: true,
    description:
      "直连知乎数据开放平台官方 OpenAI 兼容接口（自带 X-Request-Timestamp 鉴权），支持 zhida-fast-1p5 / zhida-thinking-1p5 / zhida-agent，已自动挂载你的 hackathon-s3 凭证。",
    suggestedModels: ["zhida-fast-1p5", "zhida-agent", "zhida-thinking-1p5"],
  },
  {
    id: "panther_builtin",
    name: "知界智能路由",
    badge: "自动优先云端/真 AI",
    defaultModel: "auto-live-ai",
    defaultBaseUrl: "",
    needsApiKey: false,
    description:
      "自动检测可用实时大模型：优先云端 API Key → 本机 Ollama → 知乎直答云端模型（zhida-fast-1p5），保障公网/本地均可秒级实时分析。",
    suggestedModels: ["auto-live-ai"],
  },
  {
    id: "deepseek",
    name: "DeepSeek",
    badge: "高性价比深度推理",
    defaultModel: "deepseek-chat",
    defaultBaseUrl: "https://api.deepseek.com/v1",
    needsApiKey: true,
    description: "接入 DeepSeek V3 / R1，适合圆桌辩论、多视角知识对撞与长周期规划。",
    suggestedModels: ["deepseek-chat", "deepseek-reasoner"],
  },
  {
    id: "qwen",
    name: "通义千问 Qwen",
    badge: "中文知识与热榜强项",
    defaultModel: "qwen-plus",
    defaultBaseUrl: "https://dashscope.aliyuncs.com/compatible-mode/v1",
    needsApiKey: true,
    description: "阿里云百炼 OpenAI 兼容接口，中文知乎讨论理解与结构化 JSON 极稳。",
    suggestedModels: ["qwen-plus", "qwen-max", "qwen-turbo"],
  },
  {
    id: "gemini",
    name: "Google Gemini",
    badge: "国际外刊与长上下文",
    defaultModel: "gemini-2.5-flash",
    defaultBaseUrl: "https://generativelanguage.googleapis.com/v1beta/openai",
    needsApiKey: true,
    description: "适合英文一手外刊对照、跨国学术与多模态知识检索。",
    suggestedModels: ["gemini-2.5-flash", "gemini-2.5-pro"],
  },
  {
    id: "openai",
    name: "OpenAI / 兼容中转",
    badge: "OpenAI 标准协议",
    defaultModel: "gpt-4o-mini",
    defaultBaseUrl: "https://api.openai.com/v1",
    needsApiKey: true,
    description: "支持官方 OpenAI 或任意 OpenAI 兼容 API（SiliconFlow、OpenRouter、OneAPI）。",
    suggestedModels: ["gpt-4o-mini", "gpt-4o"],
  },
  {
    id: "ollama",
    name: "本地 Ollama",
    badge: "可选 · 本机离线推理",
    defaultModel: "qwen3.5:4b",
    defaultBaseUrl: "http://127.0.0.1:11434",
    needsApiKey: false,
    description: "可选连接本机 Ollama GPU/CPU 推理，零云端额度消耗。",
    suggestedModels: ["qwen3.5:4b", "qwen2.5:3b"],
  },
];

export function getProviderPreset(providerId: string): AiProviderPreset {
  return AI_PROVIDER_PRESETS.find((p) => p.id === providerId) ?? AI_PROVIDER_PRESETS[0];
}

export function maskApiKey(key: string): string {
  const clean = (key || "").trim();
  if (!clean) return "";
  if (clean.length <= 8) return "••••••";
  return `${clean.slice(0, 4)}••••${clean.slice(-4)}`;
}

let cachedOllamaState: {
  baseUrl: string;
  models: string[];
  checkedAt: number;
} | null = null;

export async function detectLocalOllamaModels(
  baseUrlOverride?: string,
  forceRefresh = false
): Promise<string[]> {
  const baseUrl = (
    baseUrlOverride ||
    process.env.OLLAMA_BASE_URL ||
    "http://127.0.0.1:11434"
  )
    .trim()
    .replace(/\/$/, "");
  if (!baseUrl) return [];

  if (
    !forceRefresh &&
    cachedOllamaState &&
    cachedOllamaState.baseUrl === baseUrl &&
    Date.now() - cachedOllamaState.checkedAt < 20_000
  ) {
    return cachedOllamaState.models;
  }

  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 1400);
    const res = await fetch(`${baseUrl}/api/tags`, { signal: ctrl.signal });
    clearTimeout(timer);
    if (!res.ok) {
      cachedOllamaState = { baseUrl, models: [], checkedAt: Date.now() };
      return [];
    }
    const json = (await res.json()) as { models?: Array<{ name?: string }> };
    const models = (json.models || []).map((m) => (m.name || "").trim()).filter(Boolean);
    cachedOllamaState = { baseUrl, models, checkedAt: Date.now() };
    return models;
  } catch {
    cachedOllamaState = { baseUrl, models: [], checkedAt: Date.now() };
    return [];
  }
}

function pickBestLocalModel(installed: string[], preferred?: string | null): string | null {
  if (installed.length === 0) return null;
  const pref = (preferred || "").trim();
  if (pref && installed.includes(pref)) return pref;
  for (const re of [/^qwen3\.5/i, /^qwen3/i, /^qwen2\.5/i, /^deepseek/i]) {
    const found = installed.find((m) => re.test(m));
    if (found) return found;
  }
  return installed[0];
}

export interface UserRuntimeLlmOverride {
  provider?: string | null;
  modelName?: string | null;
  baseUrl?: string | null;
  apiKey?: string | null;
  zhihuToken?: string | null;
}

interface ResolvedEndpoint {
  mode: "openai_compatible" | "zhihu_zhida" | "ollama" | "builtin";
  providerLabel: string;
  baseUrl: string;
  apiKey: string;
  model: string;
  isRealLlm: boolean;
  detectedLocalModels: string[];
}

export async function resolveRuntimeEndpointAsync(
  override?: UserRuntimeLlmOverride
): Promise<ResolvedEndpoint> {
  const chosenProvider = (override?.provider || "").trim() as AiProviderId | "";
  const envOllamaBase = (process.env.OLLAMA_BASE_URL || "http://127.0.0.1:11434")
    .trim()
    .replace(/\/$/, "");
  const envOllamaModel = (process.env.OLLAMA_MODEL || "qwen3.5:4b").trim();
  const zhihuSecret = (override?.zhihuToken || override?.apiKey || process.env.ZHIHU_API_TOKEN || "").trim();

  // 1. 用户明确指定知乎直答云端模型 (developer.zhihu.com/v1/chat/completions)
  if (chosenProvider === "zhihu_zhida" && zhihuSecret) {
    const model = (override?.modelName || "zhida-fast-1p5").trim();
    return {
      mode: "zhihu_zhida",
      providerLabel: `zhihu:${model}`,
      baseUrl: (override?.baseUrl || "https://developer.zhihu.com/v1").trim().replace(/\/$/, ""),
      apiKey: zhihuSecret,
      model,
      isRealLlm: true,
      detectedLocalModels: [],
    };
  }

  // 2. 用户明确指定某个云端 OpenAI 兼容模型且有 Key
  if (
    chosenProvider &&
    chosenProvider !== "panther_builtin" &&
    chosenProvider !== "ollama" &&
    chosenProvider !== "zhihu_zhida"
  ) {
    const preset = getProviderPreset(chosenProvider);
    const baseUrl = (override?.baseUrl || preset.defaultBaseUrl).trim().replace(/\/$/, "");
    const model = (override?.modelName || preset.defaultModel).trim();
    const apiKey = (override?.apiKey || process.env.CLOUD_LLM_API_KEY || "").trim();
    if (baseUrl && apiKey) {
      return {
        mode: "openai_compatible",
        providerLabel: `${chosenProvider}:${model}`,
        baseUrl,
        apiKey,
        model,
        isRealLlm: true,
        detectedLocalModels: [],
      };
    }
  }

  // 3. 用户明确指定本机 Ollama
  if (chosenProvider === "ollama") {
    const baseUrl = (override?.baseUrl || envOllamaBase).trim().replace(/\/$/, "");
    const installed = await detectLocalOllamaModels(baseUrl);
    const picked = pickBestLocalModel(installed, override?.modelName || envOllamaModel);
    if (baseUrl && picked) {
      return {
        mode: "ollama",
        providerLabel: `ollama:${picked}`,
        baseUrl,
        apiKey: "",
        model: picked,
        isRealLlm: true,
        detectedLocalModels: installed,
      };
    }
  }

  // 4. 智能自动路由：优先 .env 云端大模型 → 其次本机运行中的 Ollama → 其次知乎直答官方云端大模型！
  const envCloudBase = (process.env.CLOUD_LLM_BASE_URL || "").trim().replace(/\/$/, "");
  const envCloudKey = (process.env.CLOUD_LLM_API_KEY || "").trim();
  const envCloudModel = (process.env.CLOUD_LLM_MODEL || "deepseek-chat").trim();
  if (envCloudBase && envCloudKey) {
    return {
      mode: "openai_compatible",
      providerLabel: `cloud:${envCloudModel}`,
      baseUrl: envCloudBase,
      apiKey: envCloudKey,
      model: envCloudModel,
      isRealLlm: true,
      detectedLocalModels: [],
    };
  }

  if (envOllamaBase) {
    const installed = await detectLocalOllamaModels(envOllamaBase);
    const picked = pickBestLocalModel(installed, envOllamaModel);
    if (picked) {
      return {
        mode: "ollama",
        providerLabel: `ollama:${picked}`,
        baseUrl: envOllamaBase,
        apiKey: "",
        model: picked,
        isRealLlm: true,
        detectedLocalModels: installed,
      };
    }
  }

  if (zhihuSecret) {
    return {
      mode: "zhihu_zhida",
      providerLabel: "zhihu:zhida-fast-1p5",
      baseUrl: "https://developer.zhihu.com/v1",
      apiKey: zhihuSecret,
      model: "zhida-fast-1p5",
      isRealLlm: true,
      detectedLocalModels: [],
    };
  }

  return {
    mode: "builtin",
    providerLabel: "ZhiJie-Offline-Fallback",
    baseUrl: "",
    apiKey: "",
    model: "ZhiJie-Offline-Fallback",
    isRealLlm: false,
    detectedLocalModels: [],
  };
}

export async function toAiModelConfigDTOAsync(user: {
  aiProvider?: string | null;
  aiModelName?: string | null;
  aiBaseUrl?: string | null;
  aiApiKey?: string | null;
  zhihuApiToken?: string | null;
}): Promise<AiModelConfig> {
  const provider = (user.aiProvider || "panther_builtin") as AiProviderId;
  const preset = getProviderPreset(provider);
  const effectiveKey =
    (user.aiApiKey || "").trim() ||
    (provider === "zhihu_zhida"
      ? (user.zhihuApiToken || process.env.ZHIHU_API_TOKEN || "").trim()
      : provider !== "panther_builtin" && provider !== "ollama"
      ? (process.env.CLOUD_LLM_API_KEY || "").trim()
      : "");

  const [ep, localModels] = await Promise.all([
    resolveRuntimeEndpointAsync({
      provider: user.aiProvider,
      modelName: user.aiModelName,
      baseUrl: user.aiBaseUrl,
      apiKey: user.aiApiKey,
      zhihuToken: user.zhihuApiToken,
    }),
    detectLocalOllamaModels(),
  ]);

  return {
    provider: preset.id,
    model_name:
      provider === "panther_builtin" && ep.isRealLlm
        ? ep.providerLabel
        : (user.aiModelName || preset.defaultModel).trim(),
    base_url: (user.aiBaseUrl || preset.defaultBaseUrl).trim(),
    has_api_key: Boolean(effectiveKey),
    masked_api_key: maskApiKey(effectiveKey),
    effective_provider: ep.providerLabel,
    is_real_llm: ep.isRealLlm,
    detected_local_models: localModels,
  };
}

function parseJsonRobust<T>(raw: string): T | null {
  if (!raw) return null;
  const cleaned = raw
    .replace(/<think>[\s\S]*?<\/think>/gi, "")
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();
  try {
    return JSON.parse(cleaned) as T;
  } catch {
    const firstBrace = cleaned.indexOf("{");
    const lastBrace = cleaned.lastIndexOf("}");
    if (firstBrace >= 0 && lastBrace > firstBrace) {
      try {
        return JSON.parse(cleaned.slice(firstBrace, lastBrace + 1)) as T;
      } catch {
        return null;
      }
    }
    return null;
  }
}

async function callZhihuZhidaChat<T>(
  baseUrl: string,
  apiKey: string,
  model: string,
  systemPrompt: string,
  userPrompt: string,
  timeoutMs: number
): Promise<{ data: T | null; inputTokens: number; outputTokens: number }> {
  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), timeoutMs);
    const ts = String(Math.floor(Date.now() / 1000));
    const res = await fetch(`${baseUrl}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
        "X-Request-Timestamp": ts,
      },
      body: JSON.stringify({
        model,
        stream: false,
        messages: [
          {
            role: "user",
            content: `${systemPrompt}\n\n严格只返回单个合法 JSON 对象（不要任何多余说明或 markdown）：\n\n${userPrompt}`,
          },
        ],
      }),
      signal: ctrl.signal,
    });
    clearTimeout(timer);
    if (!res.ok) return { data: null, inputTokens: 0, outputTokens: 0 };
    const json = (await res.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
      usage?: { prompt_tokens?: number; completion_tokens?: number };
    };
    const raw = json.choices?.[0]?.message?.content?.trim() || "";
    const parsed = parseJsonRobust<T>(raw);
    return {
      data: parsed,
      inputTokens: json.usage?.prompt_tokens ?? Math.max(400, Math.round(userPrompt.length * 0.8)),
      outputTokens: json.usage?.completion_tokens ?? Math.max(320, Math.round(raw.length * 0.8)),
    };
  } catch {
    return { data: null, inputTokens: 0, outputTokens: 0 };
  }
}

export async function callConfiguredLlmJson<T>(
  systemPrompt: string,
  userPrompt: string,
  override?: UserRuntimeLlmOverride,
  options?: {
    jsonSchema?: Record<string, unknown>;
    timeoutMs?: number;
    temperature?: number;
    maxTokens?: number;
  }
): Promise<{
  data: T | null;
  provider: string;
  isRealLlm: boolean;
  inputTokens: number;
  outputTokens: number;
}> {
  const ep = await resolveRuntimeEndpointAsync(override);
  const temperature = options?.temperature ?? 0.35;

  if (ep.mode === "zhihu_zhida") {
    const zh = await callZhihuZhidaChat<T>(
      ep.baseUrl,
      ep.apiKey,
      ep.model,
      systemPrompt,
      userPrompt,
      options?.timeoutMs ?? 35_000
    );
    if (zh.data) {
      return {
        data: zh.data,
        provider: ep.providerLabel,
        isRealLlm: true,
        inputTokens: zh.inputTokens,
        outputTokens: zh.outputTokens,
      };
    }
    // 若知乎体验额度耗尽，无缝尝试本机 Ollama 兜底
    const localModels = await detectLocalOllamaModels();
    const localModel = pickBestLocalModel(localModels, process.env.OLLAMA_MODEL);
    if (localModel) {
      return callConfiguredLlmJson<T>(
        systemPrompt,
        userPrompt,
        { provider: "ollama", modelName: localModel },
        options
      );
    }
  }

  if (ep.mode === "openai_compatible") {
    try {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), options?.timeoutMs ?? 30_000);
      const res = await fetch(`${ep.baseUrl}/chat/completions`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${ep.apiKey}`,
        },
        body: JSON.stringify({
          model: ep.model,
          temperature,
          response_format: { type: "json_object" },
          messages: [
            { role: "system", content: systemPrompt },
            { role: "user", content: userPrompt },
          ],
        }),
        signal: ctrl.signal,
      });
      clearTimeout(timer);
      if (res.ok) {
        const json = (await res.json()) as {
          choices?: Array<{ message?: { content?: string } }>;
          usage?: { prompt_tokens?: number; completion_tokens?: number };
        };
        const raw = json.choices?.[0]?.message?.content?.trim() || "";
        const parsed = parseJsonRobust<T>(raw);
        if (parsed) {
          return {
            data: parsed,
            provider: ep.providerLabel,
            isRealLlm: true,
            inputTokens: json.usage?.prompt_tokens ?? 580,
            outputTokens: json.usage?.completion_tokens ?? 460,
          };
        }
      }
    } catch {
      // fall through
    }
  }

  if (ep.mode === "ollama") {
    try {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), options?.timeoutMs ?? 60_000);
      const isQwen3 = /^qwen3/i.test(ep.model);
      const payload: Record<string, unknown> = {
        model: ep.model,
        stream: false,
        keep_alive: "15m",
        format: options?.jsonSchema || "json",
        options: {
          temperature,
          num_ctx: 6144,
          num_predict: options?.maxTokens ?? 2200,
        },
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt },
        ],
      };
      if (isQwen3) payload.think = false;

      const res = await fetch(`${ep.baseUrl}/api/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
        signal: ctrl.signal,
      });
      clearTimeout(timer);
      if (res.ok) {
        const json = (await res.json()) as {
          message?: { content?: string };
          prompt_eval_count?: number;
          eval_count?: number;
        };
        const raw = json.message?.content?.trim() || "";
        const parsed = parseJsonRobust<T>(raw);
        if (parsed) {
          return {
            data: parsed,
            provider: ep.providerLabel,
            isRealLlm: true,
            inputTokens: json.prompt_eval_count ?? 420,
            outputTokens: json.eval_count ?? 380,
          };
        }
      }
    } catch {
      // fall through
    }
  }

  return {
    data: null,
    provider: "ZhiJie-Offline-Fallback",
    isRealLlm: false,
    inputTokens: Math.max(240, Math.round(userPrompt.length * 1.2)),
    outputTokens: 420,
  };
}

export async function probeLlmConnection(override: UserRuntimeLlmOverride): Promise<{
  ok: boolean;
  provider: string;
  latencyMs: number;
  message: string;
}> {
  const started = Date.now();
  const ep = await resolveRuntimeEndpointAsync(override);

  if (ep.mode === "zhihu_zhida") {
    // 优先使用免费的 /api/v1/quota 检测知乎直答凭证与剩余额度（0 额度消耗！）
    try {
      const ts = String(Math.floor(Date.now() / 1000));
      const res = await fetch("https://developer.zhihu.com/api/v1/quota?APIIDs=zhida_openai", {
        headers: {
          Authorization: `Bearer ${ep.apiKey}`,
          "X-Request-Timestamp": ts,
        },
      });
      const j = (await res.json()) as {
        Code?: number;
        Data?: Array<{ RemainingQuota?: number; TotalQuota?: number }>;
      };
      if (res.ok && j.Code === 0) {
        const q = j.Data?.[0];
        return {
          ok: true,
          provider: ep.providerLabel,
          latencyMs: Date.now() - started,
          message: `知乎直答云端 AI 鉴权成功（${ep.model}，当前直答剩余 ${q?.RemainingQuota ?? "?"}/${q?.TotalQuota ?? "?"} 次；实名+报名黑客松后自动扩容至 100 次/天）`,
        };
      }
      return {
        ok: false,
        provider: ep.providerLabel,
        latencyMs: Date.now() - started,
        message: `知乎直答鉴权失败（HTTP ${res.status}），请检查 Access Secret`,
      };
    } catch (err) {
      return {
        ok: false,
        provider: ep.providerLabel,
        latencyMs: Date.now() - started,
        message: `连接知乎开放平台超时（${err instanceof Error ? err.message : "timeout"}）`,
      };
    }
  }

  if (ep.mode === "ollama") {
    const models = await detectLocalOllamaModels(ep.baseUrl, true);
    if (models.length > 0) {
      return {
        ok: true,
        provider: ep.providerLabel,
        latencyMs: Date.now() - started,
        message: `本机 Ollama 连通成功：${ep.model}（已发现 ${models.join(" / ")}）`,
      };
    }
    return {
      ok: false,
      provider: ep.providerLabel,
      latencyMs: Date.now() - started,
      message: "本机 Ollama 未运行，可一键切换为「知乎直答云端 AI」或填入云端 API Key",
    };
  }

  if (ep.mode === "openai_compatible") {
    try {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 9000);
      const res = await fetch(`${ep.baseUrl}/chat/completions`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${ep.apiKey}`,
        },
        body: JSON.stringify({
          model: ep.model,
          max_tokens: 12,
          messages: [{ role: "user", content: "OK" }],
        }),
        signal: ctrl.signal,
      });
      clearTimeout(timer);
      return {
        ok: res.ok,
        provider: ep.providerLabel,
        latencyMs: Date.now() - started,
        message: res.ok
          ? `云端真 AI 连通成功：${ep.providerLabel}（${Date.now() - started}ms）`
          : `模型接口返回 HTTP ${res.status}，请核对 Key 与 Base URL`,
      };
    } catch (err) {
      return {
        ok: false,
        provider: ep.providerLabel,
        latencyMs: Date.now() - started,
        message: `连接异常：${err instanceof Error ? err.message : "timeout"}`,
      };
    }
  }

  return {
    ok: true,
    provider: ep.providerLabel,
    latencyMs: Date.now() - started,
    message: "当前处于离线兜底模式，请选择「知乎直答云端 AI」或配置云端 API Key",
  };
}
