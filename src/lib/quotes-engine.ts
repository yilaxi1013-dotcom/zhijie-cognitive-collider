import crypto from "node:crypto";
import { callConfiguredLlmJson, type UserRuntimeLlmOverride } from "./llm-router";
import type { CoachTone, DailyQuoteView } from "./types";

interface QuoteSeed {
  id: string;
  quote: string;
  author: string;
  author_role: string;
  domains: string[]; // "running" | "exam" | "english" | "dev" | "career" | "all"
  moods: Array<"morning" | "afternoon" | "night" | "sprint" | "stuck" | "sharp" | "calm">;
  tag: string;
}

const QUOTE_LIBRARY: QuoteSeed[] = [
  // 跑步与竞技体育（短跑 / 10K / 马拉松）
  {
    id: "q_kipchoge_1",
    quote: "只有自律的人，才在生活中拥有真正的自由。",
    author: "埃鲁德·基普乔格",
    author_role: "马拉松奥运冠军 · 人类破二跑者",
    domains: ["running"],
    moods: ["morning", "calm", "sprint"],
    tag: "耐力自律",
  },
  {
    id: "q_kipchoge_2",
    quote: "我从不挑战我的极限，我只是每天按计划跑完该跑的公里数。",
    author: "埃鲁德·基普乔格",
    author_role: "马拉松奥运冠军",
    domains: ["running"],
    moods: ["afternoon", "stuck", "calm"],
    tag: "长期主义",
  },
  {
    id: "q_bolt_1",
    quote: "我训练了四年，只为跑好那九秒；可很多人练了两个月没看到结果就放弃了。",
    author: "尤塞恩·博尔特",
    author_role: "男子 100m / 200m 世界纪录保持者",
    domains: ["running"],
    moods: ["sprint", "sharp", "night"],
    tag: "短跑爆发",
  },
  {
    id: "q_su_1",
    quote: "跑得快不是靠咬牙硬扛，而是把每一个起跑、步频与呼吸细节打磨到肌肉记忆。",
    author: "苏炳添",
    author_role: "亚洲百米纪录保持者（9秒83）",
    domains: ["running"],
    moods: ["morning", "afternoon", "calm"],
    tag: "技术精进",
  },
  {
    id: "q_murakami_1",
    quote: "痛楚难以避免，而磨难可以选择。今天不想跑，所以才去跑。",
    author: "村上春树",
    author_role: "作家 · 30 年长跑者",
    domains: ["running", "all"],
    moods: ["morning", "stuck", "night"],
    tag: "战胜惰性",
  },

  // 考研 / 英语四六级 / 雅思 / 深度学习
  {
    id: "q_feynman_1",
    quote: "如果你不能用最简单的大白话把一个概念讲清楚，说明你还没有真正学会它。",
    author: "理查德·费曼",
    author_role: "诺贝尔物理学奖得主",
    domains: ["exam", "english", "dev"],
    moods: ["afternoon", "calm", "stuck"],
    tag: "深度理解",
  },
  {
    id: "q_munger_1",
    quote: "每天醒来时，争取比前一天聪明一点点。日积月累，复利会把你推向绝大多数人够不到的地方。",
    author: "查理·芒格",
    author_role: "投资家与跨学科思想家",
    domains: ["exam", "english", "career", "all"],
    moods: ["morning", "calm"],
    tag: "复利成长",
  },
  {
    id: "q_zeng_1",
    quote: "既往不恋，当下不杂，未来不迎。把眼前这一套真题做透，胜过空想一百次结果。",
    author: "曾国藩",
    author_role: "晚清名臣 · 治学大家",
    domains: ["exam", "english"],
    moods: ["night", "sprint", "stuck"],
    tag: "沉着定力",
  },
  {
    id: "q_wittgenstein_1",
    quote: "我的语言的界限，意味着我的世界的界限。",
    author: "路德维希·维特根斯坦",
    author_role: "哲学家",
    domains: ["english"],
    moods: ["morning", "calm", "afternoon"],
    tag: "语言视野",
  },
  {
    id: "q_qian_1",
    quote: "不要失去信心，只要坚持不懈，就终会有成果；难关往往在你最想松手的前一厘米松动。",
    author: "钱学森",
    author_role: "两弹一星功勋科学家",
    domains: ["exam", "dev"],
    moods: ["stuck", "night", "sprint"],
    tag: "攻坚突破",
  },

  // 开发者 / 创业 / 职场竞争 / 黑豹沉着野心
  {
    id: "q_jobs_1",
    quote: "专注就是对一百个还不错的主意说「不」，只把全部心力押在真正值得做成杰作的那一件上。",
    author: "史蒂夫·乔布斯",
    author_role: "Apple 联合创始人",
    domains: ["dev", "career", "all"],
    moods: ["morning", "sharp", "calm"],
    tag: "极简聚焦",
  },
  {
    id: "q_seneca_1",
    quote: "我们在想象中受的苦，往往比在现实中多得多。列好清单，行动是最好的止痛药。",
    author: "塞涅卡",
    author_role: "古罗马斯多葛派哲学家",
    domains: ["all", "exam", "career"],
    moods: ["night", "stuck", "calm"],
    tag: "反焦虑",
  },
  {
    id: "q_pg_1",
    quote: "做出人们真正想要的东西，其余的一切噪音都会自动退场。",
    author: "保罗·格雷厄姆",
    author_role: "Y Combinator 联合创始人",
    domains: ["dev", "career"],
    moods: ["afternoon", "sharp", "sprint"],
    tag: "本质洞察",
  },
  {
    id: "q_marcus_1",
    quote: "挡住去路的障碍，本身就是前进的道路。",
    author: "马可·奥勒留",
    author_role: "《沉思录》作者",
    domains: ["all", "running", "exam", "career"],
    moods: ["sharp", "stuck", "sprint"],
    tag: "黑豹心法",
  },
  {
    id: "q_kobe_1",
    quote: "休息在终点，不在中途。真正拉开差距的，往往是别人刷手机时你多守住的那半小时。",
    author: "科比·布莱恩特",
    author_role: "NBA 传奇球星",
    domains: ["running", "exam", "career", "all"],
    moods: ["night", "sharp", "sprint"],
    tag: "狠人自律",
  },
];

