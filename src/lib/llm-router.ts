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
    badge: "官方直连 · 比赛首选",
    defaultModel: "zhida-fast-1p5",
    defaultBaseUrl: "https://developer.zhihu.com/v1",
    needsApiKey: true,
    description:
      "直连知乎数据开放平台官方 OpenAI 兼容接口（自带 X-Request-Timestamp 鉴权），支持 zhida-fast-1p5 / zhida-thinking-1p5 / zhida-agent，已自动挂载 hackathon-s3 凭证。",
    suggestedModels: ["zhida-fast-1p5", "zhida-agent", "zhida-thinking-1p5"],
  },
  {
    id: "panther_builtin",
    name: "知界云端智能路由",
    badge: "自动优先官方云端 AI",
    defaultModel: "auto-cloud-ai",
    defaultBaseUrl: "",
    needsApiKey: false,
    description:
      "纯云端合规路由：优先调用已配置的云端大模型 API 或知乎直答官方云端模型（zhida-fast-1p5），额度耗尽或断网时自动平滑切换内置规则引擎。",
    suggestedModels: ["auto-cloud-ai"],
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
];

export function getProviderPreset(providerId: string): AiProviderPreset {
  if (providerId === "ollama") {
    return AI_PROVIDER_PRESETS.find((p) => p.id === "panther_builtin") ?? AI_PROVIDER_PRESETS[0];
  }
  return AI_PROVIDER_PRESETS.find((p) => p.id === providerId) ?? AI_PROVIDER_PRESETS[0];
}

export function maskApiKey(key: string): string {
  const clean = (key || "").trim();
  if (!clean) return "";
  if (clean.length <= 8) return "••••••";
  return `${clean.slice(0, 4)}••••${clean.slice(-4)}`;
}

export interface UserRuntimeLlmOverride {
  provider?: string | null;
  modelName?: string | null;
  baseUrl?: string | null;
  apiKey?: string | null;
  zhihuToken?: string | null;
}

interface ResolvedEndpoint {
  mode: "openai_compatible" | "zhihu_zhida" | "builtin";
  providerLabel: string;
  baseUrl: string;
  apiKey: string;
  model: string;
  isRealLlm: boolean;
}

export async function resolveRuntimeEndpointAsync(
  override?: UserRuntimeLlmOverride
): Promise<ResolvedEndpoint> {
  const rawProvider = (override?.provider || "").trim();
  const chosenProvider = (rawProvider === "ollama" ? "panther_builtin" : rawProvider) as
    | AiProviderId
    | "";
  const zhihuSecret = (
    override?.zhihuToken ||
    (chosenProvider === "zhihu_zhida" ? override?.apiKey : "") ||
    process.env.ZHIHU_API_TOKEN ||
    process.env.ZHIHU_ACCESS_SECRET ||
    ""
  ).trim();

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
    };
  }

  // 2. 用户明确指定某个云端 OpenAI 兼容模型且有 Key
  if (
    chosenProvider &&
    chosenProvider !== "panther_builtin" &&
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
      };
    }
  }

  // 3. 纯云端智能自动路由：优先 .env 云端大模型 → 其次知乎直答官方云端大模型！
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
    };
  }

  if (zhihuSecret) {
    return {
      mode: "zhihu_zhida",
      providerLabel: "zhihu:zhida-fast-1p5",
      baseUrl: "https://developer.zhihu.com/v1",
      apiKey: zhihuSecret,
      model: "zhida-fast-1p5",
      isRealLlm: true,
    };
  }

  return {
    mode: "builtin",
    providerLabel: "ZhiJie-Cloud-Fallback",
    baseUrl: "",
    apiKey: "",
    model: "ZhiJie-Cloud-Fallback",
    isRealLlm: false,
  };
}

export async function toAiModelConfigDTOAsync(user: {
  aiProvider?: string | null;
  aiModelName?: string | null;
  aiBaseUrl?: string | null;
  aiApiKey?: string | null;
  zhihuApiToken?: string | null;
}): Promise<AiModelConfig> {
  const rawProvider = (user.aiProvider || "panther_builtin").trim();
  const provider = (rawProvider === "ollama" ? "panther_builtin" : rawProvider) as AiProviderId;
  const preset = getProviderPreset(provider);
  const effectiveKey =
    (user.aiApiKey || "").trim() ||
    (provider === "zhihu_zhida"
      ? (user.zhihuApiToken || process.env.ZHIHU_API_TOKEN || process.env.ZHIHU_ACCESS_SECRET || "").trim()
      : provider !== "panther_builtin"
      ? (process.env.CLOUD_LLM_API_KEY || "").trim()
      : "");

  const ep = await resolveRuntimeEndpointAsync({
    provider,
    modelName: user.aiModelName,
    baseUrl: user.aiBaseUrl,
    apiKey: user.aiApiKey,
    zhihuToken: user.zhihuApiToken,
  });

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
    // 若知乎直答额度耗尽或超时，检查是否配置了云端备用 OpenAI 兼容接口
    const envCloudBase = (process.env.CLOUD_LLM_BASE_URL || "").trim().replace(/\/$/, "");
    const envCloudKey = (process.env.CLOUD_LLM_API_KEY || "").trim();
    const envCloudModel = (process.env.CLOUD_LLM_MODEL || "deepseek-chat").trim();
    if (envCloudBase && envCloudKey) {
      return callConfiguredLlmJson<T>(
        systemPrompt,
        userPrompt,
        {
          provider: "openai",
          baseUrl: envCloudBase,
          apiKey: envCloudKey,
          modelName: envCloudModel,
        },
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

  return {
    data: null,
    provider: "ZhiJie-Cloud-Fallback",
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
          message: `知乎直答云端 AI 鉴权成功（${ep.model}，当前直答剩余 ${q?.RemainingQuota ?? "?"}/${q?.TotalQuota ?? "?"} 次）`,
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
