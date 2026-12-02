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
    id: "panther_builtin",
    name: "黑豹智能路由",
    badge: "自动优先真 AI 引擎",
    defaultModel: "auto-live-ai",
    defaultBaseUrl: "",
    needsApiKey: false,
    description:
      "自动优先调用云端大模型 API 或本机运行中的 Ollama 实时推理（配合联网检索做深度分析），仅在完全离线无可用模型时回退内置离线引擎。",
    suggestedModels: ["auto-live-ai"],
  },
  {
    id: "ollama",
    name: "本地 Ollama",
    badge: "零费用 · 本机真 AI",
    defaultModel: "qwen3.5:4b",
    defaultBaseUrl: "http://127.0.0.1:11434",
    needsApiKey: false,
    description:
      "直连本机 Ollama GPU/CPU 推理（自动识别已下载的 qwen3.5:4b / qwen2.5:3b 等模型），结合全网实时搜索做结构化深度分析。",
    suggestedModels: ["qwen3.5:4b", "qwen2.5:3b", "qwen2.5:7b", "deepseek-r1:8b"],
  },
  {
    id: "deepseek",
    name: "DeepSeek",
    badge: "高性价比深度推理",
    defaultModel: "deepseek-chat",
    defaultBaseUrl: "https://api.deepseek.com/v1",
    needsApiKey: true,
    description: "接入 DeepSeek V3 / R1，适合长周期学习规划、真题拆解与复杂策略推演。",
    suggestedModels: ["deepseek-chat", "deepseek-reasoner"],
  },
  {
    id: "qwen",
    name: "通义千问 Qwen",
    badge: "中文考试与资讯强项",
    defaultModel: "qwen-plus",
    defaultBaseUrl: "https://dashscope.aliyuncs.com/compatible-mode/v1",
    needsApiKey: true,
    description: "阿里云百炼 OpenAI 兼容接口，中文考研、公考时政与赛事资讯理解出色。",
    suggestedModels: ["qwen-plus", "qwen-max", "qwen-turbo"],
  },
  {
    id: "gemini",
    name: "Google Gemini",
    badge: "英文语料与长上下文",
    defaultModel: "gemini-2.5-flash",
    defaultBaseUrl: "https://generativelanguage.googleapis.com/v1beta/openai",
    needsApiKey: true,
    description: "适合雅思/托福英文写作批改、学术文献提炼与跨国赛事信息梳理。",
    suggestedModels: ["gemini-2.5-flash", "gemini-2.5-pro"],
  },
  {
    id: "openai",
    name: "OpenAI / 兼容中转",
    badge: "OpenAI 标准协议",
    defaultModel: "gpt-4o-mini",
    defaultBaseUrl: "https://api.openai.com/v1",
    needsApiKey: true,
    description: "支持官方 OpenAI 或任意 OpenAI 兼容 API（如 SiliconFlow、OpenRouter、OneAPI）。",
    suggestedModels: ["gpt-4o-mini", "gpt-4o"],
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

// 缓存本机 Ollama 可用模型探测结果（20 秒 TTL，避免高频探测拖慢页面）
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
    const timer = setTimeout(() => ctrl.abort(), 1800);
    const res = await fetch(`${baseUrl}/api/tags`, { signal: ctrl.signal });
    clearTimeout(timer);
    if (!res.ok) {
      cachedOllamaState = { baseUrl, models: [], checkedAt: Date.now() };
      return [];
    }
    const json = (await res.json()) as { models?: Array<{ name?: string }> };
    const models = (json.models || [])
      .map((m) => (m.name || "").trim())
      .filter(Boolean);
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

  // 按中文分析质量优先挑选已下载的本机模型
  const priorityMatchers = [
    /^qwen3\.5/i,
    /^qwen3/i,
    /^qwen2\.5:7b/i,
    /^qwen2\.5:14b/i,
    /^qwen2\.5/i,
    /^deepseek/i,
    /^llama3/i,
  ];
  for (const re of priorityMatchers) {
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
}

interface ResolvedEndpoint {
  mode: "openai_compatible" | "ollama" | "builtin";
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

  // 1. 用户明确指定了某个云端模型且已配 Key
  if (chosenProvider && chosenProvider !== "panther_builtin" && chosenProvider !== "ollama") {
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

  // 2. 用户明确指定了本机 Ollama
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

  // 3. 自动路由模式（包含默认 panther_builtin）：优先 .env 云端 API → 其次本机运行中的 Ollama 真大模型！
  const envMode = (process.env.AI_MODE || "auto").toLowerCase();
  const envCloudBase = (process.env.CLOUD_LLM_BASE_URL || "").trim().replace(/\/$/, "");
  const envCloudKey = (process.env.CLOUD_LLM_API_KEY || "").trim();
  const envCloudModel = (process.env.CLOUD_LLM_MODEL || "qwen-plus").trim();

  if ((envMode === "auto" || envMode === "cloud") && envCloudBase && envCloudKey) {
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

  if ((envMode === "auto" || envMode === "ollama") && envOllamaBase) {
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

  return {
    mode: "builtin",
    providerLabel: "Panther-Offline-Fallback",
    baseUrl: "",
    apiKey: "",
    model: "Panther-Offline-Fallback",
    isRealLlm: false,
    detectedLocalModels: [],
  };
}

export async function toAiModelConfigDTOAsync(user: {
  aiProvider?: string | null;
  aiModelName?: string | null;
  aiBaseUrl?: string | null;
  aiApiKey?: string | null;
}): Promise<AiModelConfig> {
  const provider = (user.aiProvider || "panther_builtin") as AiProviderId;
  const preset = getProviderPreset(provider);
  const effectiveKey =
    (user.aiApiKey || "").trim() ||
    (provider !== "panther_builtin" && provider !== "ollama"
      ? (process.env.CLOUD_LLM_API_KEY || "").trim()
      : "");

  const [ep, localModels] = await Promise.all([
    resolveRuntimeEndpointAsync({
      provider: user.aiProvider,
      modelName: user.aiModelName,
      baseUrl: user.aiBaseUrl,
      apiKey: user.aiApiKey,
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

// 兼容旧同步签名（极少内部场景）
export function toAiModelConfigDTO(user: {
  aiProvider?: string | null;
  aiModelName?: string | null;
  aiBaseUrl?: string | null;
  aiApiKey?: string | null;
}): AiModelConfig {
  const provider = (user.aiProvider || "panther_builtin") as AiProviderId;
  const preset = getProviderPreset(provider);
  const effectiveKey =
    (user.aiApiKey || "").trim() ||
    (provider !== "panther_builtin" && provider !== "ollama"
      ? (process.env.CLOUD_LLM_API_KEY || "").trim()
      : "");
  return {
    provider: preset.id,
    model_name: (user.aiModelName || preset.defaultModel).trim(),
    base_url: (user.aiBaseUrl || preset.defaultBaseUrl).trim(),
    has_api_key: Boolean(effectiveKey),
    masked_api_key: maskApiKey(effectiveKey),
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
            inputTokens: json.usage?.prompt_tokens ?? Math.max(400, Math.round((systemPrompt.length + userPrompt.length) * 0.8)),
            outputTokens: json.usage?.completion_tokens ?? Math.max(300, Math.round(raw.length * 0.8)),
          };
        }
      }
    } catch {
      // fall through gracefully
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
      if (isQwen3) {
        payload.think = false;
      }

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
            inputTokens: json.prompt_eval_count ?? Math.max(380, Math.round((systemPrompt.length + userPrompt.length) * 0.7)),
            outputTokens: json.eval_count ?? Math.max(260, Math.round(raw.length * 0.7)),
          };
        }
      }
    } catch {
      // fall through gracefully
    }
  }

  return {
    data: null,
    provider: "Panther-Offline-Fallback",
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

  if (ep.mode === "builtin") {
    return {
      ok: true,
      provider: ep.providerLabel,
      latencyMs: Math.max(8, Date.now() - started),
      message:
        "未检测到本机 Ollama 或云端 API Key，当前为离线兜底引擎。启动本机 Ollama 或填入 DeepSeek/通义千问/Gemini Key 即可开启真 AI 实时推理。",
    };
  }

  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 10_000);

    if (ep.mode === "ollama") {
      const models = await detectLocalOllamaModels(ep.baseUrl, true);
      clearTimeout(timer);
      if (models.length === 0) {
        return {
          ok: false,
          provider: ep.providerLabel,
          latencyMs: Date.now() - started,
          message: `本机 Ollama (${ep.baseUrl}) 未响应或尚未下载模型`,
        };
      }
      return {
        ok: true,
        provider: ep.providerLabel,
        latencyMs: Date.now() - started,
        message: `真 AI 实时引擎已连通：本机 Ollama ${ep.model}（已发现 ${models.join(" / ")}，耗时 ${Date.now() - started}ms）`,
      };
    }

    const res = await fetch(`${ep.baseUrl}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${ep.apiKey}`,
      },
      body: JSON.stringify({
        model: ep.model,
        max_tokens: 16,
        messages: [{ role: "user", content: "Reply OK" }],
      }),
      signal: ctrl.signal,
    });
    clearTimeout(timer);
    if (!res.ok) {
      return {
        ok: false,
        provider: ep.providerLabel,
        latencyMs: Date.now() - started,
        message: `模型接口返回 HTTP ${res.status}，请核对 API Key 与 Base URL`,
      };
    }
    return {
      ok: true,
      provider: ep.providerLabel,
      latencyMs: Date.now() - started,
      message: `真 AI 云端引擎实测连通成功：${ep.providerLabel}（${Date.now() - started}ms）`,
    };
  } catch (err) {
    return {
      ok: false,
      provider: ep.providerLabel,
      latencyMs: Date.now() - started,
      message: `连接超时或不可达（${err instanceof Error ? err.message : "timeout"}）`,
    };
  }
}