function mapTrackToDomainBucket(domainTrack: string): string {
  if (domainTrack.startsWith("running")) return "running";
  if (domainTrack === "ielts" || domainTrack === "cet46" || domainTrack === "toefl") return "english";
  if (domainTrack.startsWith("kaoyan") || domainTrack === "kaogong") return "exam";
  if (domainTrack === "hackathon_ai") return "dev";
  if (domainTrack === "career_job" || domainTrack === "ecommerce") return "career";
  return "all";
}

/**
 * 基于用户真实行为习惯（时段、细分赛道、参谋风格、是否冲刺期/打卡活跃度）精准匹配名人名言激励
 */
export function selectHabitAwareQuote(params: {
  domainTrack: string;
  subFocus?: string;
  nickname?: string;
  coachTone?: CoachTone | string;
  actionsCompleted?: number;
  daysLeftMin?: number | null;
  hasRecentBlocker?: boolean;
  offset?: number;
}): DailyQuoteView {
  const hour = new Date().getHours();
  const timeMood: "morning" | "afternoon" | "night" =
    hour >= 5 && hour < 12 ? "morning" : hour >= 12 && hour < 20 ? "afternoon" : "night";

  const bucket = mapTrackToDomainBucket(params.domainTrack || "");
  const isSprint = typeof params.daysLeftMin === "number" && params.daysLeftMin <= 14;
  const isSharp = params.coachTone === "sharp_coach";

  // 习惯语境标签
  let habitPrefix =
    timeMood === "morning"
      ? "晨间蓄力"
      : timeMood === "afternoon"
      ? "午后推进"
      : "夜战深耕";

  if (params.hasRecentBlocker) habitPrefix = "攻坚破局";
  else if (isSprint) habitPrefix = `冲刺倒计时 ${params.daysLeftMin} 天`;
  else if ((params.actionsCompleted ?? 0) >= 3) habitPrefix = `今日已打卡 ${params.actionsCompleted} 项`;

  const scored = QUOTE_LIBRARY.map((q) => {
    let score = 0;
    if (q.domains.includes(bucket)) score += 6;
    else if (q.domains.includes("all")) score += 2;

    if (q.moods.includes(timeMood)) score += 3;
    if (isSprint && q.moods.includes("sprint")) score += 4;
    if (params.hasRecentBlocker && q.moods.includes("stuck")) score += 4;
    if (isSharp && q.moods.includes("sharp")) score += 3;
    if (!isSharp && q.moods.includes("calm")) score += 1.5;

    return { q, score };
  });

  scored.sort((a, b) => b.score - a.score);
  const topPool = scored.slice(0, Math.min(6, scored.length));
  const daySeed = new Date().getDate();
  const pickIdx = (daySeed + (params.offset ?? 0)) % topPool.length;
  const chosen = topPool[pickIdx].q;

  const targetHint = params.subFocus
    ? params.subFocus.split("（")[0].slice(0, 12)
    : params.nickname || "指挥官";

  return {
    id: chosen.id,
    quote: chosen.quote,
    author: chosen.author,
    author_role: chosen.author_role,
    habit_context: `${habitPrefix} · 致 ${targetHint}`,
    tag: chosen.tag,
    provider: "Panther-Offline-Fallback",
    is_live_ai: false,
  };
}

