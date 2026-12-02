export type CoachTone = "calm_strategist" | "sharp_coach" | "warm_ally";
export type PlanCode = "free" | "scout_weekly" | "chief_monthly";
export type CampaignStage = "build_up" | "sprint" | "final_push" | "ended";

export type AiProviderId =
  | "panther_builtin"
  | "deepseek"
  | "qwen"
  | "gemini"
  | "openai"
  | "ollama";

export interface AiModelConfig {
  provider: AiProviderId;
  model_name: string;
  base_url: string;
  has_api_key: boolean;
  masked_api_key: string;
  effective_provider?: string; // 实际运行中的真 AI 引擎（如 ollama:qwen3.5:4b / deepseek:deepseek-chat）
  is_real_llm?: boolean;
  detected_local_models?: string[];
}

export interface DomainResourceLink {
  title: string;
  url: string;
  badge: string;
  desc: string;
  region?: "domestic" | "global"; // 国内 | 国际
  track?: string;
}

export interface PopularAppRec {
  name: string;
  users_scale: string; // e.g. "千万级考生主力" / "全球亿级跑者"
  best_for: string;
  tip: string;
  url: string;
  region: "domestic" | "global";
}

export interface DomainAdviceItem {
  title: string;
  detail: string;
  tag: string; // e.g. "提分核心" | "避坑指南" | "真题刷法" | "科学配速"
}

export interface StudyPlanPhase {
  phase: string;
  focus: string;
  weekly_cadence: string;
  deliverable: string;
}

export interface DailyQuoteView {
  id: string;
  quote: string;
  author: string;
  author_role: string;
  habit_context: string; // e.g. "夜战冲刺 · 致 10K 破风者"
  tag: string;
  provider?: string;
  is_live_ai?: boolean;
}

export interface BlueprintRadarDraft {
  id: string;
  title: string;
  category: "industry" | "exam" | "competition" | "job" | "policy" | "custom";
  keywords: string[];
  why_it_matters: string;
  target_url?: string;
  frequency: "hourly" | "daily";
  enabled: boolean;
}

export interface BlueprintMilestoneDraft {
  title: string;
  due_date: string; // YYYY-MM-DD
  alert_level: "critical" | "high" | "normal";
  note: string;
}

export interface BlueprintCampaignDraft {
  title: string;
  category: "exam" | "competition" | "job" | "project";
  target_date: string; // YYYY-MM-DD
  goal_summary: string;
  current_focus: string;
  milestones: BlueprintMilestoneDraft[];
}

export interface BlueprintDraft {
  nickname: string;
  profession: string;
  domain_track?: string;
  sub_focus?: string;
  summary_bio: string;
  coach_tone: CoachTone;
  push_schedule: string;
  noise_filters: string[];
  radars: BlueprintRadarDraft[];
  campaigns: BlueprintCampaignDraft[];
  recommended_resources?: DomainResourceLink[];
  past_papers?: DomainResourceLink[];
  popular_apps?: PopularAppRec[];
  practical_advice?: DomainAdviceItem[];
  weekly_plan?: StudyPlanPhase[];
  ai_provider: string;
  is_live_ai?: boolean;
  live_sources_count?: number;
  ai_rationale: string;
}

export interface AiMessageView {
  id: string;
  role: "user" | "assistant";
  content: string;
  links: DomainResourceLink[];
  plan_draft: {
    campaign: BlueprintCampaignDraft;
    radars: BlueprintRadarDraft[];
    domain_track: string;
    sub_focus: string;
  } | null;
  provider: string;
  tokens_used: number;
  created_at: string;
}

export interface SubscriptionPlanDef {
  code: PlanCode;
  name: string;
  badge: string;
  price_fen: number;
  price_label: string;
  period_label: string;
  period_days: number;
  max_radars: number;
  max_campaigns: number;
  token_quota: number;
  allow_webhook: boolean;
  allow_hourly: boolean;
  highlights: string[];
}
