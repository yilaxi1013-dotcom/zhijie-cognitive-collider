export type CoachTone = "calm_strategist" | "sharp_coach" | "warm_ally";
export type CampaignStage = "build_up" | "sprint" | "final_push" | "ended";

export type AiProviderId =
  | "panther_builtin"
  | "zhihu_zhida"
  | "ollama"
  | "deepseek"
  | "qwen"
  | "gemini"
  | "openai";

export interface ZhihuQuotaItem {
  api_id: string;
  api_name: string;
  total: number;
  used: number;
  remaining: number;
}

export interface AiModelConfig {
  provider: AiProviderId;
  model_name: string;
  base_url: string;
  has_api_key: boolean;
  masked_api_key: string;
  effective_provider?: string;
  is_real_llm?: boolean;
  detected_local_models?: string[];
}

export interface ZhihuIntegrationConfig {
  mode: "live_public" | "zhihu_cli";
  has_token: boolean;
  masked_token: string;
  api_base: string;
  hot_list_connected: boolean;
  quotas?: ZhihuQuotaItem[];
}

export interface DomainResourceLink {
  title: string;
  url: string;
  badge: string;
  desc: string;
  region?: "domestic" | "global";
  source_kind?: "zhihu" | "official" | "global";
  author_name?: string;
  author_badge?: string;
  vote_up_count?: number;
  track?: string;
}

export interface PopularAppRec {
  name: string;
  users_scale: string;
  best_for: string;
  tip: string;
  url: string;
  region: "domestic" | "global";
}

export interface CreatorPlatformRec {
  name: string;
  platform: string;       // 如：知乎 / B站 / 小红书 / YouTube / Instagram / Pinterest / Podcast
  region: "domestic" | "global";
  specialty: string;      // 擅长方向（如：男装极简穿搭 / 美式口语连读）
  why_trust: string;      // 为什么值得看（避开营销搬运号的原因）
  url: string;            // 平台直达或可验证检索链接
}

export interface DomainAdviceItem {
  title: string;
  detail: string;
  tag: string;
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
  habit_context: string;
  tag: string;
  provider?: string;
  is_live_ai?: boolean;
}

export interface ZhihuHotItem {
  id: string;
  rank: number;
  title: string;
  excerpt: string;
  heat_text: string;
  answer_count: number;
  url: string;
  relevance_score: number;
  relevance_reason: string;
  is_noise: boolean;
  category_tag: string;
}

export interface ZhihuDiscoverQuestion {
  id: string;
  title: string;
  excerpt: string;
  url: string;
  answer_count: number;
  follower_count: number;
  category_tag: string;
  opportunity_reason: string;
  from_official_api: boolean;
}

export interface DebateTurn {
  role: "mainstream" | "contrarian" | "global" | "user" | "judge";
  name: string;
  stance: string;
  speech: string;
  citation_idx?: number;
}

export interface CognitiveRadarScores {
  hype_bubble: number;     // 情绪泡沫 0-100
  actionability: number;   // 实操可行 0-100
  long_term_value: number; // 长期复利 0-100
  info_gap: number;        // 信息差值 0-100
  risk_level: number;      // 隐性风险 0-100
}

export interface ArgumentGraphNode {
  id: string;
  kind: "claim" | "support" | "attack" | "global";
  label: string;        // 6-12字节点短标
  detail: string;       // 具体论点或反驳证据
  source_idx?: number;  // 绑定的真实信源编号 [1..N]
}

export interface FactCheckClaim {
  claim: string;        // 被拆解出的原子断言（Self-Ask）
  status: "verified" | "disputed" | "unverified";
  evidence: string;     // 实搜证据或「缺什么证据」说明
  source_idx?: number;
}

export interface CrossLingualWorldView {
  zh_concept_term: string;      // 中文知乎语境词（如「内卷」「AI 提示词注入」）
  en_concept_term: string;      // 英文海外本土概念词（如 "Credential Inflation" / "Prompt Injection"）
  zh_community_focus: string;   // 知乎中文社区最关心的核心痛点/讨论焦点
  en_community_focus: string;   // 海外英文社区（HN/GitHub/Reddit）的核心焦点
  cultural_gap_reason: string;  // 「为什么两边答案差这么多？」结构性温差解析
  zh_platforms_creators?: string; // 国内推荐去哪看（知乎/B站/小红书等方向与代表博主类型）
  en_platforms_creators?: string; // 国外推荐去哪看（YouTube/Pinterest/Instagram/HN等原版频道方向）
}

export interface CognitiveCollisionView {
  id: string;
  topic: string;
  source_type: "zhihu_hot" | "custom_query" | "blueprint";
  consensus_pct: number;
  contrarian_pct: number;
  split_label: string;
  mainstream_view: string;
  contrarian_view: string;
  global_gap_view: string;
  insight_quote: string;
  action_item: string;
  action_done: boolean;
  blindspot_tag: string;
  sources: DomainResourceLink[];
  zhihu_share_md: string;
  provider: string;
  is_live_ai: boolean;
  radar_scores?: CognitiveRadarScores;
  roundtable?: DebateTurn[];
  argument_graph?: ArgumentGraphNode[];
  fact_checks?: FactCheckClaim[];
  cross_lingual?: CrossLingualWorldView;
  created_at: string;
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
  due_date: string;
  alert_level: "critical" | "high" | "normal";
  note: string;
}

export interface BlueprintCampaignDraft {
  title: string;
  category: "exam" | "competition" | "job" | "project";
  target_date: string;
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
  recommended_creators?: CreatorPlatformRec[];
  past_papers?: DomainResourceLink[];
  popular_apps?: PopularAppRec[];
  practical_advice?: DomainAdviceItem[];
  weekly_plan?: StudyPlanPhase[];
  viewpoint_collision?: {
    mainstream: string;
    contrarian: string;
    global_gap: string;
  };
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