const QUOTE_JSON_SCHEMA: Record<string, unknown> = {
  type: "object",
  required: ["quote", "author", "author_role", "habit_context", "tag"],
  properties: {
    quote: { type: "string" },
    author: { type: "string" },
    author_role: { type: "string" },
    habit_context: { type: "string" },
    tag: { type: "string" },
  },
};

const UNSAFE_AUTHOR_RE =
  /曼森|manson|希特勒|hitler|本拉登|bin laden|墨索里尼|毒枭|杀手|邪教|罪犯|恐怖/i;

const SPOTLIGHT_POSITIVE_AUTHORS = [
  "维克多·雨果",
  "理查德·费曼",
  "查理·芒格",
  "村上春树",
  "居里夫人",
  "阿尔伯特·爱因斯坦",
  "路德维希·维特根斯坦",
  "埃鲁德·基普乔格",
  "钱学森",
  "曾国藩",
  "罗曼·罗兰",
  "马可·奥勒留",
  "苏炳添",
  "王阳明",
  "塞涅卡",
];

/**
 * 真实大模型实时生成/匹配「习惯感知名人名言激励」：
 * 结合用户当前时段（清晨/午后/夜战）、具体目标赛道、最新复盘卡点、已打卡次数与参谋风格，
 * 由云端实时 LLM（知乎直答云端 AI 或 OpenAI 兼容模型）现场精选一句真实、正面、广受尊敬的名人名言并写出直击当下状态的习惯语境。
 */
