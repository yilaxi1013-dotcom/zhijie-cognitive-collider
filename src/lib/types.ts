export type CoachTone = "calm_strategist" | "sharp_coach" | "warm_ally";
export type CampaignStage = "build_up" | "sprint" | "final_push" | "ended";

export type AiProviderId =
  | "panther_builtin"
  | "zhihu_zhida"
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

export interface PolicyThresholdItem {
  title: string;
  badge: string;          // 如：官方核验 / 大陆可申 / ⚠️防坑警示 / 国标规范 / 时间窗口
  threshold: string;      // 如：18-30岁 · 雅思4.5 · 5000澳元存款 · 5000名额/年
  detail: string;         // 政策规则、费用拆解或核验要点
  url: string;            // 官方原文/核验入口
  region: "domestic" | "global";
}

export interface PastExperienceItem {
  year_tag: string;       // 如：2025 亲历复盘 / 近 3 年规律 / 老手避坑
  title: string;
  takeaway: string;       // 往年真实通过率、时间线、ROI 回本或实操复盘
  pitfall_warning: string; // 易踩的坑或防中介/防焦虑警示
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

/**
 * 证据完整度审计（Evidence Integrity Audit）
 *
 * 关键设计：全部字段由服务端基于「实际检索到的信源数组」与「已绑定编号的论证节点」
 * 确定性计算，不经过大模型、也不接受大模型自评，因此模型无法虚高自己的可信度。
 * 评委可按 sources 列表与论证图逐项手工复核。
 *
 * 该分数衡量「证据覆盖程度」，不等于「结论正确」；
 * 断言标为「证据不足」属诚实弃答，不计入覆盖但也不视为错误。
 */
export interface EvidenceIntegrityAudit {
  score: number;              // 0-100 综合证据完整度
  source_count: number;       // 实际抓到的真实信源条数
  domestic_count: number;     // 其中知乎/国内信源数
  global_count: number;       // 其中海外一手信源数
  dual_region_grounded: boolean; // 是否真正实现中英双轨取证（两侧均有信源）
  graph_bound_ratio: number;  // 论证图非根节点绑定真实信源的比例 0-1
  claim_total: number;
  claim_verified: number;
  claim_disputed: number;
  claim_unverified: number;
  claim_coverage: number;     // 断言证据覆盖率 0-1（已实证=1，存在争议=0.5）
  grade: "A" | "B" | "C" | "D"; // 便于路演一眼读出
  note: string;               // 一句话解释该分数怎么来的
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
  evidence_audit?: EvidenceIntegrityAudit;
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
  policy_rules?: PolicyThresholdItem[];
  past_experiences?: PastExperienceItem[];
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

export interface SavedBlueprintRecord {
  id: string;
  raw_input: string;
  created_at: string;
  blueprint: BlueprintDraft;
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