export async function generateHabitAwareQuoteWithAi(params: {
  domainTrack: string;
  profession?: string;
  subFocus?: string;
  nickname?: string;
  coachTone?: CoachTone | string;
  actionsCompleted?: number;
  daysLeftMin?: number | null;
  hasRecentBlocker?: boolean;
  recentJournal?: string;
  avoidAuthors?: string[];
  offset?: number;
  llmConfig?: UserRuntimeLlmOverride;
}): Promise<DailyQuoteView> {
  const hour = new Date().getHours();
  const periodLabel =
    hour >= 5 && hour < 12 ? "清晨蓄力" : hour >= 12 && hour < 20 ? "午后推进" : "夜战深耕";

  const targetSummary =
    [params.profession, params.subFocus].filter(Boolean).join(" / ") || "个人目标进阶";
  const avoidSet = new Set((params.avoidAuthors || []).map((a) => a.trim()));
  const candidates = SPOTLIGHT_POSITIVE_AUTHORS.filter((a) => !avoidSet.has(a));
  const pool = candidates.length > 0 ? candidates : SPOTLIGHT_POSITIVE_AUTHORS;
  const pickIdx = ((new Date().getDate() + (params.offset ?? 0) * 3) % pool.length + pool.length) % pool.length;
  const spotlightAuthor = pool[pickIdx];
  const avoidStr =
    params.avoidAuthors && params.avoidAuthors.length > 0
      ? `请勿重复以下已展示过的名人或俗套谚语（如「种一棵树」）：${params.avoidAuthors.join("、")}。`
      : "请避免「种一棵树最好的时间」这类过度泛用谚语。";

  const sysPrompt = `你是《黑豹 PANTHER》的心理与成长激励参谋。
请根据用户此刻的真实作息时段、细分目标、打卡习惯与近期复盘卡点，精选一句**真实存在、正面励志且家喻户晓**的名人名言。
【严格要求】
- 本次请优先从「${spotlightAuthor}」的真实经典著作/名言中，挑选最契合用户当下目标的一句（不要杜撰，也不要用无名谚语）；
- 严禁出现任何罪犯、争议人物或虚构人名！

严格输出简体中文 JSON：
- quote: ${spotlightAuthor} 的真实经典名言（18-52字，不要带引号）
- author: "${spotlightAuthor}"
- author_role: 名人头衔（4-12字）
- habit_context: 10-18字结合此刻习惯的专属寄语标签（如「${periodLabel} · 致正在攻坚的你」）
- tag: 4字关键词标签（如「复利自律」「语境破局」「沉着定力」）`;

  const userPrompt = `当前时段：${periodLabel}（${hour}点）
用户呼号：${params.nickname || "指挥官"}
用户方向：${targetSummary}
参谋风格：${params.coachTone || "calm_strategist"}
今日已完成微行动数：${params.actionsCompleted ?? 0}
距离最近目标倒计时：${typeof params.daysLeftMin === "number" ? `${params.daysLeftMin} 天` : "长线推进"}
近期复盘状态：${params.recentJournal ? params.recentJournal.slice(0, 100) : params.hasRecentBlocker ? "正在攻克核心卡点" : "稳步坚持中"}
${avoidStr}
请为这一刻生成最贴合的正面名人名言激励。`;

  const llm = await callConfiguredLlmJson<{
    quote: string;
    author: string;
    author_role: string;
    habit_context: string;
    tag: string;
  }>(sysPrompt, userPrompt, params.llmConfig, {
    jsonSchema: QUOTE_JSON_SCHEMA,
    timeoutMs: 22_000,
    temperature: 0.28,
    maxTokens: 280,
  });

  if (
    llm.isRealLlm &&
    llm.data?.quote &&
    llm.data?.author &&
    !UNSAFE_AUTHOR_RE.test(`${llm.data.author} ${llm.data.author_role || ""} ${llm.data.quote}`)
  ) {
    return {
      id: `aiq_${crypto.randomBytes(4).toString("hex")}`,
      quote: llm.data.quote.replace(/^[“"「『]+|[”"」』]+$/g, "").trim(),
      author: llm.data.author.trim().slice(0, 24),
      author_role: (llm.data.author_role || "思想家与实践者").trim().slice(0, 28),
      habit_context: (llm.data.habit_context || `${periodLabel} · 专属激励`).trim().slice(0, 28),
      tag: (llm.data.tag || "习惯激励").trim().slice(0, 10),
      provider: llm.provider,
      is_live_ai: true,
    };
  }

  return selectHabitAwareQuote(params);
}
