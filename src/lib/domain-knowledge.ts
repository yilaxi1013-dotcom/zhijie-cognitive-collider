import { extractTopicCore } from "./knowledge-policies";
import type {
  BlueprintCampaignDraft,
  BlueprintRadarDraft,
  DomainResourceLink,
  StudyPlanPhase,
} from "./types";

function addDaysIso(days: number): string {
  const d = new Date(Date.now() + days * 24 * 60 * 60 * 1000);
  return d.toISOString().slice(0, 10);
}

export interface DomainNewsSeed {
  urgency: "red_alert" | "high" | "trend";
  categoryLabel: string;
  title: string;
  factSummary: string;
  whyForYou: string;
  actionItem: string;
  sourceName: string;
  sourceUrl: string;
}

export interface DomainProfilePack {
  trackId: string;
  parentDomain: string;
  subFocusLabel: string;
  profession: string;
  nickname: string;
  noiseFilters: string[];
  resources: DomainResourceLink[];
  radars: BlueprintRadarDraft[];
  campaign: BlueprintCampaignDraft;
  weeklyPlan: StudyPlanPhase[];
  newsSeeds: DomainNewsSeed[];
  advisorSummary: string;
}

/**
 * 权威细分领域直达知识库（100% 真实有效官网与细分策略，覆盖考研/四六级/雅思/托福/短跑/10K精英赛/马拉松/公考/考证/编程黑客松/求职/跨境）
 */
export function buildDomainPack(trackId: string, rawText = ""): DomainProfilePack {
  switch (trackId) {
    // =========================================================================
    // 1A. 考研 · 计算机 408 专项
    // =========================================================================
    case "kaoyan_408":
      return {
        trackId: "kaoyan_408",
        parentDomain: "考研升学",
        subFocusLabel: "计算机 408 统考",
        profession: "计算机 408 考研冲刺生",
        nickname: "408 破局者",
        noiseFilters: ["高价焦虑卖课", "保过班软文", "水贴情绪宣泄", "二手倒卖广告"],
        resources: [
          {
            title: "中国研究生招生信息网（研招网）",
            url: "https://yz.chsi.com.cn/",
            badge: "官网报名",
            desc: "统考大纲、院校专业目录、预报名、正式确认与复试调剂唯一官方平台",
          },
          {
            title: "王道计算机考研 408 论坛",
            url: "https://www.cskaoyan.com/",
            badge: "408 资料",
            desc: "408 数据结构/计组/OS/计网历年真题勘误、院校复试线与上岸经验库",
          },
          {
            title: "中国大学 MOOC（国家精品课）",
            url: "https://www.icourse163.org/",
            badge: "公开网课",
            desc: "哈工大/国防科大/中科大计算机四大件免费官方精品课程",
          },
          {
            title: "中国教育考试网（考务与查分）",
            url: "https://www.neea.edu.cn/",
            badge: "官方考务",
            desc: "全国硕士研究生招生考试权威考务通知与成绩查询通道",
          },
        ],
        radars: [
          {
            id: "r_ky408_1",
            title: "研招网大纲、院校改考 408 与报录比雷达",
            category: "exam",
            keywords: ["研招网", "408计算机统考", "招生简章", "推免名额"],
            why_it_matters: "第一时间捕捉目标院校改考 408、缩招或复试占比变动，避免复习路线踩空。",
            target_url: "https://yz.chsi.com.cn/",
            frequency: "daily",
            enabled: true,
          },
          {
            id: "r_ky408_2",
            title: "408 四科（数据结构/计组/OS/计网）高频压轴题风向",
            category: "exam",
            keywords: ["408真题", "计组Cache流水线", "操作系统PV", "数据结构图算法"],
            why_it_matters: "聚焦每年必考 15 分大题母题与近年命题反押题趋势，提分效率最大化。",
            target_url: "https://www.cskaoyan.com/",
            frequency: "daily",
            enabled: true,
          },
          {
            id: "r_ky408_3",
            title: "数一 / 英一 / 政治核心时间节点与模考预警",
            category: "exam",
            keywords: ["考研数学一", "考研英语一", "考研预报名", "准考证打印"],
            why_it_matters: "防止专业课投入过重导致英语/数学失衡，死守每一场公共课关键节点。",
            target_url: "https://www.neea.edu.cn/",
            frequency: "daily",
            enabled: true,
          },
        ],
        campaign: {
          title: "计算机 408 考研上岸战役",
          category: "exam",
          target_date: addDaysIso(120),
          goal_summary: "用 4 阶段攻克 408 四大件 + 数一英一，实时盯死研招网公告与真题套卷卡表。",
          current_focus: "每天 1 道数据结构算法手写 + 计组/OS 错题归因",
          milestones: [
            { title: "研招网核对目标院校简章与 408 科目代码", due_date: addDaysIso(12), alert_level: "critical", note: "登录 yz.chsi.com.cn 核对是否改考与推免比例" },
            { title: "408 一轮四大件知识树 + 课后题闭环", due_date: addDaysIso(42), alert_level: "high", note: "优先打通数据结构、OS、计组核心大题" },
            { title: "研招网预报名与网上确认锁定考点", due_date: addDaysIso(68), alert_level: "critical", note: "备齐学籍在线验证报告，严防确认超时" },
            { title: "近 12 年 408 真题限时 3 小时全真模考", due_date: addDaysIso(100), alert_level: "high", note: "锁定选择题 65+/80，总结大题踩分模板" },
          ],
        },
        weeklyPlan: [
          { phase: "第 1-4 周 · 架构扫盲", focus: "数据结构 + 操作系统核心原理", weekly_cadence: "每日 3.5h 专业课 + 2h 数学 + 1h 英语长难句", deliverable: "手绘 2 科核心思维导图 + 刷完基础选择题" },
          { phase: "第 5-8 周 · 硬骨头攻坚", focus: "计算机组成原理（Cache/流水线/虚拟内存）+ 计网", weekly_cadence: "每日 2 道综合大题 + 计组/OS 跨学科联动梳理", deliverable: "建立个人 408 Top 50 高频错题本" },
          { phase: "第 9-13 周 · 真题强化", focus: "2012-2025 408 真题按年份二刷 + 公共课套卷", weekly_cadence: "每周六下午 14:00-17:00 严格全真卡表模考", deliverable: "408 模考均分稳定 115+，大题踩分点零漏写" },
          { phase: "第 14-16 周 · 考前冲刺", focus: "错题回炉 + 政治大题背诵 + 静音防焦虑", weekly_cadence: "停止刷偏题怪题，只复盘真题与错题模板", deliverable: "完成准考证/考场/作息终极核验" },
        ],
        newsSeeds: [
          {
            urgency: "red_alert",
            categoryLabel: "研招公告",
            title: "多所 985/211 计算机学院延续统考 408，复试机试权重上调",
            factSummary: "研招网最新院校专业目录显示，统考 408 覆盖面持续扩大，且复试上机算法题占比普遍提高至 30%-40%。",
            whyForYou: "你当前主攻 408 统考，初试大题与复试机试高度共用数据结构底层功底，现在同步练代码实现一举两得。",
            actionItem: "打开研招网核对你的 3 所梯度目标院校近 2 年复试线与机试语言要求。",
            sourceName: "研招网 · 官方向导",
            sourceUrl: "https://yz.chsi.com.cn/",
          },
          {
            urgency: "high",
            categoryLabel: "408 真题",
            title: "408 命题新趋势：计组与 OS 跨科融合题连续 3 年成压轴分水岭",
            factSummary: "近 3 年 408 综合应用题高频将「页表/TLB + Cache 命中率 + 磁盘调度」打通出题，单科死记硬背极易失分。",
            whyForYou: "提前做跨科专题串联，能直接在 408 卷面拉开 12-18 分差距。",
            actionItem: "在王道论坛查阅近 3 年 408 跨科综合题解析，今晚手算 1 道虚拟地址转物理地址全链路题。",
            sourceName: "王道 408 考研库",
            sourceUrl: "https://www.cskaoyan.com/",
          },
        ],
        advisorSummary: "已为你切入「考研 · 计算机 408 专项」模式：挂载研招网/王道408/中国大学MOOC等 4 个权威直达入口，并按基础-攻坚-真题-冲刺生成完整四阶备考计划。",
      };

    // =========================================================================
    // 1B. 通用考研升学
    // =========================================================================
    case "kaoyan_general":
      return {
        trackId: "kaoyan_general",
        parentDomain: "考研升学",
        subFocusLabel: "统考考研 / 公共课与院校盯梢",
        profession: "硕士研究生备考冲刺官",
        nickname: "上岸领航员",
        noiseFilters: ["高价焦虑卖课", "保过班软文", "水贴情绪帖", "标题党水文"],
        resources: [
          { title: "中国研究生招生信息网（研招网）", url: "https://yz.chsi.com.cn/", badge: "官网报名", desc: "专业目录、预报名、网报确认、调剂与查分唯一官网" },
          { title: "中国教育考试网", url: "https://www.neea.edu.cn/", badge: "官方考务", desc: "国家统考大纲、考务公告与初试成绩查询入口" },
          { title: "中国大学 MOOC 国家精品课", url: "https://www.icourse163.org/", badge: "免费名师课", desc: "各高校专业课公开视频与讲义资源" },
          { title: "中国知网 CNKI（复试/导师论文检索）", url: "https://www.cnki.net/", badge: "学术检索", desc: "提前研读目标导师近 3 年核心论文，拉开复试差距" },
        ],
        radars: [
          {
            id: "r_kyg_1",
            title: "研招网招生简章、自命题参考书变动雷达",
            category: "exam",
            keywords: ["研招网", "招生简章", "参考书目调整", "报录比"],
            why_it_matters: "防范院校临时更换自命题科目或扩减招导致复习踩空。",
            target_url: "https://yz.chsi.com.cn/",
            frequency: "daily",
            enabled: true,
          },
          {
            id: "r_kyg_2",
            title: "考研英语/政治/专业课真题规律与避坑精选",
            category: "exam",
            keywords: ["考研英语真题", "考研政治时政", "专业课高分复盘"],
            why_it_matters: "过滤营销号焦虑帖，只抓直接提分的真题结构与复盘方法。",
            target_url: "https://www.neea.edu.cn/",
            frequency: "daily",
            enabled: true,
          },
          {
            id: "r_kyg_3",
            title: "预报名、确认、准考证与复试调剂红灯监控",
            category: "policy",
            keywords: ["考研预报名", "网上确认", "国家线", "考研调剂"],
            why_it_matters: "确保每一个不可逆考务节点提前 7 天亮灯预警。",
            target_url: "https://yz.chsi.com.cn/",
            frequency: "daily",
            enabled: true,
          },
        ],
        campaign: {
          title: "硕士研究生考试全周期上岸战役",
          category: "exam",
          target_date: addDaysIso(120),
          goal_summary: "死盯研招网简章与考务节点 + 分阶段推进公共课与专业课真题复盘。",
          current_focus: "每天 1 篇英语真题精读 + 专业课核心框架默写",
          milestones: [
            { title: "研招网核对目标院校专业目录与推免名额", due_date: addDaysIso(14), alert_level: "critical", note: "确认是否自命题或改统考" },
            { title: "完成专业课一轮框架与近 5 年真题摸底", due_date: addDaysIso(45), alert_level: "high", note: "梳理核心出题重点与背诵清单" },
            { title: "预报名与网上确认锁定考区", due_date: addDaysIso(70), alert_level: "critical", note: "提前备好学信网学籍证明" },
            { title: "近 10 年全科真题限时全真模拟", due_date: addDaysIso(105), alert_level: "high", note: "严格按上午/下午考试时间演练" },
          ],
        },
        weeklyPlan: [
          { phase: "第 1-4 周 · 夯实底座", focus: "英语核心词汇/长难句 + 专业课教材通读", weekly_cadence: "每日 1 篇真题精翻 + 2h 专业课框架笔记", deliverable: "锁定 1 所冲刺校 + 1 所稳妥校" },
          { phase: "第 5-10 周 · 真题强化", focus: "近 10 年真题分题型二刷 + 政治选择题", weekly_cadence: "每周 1 次专业课限时模拟 + 错题溯源", deliverable: "形成个人英语作文模板与专业课高频答法" },
          { phase: "第 11-16 周 · 全真冲刺", focus: "套卷限时卡表 + 政治押题 + 静音心态保护", weekly_cadence: "每周全真模拟 2 场，其余时间全做错题回炉", deliverable: "初试考场时间分配表定稿" },
        ],
        newsSeeds: [
          {
            urgency: "high",
            categoryLabel: "研招向导",
            title: "研招网硕士专业目录核验指南：重点盯死「拟招人数与推免占比」",
            factSummary: "不少热门专业表面招生 40 人但推免占 28 人，实际统考仅余 12 席，必须用官方目录剔除推免后再评估真实报录比。",
            whyForYou: "选校定准了等于成功一半，花 10 分钟核准真实统考名额比盲目多刷一周题更值。",
            actionItem: "点击研招网官网查询你的意向学院统考实招名额，并记录在战役备注中。",
            sourceName: "研招网官网",
            sourceUrl: "https://yz.chsi.com.cn/",
          },
        ],
        advisorSummary: "已为你挂载研招网、中国教育考试网、中国大学 MOOC 与知网等官方考研核心入口，并配置全周期备考里程碑。",
      };

    // =========================================================================
    // 2A. 英语四六级（CET-4 / CET-6）
    // =========================================================================
    case "cet46": {
      const isSix = /六级|cet-?6|cet6/i.test(rawText);
      const levelLabel = isSix ? "英语六级 CET-6" : "英语四级 CET-4";
      return {
        trackId: "cet46",
        parentDomain: "语言考试",
        subFocusLabel: isSix ? "CET-6 六级高分冲刺" : "CET-4 四级一次通关",
        profession: `${levelLabel} 冲分备考生`,
        nickname: isSix ? "六级破 550" : "四级稳过官",
        noiseFilters: ["贩卖焦虑押题包", "包过诈骗广告", "无效碎片打卡帖", "标题党水文"],
        resources: [
          {
            title: "全国大学英语四、六级考试报名网",
            url: "https://cet-bm.neea.edu.cn/",
            badge: "官网报名",
            desc: "教育部教育考试院唯一官方报名、缴费与准考证打印网站",
          },
          {
            title: "四六级成绩查询与电子报告单官网",
            url: "https://cet.neea.edu.cn/",
            badge: "查分官网",
            desc: "官方成绩查询、历次成绩核验与电子成绩单下载",
          },
          {
            title: "China Daily 双语新闻（翻译/写作语料库）",
            url: "https://language.chinadaily.com.cn/",
            badge: "翻译语料",
            desc: "四六级汉译英高频中国文化、科技、生态热点标准官方译法",
          },
          {
            title: "BBC Learning English（6 Minute English）",
            url: "https://www.bbc.co.uk/learningenglish/",
            badge: "听力精听",
            desc: "免费地道新闻听力与高频学术表达，专治听力跟不上语速",
          },
        ],
        radars: [
          {
            id: "r_cet_1",
            title: `${levelLabel} 报名缴费、口试与准考证打印节点雷达`,
            category: "exam",
            keywords: [levelLabel, "四六级报名", "准考证打印", "成绩查询"],
            why_it_matters: "各高校报名窗口短且名额紧，提前亮灯避免错过半年一次的考期。",
            target_url: "https://cet-bm.neea.edu.cn/",
            frequency: "daily",
            enabled: true,
          },
          {
            id: "r_cet_2",
            title: "China Daily 汉译英高频中国文化/科技热词每日精炼",
            category: "exam",
            keywords: ["四六级翻译热词", "China Daily双语", "写作高级替换词"],
            why_it_matters: "历年四六级翻译高度取材中国当代发展与传统文化，每天记 5 个热词考场直接用。",
            target_url: "https://language.chinadaily.com.cn/",
            frequency: "daily",
            enabled: true,
          },
          {
            id: "r_cet_3",
            title: `${levelLabel} 听力同义替换与仔细阅读定位法专题`,
            category: "exam",
            keywords: ["四六级听力同义替换", "仔细阅读定位", "长篇匹配提速"],
            why_it_matters: "听力和阅读合计占总分 70%（497分），死抓这两块就能稳稳拿高分。",
            target_url: "https://www.bbc.co.uk/learningenglish/",
            frequency: "daily",
            enabled: true,
          },
        ],
        campaign: {
          title: `${levelLabel} ${isSix ? "550+ 高分" : "一次高分通关"}战役`,
          category: "exam",
          target_date: addDaysIso(60),
          goal_summary: `主攻占分 70% 的听力与阅读，搭配每日 China Daily 翻译语料，稳稳拿下 ${levelLabel}。`,
          current_focus: isSix
            ? "攻克六级讲座听力 + 学术阅读长难句 + 高级写作逻辑段"
            : "稳拿四级新闻听力视听一致 + 仔细阅读定位 + 翻译基础句型",
          milestones: [
            { title: "登录 cet-bm.neea.edu.cn 完成报名缴费确认", due_date: addDaysIso(10), alert_level: "critical", note: "核对学籍照片与是否报考口试" },
            { title: "高频核心词 + 近 5 年听力精听首轮通关", due_date: addDaysIso(28), alert_level: "high", note: "每套错题必须逐句听写定位同义替换" },
            { title: "限时套卷模考（严守 25m 听力 + 40m 阅读 + 30m 写作翻译）", due_date: addDaysIso(48), alert_level: "high", note: "涂卡节奏同步演练（听力结束即收答题卡1）" },
            { title: "官网打印准考证 + 考前耳机试音", due_date: addDaysIso(56), alert_level: "critical", note: "检查调频耳机电池与 2B 铅笔" },
          ],
        },
        weeklyPlan: [
          { phase: "第 1-2 周 · 词汇与听力启动", focus: "高频真题词 800 词 + 听力精听 3 套", weekly_cadence: "早 25 分钟听写精听 + 晚 30 分钟精读 2 篇仔细阅读", deliverable: "摸底 1 套真题，定位最失分模块" },
          { phase: "第 3-5 周 · 阅读提速与翻译语料", focus: "长篇匹配 10 分钟速定位 + China Daily 热门翻译 20 篇", weekly_cadence: "每周 2 套完整真题 + 15 个翻译高频表达", deliverable: "听力+阅读正确率稳定 ≥ 75%" },
          { phase: "第 6-8 周 · 写作模板与全真卡表", focus: "自建 3 套万能议论写作框架 + 全真收卡节奏模考", weekly_cadence: "每周末按真实考试时间严格限时套练 1 场", deliverable: "估分稳超目标线 40 分安全垫" },
        ],
        newsSeeds: [
          {
            urgency: "red_alert",
            categoryLabel: "四六级考务",
            title: `${levelLabel} 备考核心账本：听力与阅读占 70%，提分顺序千万别搞反`,
            factSummary: "四六级满分 710 分中，听力（248.5分）+ 阅读（248.5分）合计 497 分；听力放音结束立刻收答题卡 1，平时不练边听边涂卡极易考场崩盘。",
            whyForYou: `你正在备考 ${levelLabel}，把 70% 精力砸在真题听力精听与仔细阅读同义替换，远比死啃 A-Z 字典高效 3 倍。`,
            actionItem: "打开四六级官网核对本学期考位与报名时间，并收藏 China Daily 双语栏目练 1 段翻译。",
            sourceName: "全国四六级报名网",
            sourceUrl: "https://cet-bm.neea.edu.cn/",
          },
          {
            urgency: "high",
            categoryLabel: "翻译语料",
            title: "高频汉译英方向：新能源、数字经济、非遗文化与生态治理",
            factSummary: "近年四六级翻译高度聚焦中国科技与文化出海主题，掌握主干拆句法（先找主谓宾，再补定状语）可显著拉高译文流畅度。",
            whyForYou: "每周精读 3 篇 China Daily 双语短评，可直接覆盖 80% 翻译与作文核心词伙。",
            actionItem: "前往 China Daily 双语频道摘录 5 个科技/文化高频表达并造句。",
            sourceName: "China Daily 双语",
            sourceUrl: "https://language.chinadaily.com.cn/",
          },
        ],
        advisorSummary: `已为你切入「${levelLabel} 精准冲分」模式：挂载四六级官网报名、查分入口、China Daily 双语语料与 BBC 精听 4 大真实直达网站，并拆分听/读/写/译 8 周冲刺计划。`,
      };
    }

    // =========================================================================
    // 2B. 雅思 IELTS（精准区分 A 类学术留学 / G 类移民，听/说/读/写 4 科）
    // =========================================================================
    case "ielts": {
      const isGeneral = /g类|移民|general/i.test(rawText);
      const targetScoreMatch = rawText.match(/([5-8](?:\.5)?)\s*分?/);
      const targetBand = targetScoreMatch ? targetScoreMatch[1] : "7.0";
      const trackName = isGeneral ? `雅思 G 类 ${targetBand} 冲刺` : `雅思 A 类学术 ${targetBand} 冲刺`;
      return {
        trackId: "ielts",
        parentDomain: "语言考试",
        subFocusLabel: trackName,
        profession: `${trackName} 备考生`,
        nickname: `Band ${targetBand}`,
        noiseFilters: ["玄学预测押题", "保分代考黑产", "焦虑贩卖软文", "过期老题库"],
        resources: [
          {
            title: "教育部教育考试院 IELTS 官方报名网",
            url: "https://ielts.neea.cn/",
            badge: "官网报名",
            desc: "中国大陆雅思机考/纸笔考位查询、报名、转考与成绩寄送官方入口",
          },
          {
            title: "IELTS 全球官网 & 官方机考样题",
            url: "https://ielts.org/",
            badge: "官方样题",
            desc: "官方机考界面熟悉、评分标准 Band Descriptors 与 A/G 类样题下载",
          },
          {
            title: "British Council 英国文化教育协会备考站",
            url: "https://takeielts.britishcouncil.org/",
            badge: "免费模考",
            desc: "官方免费听/说/读/写分科练习、Road to IELTS 与考官高分拆解",
          },
          {
            title: "剑桥英语 Cambridge English 权威备考",
            url: "https://www.cambridgeenglish.org/",
            badge: "出题方库",
            desc: "剑桥真题出题机构官方词汇、语法与写作高分范例库",
          },
          {
            title: "The Economist 经济学人（阅读/写作高分语料）",
            url: "https://www.economist.com/",
            badge: "精读语料",
            desc: "雅思学术阅读同源高频外刊，快速积累 Task 2 论证观点与地道搭配",
          },
        ],
        radars: [
          {
            id: "r_ielts_1",
            title: "NEEA 雅思机考/纸笔考位动态与换题季预警雷达",
            category: "exam",
            keywords: ["雅思报名", "雅思换题季", "1月5月9月口语新题", "单科重考"],
            why_it_matters: "避开 1/5/9 月口语换题首周，第一时间锁定理想考点机考位与单科重考政策。",
            target_url: "https://ielts.neea.cn/",
            frequency: "daily",
            enabled: true,
          },
          {
            id: "r_ielts_2",
            title: `雅思${isGeneral ? "G类" : "A类"}听读高分定位与剑桥 15-19 真题精析`,
            category: "exam",
            keywords: ["剑桥雅思真题", "雅思听力Part3/4", "雅思阅读TFNG", "同义替换"],
            why_it_matters: `冲 ${targetBand} 必须靠听读双 7.5+ 拉总分，聚焦 Part 3/4 学术对话与阅读判断题高频陷阱。`,
            target_url: "https://takeielts.britishcouncil.org/",
            frequency: "daily",
            enabled: true,
          },
          {
            id: "r_ielts_3",
            title: "雅思口语当季 Part 2 串题素材 & 写作 Task 2 逻辑论证",
            category: "exam",
            keywords: ["雅思口语Part2", "Task2大作文论证", "Band7评分标准", "考官范文"],
            why_it_matters: "中国考生普遍卡在口写 5.5-6.0，紧扣官方 Band Descriptors 逻辑连贯与精准词伙突破瓶颈。",
            target_url: "https://ielts.org/",
            frequency: "daily",
            enabled: true,
          },
        ],
        campaign: {
          title: `${trackName} 战役`,
          category: "exam",
          target_date: addDaysIso(75),
          goal_summary: `听读冲 7.5+ 保总分底盘，口语用 15 个核心故事串起当季题库，写作紧扣官方评分标准稳破 6.5+。`,
          current_focus: "每天 1 套剑桥听读精翻同义替换 + 20 分钟口语录音复盘",
          milestones: [
            { title: "登录 ielts.neea.cn 锁定机考/纸笔考位（避开换题首周）", due_date: addDaysIso(7), alert_level: "critical", note: "提前确认护照/身份证有效期与寄分截止日" },
            { title: "剑桥真题 15-17 听读一轮精刷 + 错题同义替换本", due_date: addDaysIso(30), alert_level: "high", note: "阅读错题数压进 6 个以内，听力 Part 1/4 拼写零失误" },
            { title: "当季口语 Part 2 核心 15 故事串题 + 写作 6 类题型定稿", due_date: addDaysIso(52), alert_level: "high", note: "按官方 Band Descriptors 自查 TR/CC/LR/GRA 四项" },
            { title: "剑桥 18-19 官方机考界面全真限时模考 3 轮", due_date: addDaysIso(68), alert_level: "critical", note: "在 ielts.org 熟悉机考高亮、笔记与字数统计操作" },
          ],
        },
        weeklyPlan: [
          { phase: "第 1-3 周 · 听读冲基线", focus: "剑桥 15-16 精听（1.2x 倍速）+ 阅读 TFNG/Heading 专项", weekly_cadence: "每日 1 套听读 + 30 个学术同义替换词组", deliverable: "听读双科稳定 ≥ 7.0" },
          { phase: "第 4-7 周 · 口写破瓶颈", focus: "口语当季题库录音纠音 + Task 1 图表 & Task 2 论证结构", weekly_cadence: "每日口语 Part 1-3 限时录音 20m + 每周精写 3 篇作文并逐句润色", deliverable: "建立 15 个可复用的口语万能亲历素材库" },
          { phase: "第 8-10 周 · 机考全真冲刺", focus: "剑桥 18-19 严格 2h40m 连考 + 考前口语 1v1 模拟", weekly_cadence: "每周 2 场全真机考 + 写作高阶连接与逻辑查漏", deliverable: `四科均分稳定达标 Band ${targetBand}` },
        ],
        newsSeeds: [
          {
            urgency: "red_alert",
            categoryLabel: "雅思政策",
            title: "雅思单科重考（One Skill Retake）与机考出分提速：备考策略全面升级",
            factSummary: "大陆地区机考普遍 3 天极速出分，且已开放单科重考机制，同时 1 月/5 月/9 月为固定口语换题窗口。",
            whyForYou: `你正在冲刺 ${trackName}，优先选择机考可大幅提升写作修改效率，并可避开换题月前 10 天。`,
            actionItem: "点击 NEEA 雅思官方报名网查看近期机考考位，并用 IELTS 官网样题试跑 1 次机考阅读界面。",
            sourceName: "NEEA 雅思官方网",
            sourceUrl: "https://ielts.neea.cn/",
          },
          {
            urgency: "high",
            categoryLabel: "口写提分",
            title: "考官公开揭秘 Band 7 写作门槛：逻辑推进比堆砌生僻大词重要 10 倍",
            factSummary: "British Council 官方评分细则明确指出，Band 7 看重「清晰立场 + 段落单一中心句 + 精准高频搭配」，盲目背模板反而扣分。",
            whyForYou: "把精力从背晦涩词转为练习“论点→解释→具体例证”三步推演，口写可稳定涨 0.5-1.0 分。",
            actionItem: "打开 British Council 官方备考站，对照 Task 2 Band 7 范文拆解 1 段论证链条。",
            sourceName: "British Council",
            sourceUrl: "https://takeielts.britishcouncil.org/",
          },
        ],
        advisorSummary: `已为你切入「${trackName}」专属模式：挂载 NEEA 报名网、IELTS 官方机考样题、British Council、剑桥出题库与经济学人 5 大权威直达站点，并拆解听/说/读/写 10 周提分表。`,
      };
    }

    // =========================================================================
    // 2C. 托福 TOEFL iBT
    // =========================================================================
    case "toefl":
      return {
        trackId: "toefl",
        parentDomain: "语言考试",
        subFocusLabel: "托福 TOEFL iBT 100+ 冲刺",
        profession: "托福 TOEFL iBT 冲分备考生",
        nickname: "TOEFL 105",
        noiseFilters: ["假保分广告", "焦虑水帖", "过时旧题型资料"],
        resources: [
          { title: "NEEA 托福官方报名网", url: "https://toefl.neea.cn/", badge: "官网报名", desc: "中国大陆托福考位查询、报名、转考与成绩单寄送" },
          { title: "ETS TOEFL 官方备考与 TestReady", url: "https://www.ets.org/toefl.html", badge: "官方题库", desc: "ETS 官方每日免费练习题、新托福学术讨论写作样题与评分细则" },
          { title: "Scientific American 科学美国人", url: "https://www.scientificamerican.com/", badge: "学术语料", desc: "托福听力生物/天文/地质高频讲座背景与词汇来源" },
        ],
        radars: [
          {
            id: "r_toefl_1",
            title: "NEEA 托福考位放出与 ETS 题型动态雷达",
            category: "exam",
            keywords: ["托福考位", "TOEFL新政", "学术讨论写作", "ETS样题"],
            why_it_matters: "第一时间锁定黄金日期考位与 ETS 最新评分侧重点。",
            target_url: "https://toefl.neea.cn/",
            frequency: "daily",
            enabled: true,
          },
          {
            id: "r_toefl_2",
            title: "托福学术听力笔记法与综合口语/写作提分策略",
            category: "exam",
            keywords: ["托福听力讲座", "托福综合口语", "Academic Discussion"],
            why_it_matters: "2 小时新版托福节奏极快，听力决定 60% 以上的综合得分。",
            target_url: "https://www.ets.org/toefl.html",
            frequency: "daily",
            enabled: true,
          },
        ],
        campaign: {
          title: "托福 TOEFL iBT 100+ 攻坚战役",
          category: "exam",
          target_date: addDaysIso(70),
          goal_summary: "吃透学术讲座听记 + 10 分钟学术讨论写作，2 小时新托福高效破百。",
          current_focus: "每天 2 篇 TPO 学科讲座精听 + 1 道综合口语计时录答",
          milestones: [
            { title: "NEEA 官网锁定托福考位并测试 ETS TestReady", due_date: addDaysIso(7), alert_level: "critical", note: "完成 1 次诊断测试明确四科起跑分" },
            { title: "核心学科词汇 + 听读 26+ 达标", due_date: addDaysIso(35), alert_level: "high", note: "重点攻克生物、地质、艺术史高频讲座" },
            { title: "口语 4 题节奏 + 学术讨论 10 分钟盲打定型", due_date: addDaysIso(55), alert_level: "high", note: "训练每分钟 35+ 英文词打字速度" },
            { title: "全真 2 小时模考 3 套 + 考前证件核对", due_date: addDaysIso(66), alert_level: "critical", note: "核对身份证件与考场入场时间" },
          ],
        },
        weeklyPlan: [
          { phase: "第 1-3 周 · 听读奠基", focus: "TPO 学科讲座听记结构 + 阅读长难句简化", weekly_cadence: "每日 2 篇讲座精听 + 2 篇学术阅读限时 36m", deliverable: "听读模考稳定 ≥ 25" },
          { phase: "第 4-7 周 · 口写输出", focus: "独立/综合口语模板去痕迹 + Academic Discussion 快速构思", weekly_cadence: "每日 4 题口语录音回听 + 每周 4 篇 10 分钟限时写作", deliverable: "口写稳定 ≥ 23" },
          { phase: "第 8-10 周 · 节奏拉满", focus: "完整 2 小时模考适应连续高强度脑力输出", weekly_cadence: "每周 2 套全真机考 + 错题学科盲区补洞", deliverable: "稳破总分 100+" },
        ],
        newsSeeds: [
          {
            urgency: "high",
            categoryLabel: "托福考务",
            title: "ETS TestReady 官方每日免费题开放：直击 10 分钟学术讨论写作高分逻辑",
            factSummary: "ETS 官方平台每日更新与真考同源的 4 科模拟题，学术讨论写作注重在 10 分钟内提出新视角并有理有据回应同学观点。",
            whyForYou: "用出题方官方题库练手，比第三方拼凑题更贴近最新打分引擎偏好。",
            actionItem: "打开 ETS TOEFL 官网体验 1 道今日免费题，并记录你的 10 分钟有效字数。",
            sourceName: "ETS TOEFL 官网",
            sourceUrl: "https://www.ets.org/toefl.html",
          },
        ],
        advisorSummary: "已切入「托福 TOEFL iBT」专项模式，挂载 NEEA 报名网、ETS 官方 TestReady 与科学美国人学术语料库。",
      };

    // =========================================================================
    // 3A. 跑步 · 短跑与爆发力专项（60m / 100m / 200m / 400m）
    // =========================================================================
    case "running_sprint":
      return {
        trackId: "running_sprint",
        parentDomain: "跑步与田径",
        subFocusLabel: "短跑与爆发力（100m / 200m / 400m）",
        profession: "短跑爆发力专项跑者",
        nickname: "百米破风",
        noiseFilters: ["长距离慢跑鸡汤", "伤膝盖伪科普", "带货杂牌鞋软文", "盲目堆跑量误导"],
        resources: [
          {
            title: "中国田径协会官网（田径赛事与大众等级标准）",
            url: "https://www.athletics.org.cn/",
            badge: "田协官网",
            desc: "全国田径大奖赛、大众田径健身达标赛规程与短跑 100m/200m/400m 等级标准",
          },
          {
            title: "World Athletics 世界田联（全球短跑与钻石联赛）",
            url: "https://worldathletics.org/",
            badge: "国际赛事",
            desc: "世界田联钻石联赛、世锦赛百米/200米最新战报、技术录像与世界纪录",
          },
          {
            title: "中国田径大众达标系列赛与场地赛历",
            url: "https://www.runchina.org.cn/",
            badge: "国内赛事",
            desc: "查询各省市田径公开赛、场地短跑测试赛与大众等级认证窗口",
          },
          {
            title: "ExRx 下肢爆发力与短跑专项肌群库",
            url: "https://exrx.net/",
            badge: "力量科学",
            desc: "针对腘绳肌、臀大肌、髋屈肌与踝关节刚度的科学抗阻与超等长动作图解",
          },
        ],
        radars: [
          {
            id: "r_sp_1",
            title: "全国田径大众达标赛 / 场地短跑公开赛报名雷达",
            category: "competition",
            keywords: ["大众田径健身达标赛", "100米公开赛", "200米场地赛", "田协等级认证"],
            why_it_matters: "短跑和马拉松完全不同！盯紧田径场地达标赛与高校/城市公开赛，拿官方电计成绩。",
            target_url: "https://www.athletics.org.cn/",
            frequency: "daily",
            enabled: true,
          },
          {
            id: "r_sp_2",
            title: "世界田联钻石联赛 & 短跑生物力学技术前沿",
            category: "industry",
            keywords: ["世界田联钻石联赛", "100米起跑技术", "最大速度维持", "短跑钉鞋测评"],
            why_it_matters: "追踪百米/200米顶尖选手起跑蹬伸、前摆折叠与步频步幅配比研究。",
            target_url: "https://worldathletics.org/",
            frequency: "daily",
            enabled: true,
          },
          {
            id: "r_sp_3",
            title: "短跑专项爆发力、超等长跳深与腘绳肌防拉伤监控",
            category: "custom",
            keywords: ["ATP-CP磷酸原训练", "行进间30米", "腘绳肌离心强化", "短跑热身"],
            why_it_matters: "短跑核心伤病是高速跑动中的腘绳肌拉伤，科学热身与完全间歇（3-5分钟）是提速前提。",
            target_url: "https://exrx.net/",
            frequency: "daily",
            enabled: true,
          },
        ],
        campaign: {
          title: "100m / 200m 短跑绝对速度与达标战役",
          category: "competition",
          target_date: addDaysIso(56),
          goal_summary: "区别于长跑堆跑量，专注起跑加速 + 最大速度神经募集 + 爆发力周期，冲击官方电计个人最好成绩（PB）。",
          current_focus: "每周 2 次高质量速度课（行进间 30m/60m，组间充分休 4-6 分钟）+ 2 次爆发力力量",
          milestones: [
            { title: "30m 加速 + 60m 电计/录像基线测验", due_date: addDaysIso(7), alert_level: "high", note: "记录起跑步数、前 30m 用时与后程掉速幅度" },
            { title: "锁定近期城市大众田径健身达标赛报名", due_date: addDaysIso(18), alert_level: "critical", note: "登录中国田协官网查询所属省市大众田径场地赛程" },
            { title: "行进间 30m 极速周期 + 150m 速度耐力达标", due_date: addDaysIso(40), alert_level: "high", note: "严守「高质量+长间歇」，绝不把短跑练成慢跑" },
            { title: "赛前 7 天减量保神经兴奋 + 正式场地赛 PB", due_date: addDaysIso(56), alert_level: "critical", note: "赛前 48 小时仅保留动态激活与 3 组 20m 轻加速" },
          ],
        },
        weeklyPlan: [
          { phase: "第 1-2 周 · 加速力学与肌腱刚度", focus: "蹲踞/站立起跑前 20-30m 驱动角 + 踝关节弹性跳", weekly_cadence: "周二加速课（6×30m 休 3-4m）· 周四力量（深蹲/硬拉/北欧挺）· 周六行进间冲刺", deliverable: "建立标准 20 分钟动态热身流程，杜绝拉伤" },
          { phase: "第 3-5 周 · 最大速度突破期", focus: "行进间 20-30m 极速（Flying Sprints）+ 跨步跳爆发力", weekly_cadence: "每周 2 次神经极速课（95%-100% 强度、长间歇）+ 2 次下肢快速力量", deliverable: "行进间 30m 极速提升 0.08-0.15 秒" },
          { phase: "第 6-8 周 · 速度耐力与巅峰减量", focus: "120m/150m 速度保持（200m/400m 核心）+ 赛前神经减量", weekly_cadence: "赛前 10 天总跑量减 40%，但保留 100% 冲刺强度与充分休息", deliverable: "场地电计测验刷新 100m/200m PB" },
        ],
        newsSeeds: [
          {
            urgency: "red_alert",
            categoryLabel: "短跑赛事",
            title: "中国田协「大众田径健身达标赛」多城开放：100m/200m/400m 均有官方电计等级认证",
            factSummary: "区别于公路马拉松，大众田径达标赛在标准 400 米塑胶跑道举办，覆盖 60m、100m、200m、400m 与跳远项目，完赛可获中国田协大众等级证书。",
            whyForYou: "你专注短跑与爆发力，这类标准场地电计赛才是真正检验你起跑与极速的主战场。",
            actionItem: "打开中国田径协会官网查看本季各省市大众田径达标赛站点，锁定最近一场报名。",
            sourceName: "中国田径协会官网",
            sourceUrl: "https://www.athletics.org.cn/",
          },
          {
            urgency: "high",
            categoryLabel: "短跑科学",
            title: "短跑提速铁律：每冲 10 米至少休息 1 分钟，别把磷酸原速度课练成有氧疲劳",
            factSummary: "世界田联教练手册强调，100m/200m 训练核心是中枢神经最大募集与 ATP-CP 供能，组间休不足 3 分钟会导致速度骤降、步态变形且极易拉伤腘绳肌。",
            whyForYou: "短跑练的是「绝对速度上限」而非汗流浃背的疲惫感，拉长组间休息反而提速更快。",
            actionItem: "下一次 60m 冲刺课严格计时组间休息 5 分钟，并加入 3 组北欧挺预防腘绳肌拉伤。",
            sourceName: "World Athletics 技术库",
            sourceUrl: "https://worldathletics.org/",
          },
        ],
        advisorSummary: "已为你精准区分至「跑步 · 短跑与爆发力专项（100m/200m/400m）」！彻底屏蔽长跑堆量杂音，挂载中国田协大众场地赛、世界田联钻石联赛与爆发力力量库，并生成高强度长间歇的短跑速度课表。",
      };

    // =========================================================================
    // 3B. 跑步 · 5K / 10公里精英赛（速度耐力专项）
    // =========================================================================
    case "running_middle":
      return {
        trackId: "running_middle",
        parentDomain: "跑步与田径",
        subFocusLabel: "中跑与 10公里精英赛（5K / 10K 竞速）",
        profession: "10K 精英赛速度耐力跑者",
        nickname: "十公里破风",
        noiseFilters: ["盲目慢摇鸡汤", "营销带货软文", "伤病玄学帖", "重复通稿"],
        resources: [
          {
            title: "中国马拉松官方平台（含 10K 路跑与田协认证赛历）",
            url: "https://www.runchina.org.cn/",
            badge: "赛事日历",
            desc: "中国田协认证 10 公里精英赛、路跑系列赛官方报名窗口与个人完赛成绩库",
          },
          {
            title: "VDOT O2 科学配速计算器（丹尼尔斯经典跑步公式）",
            url: "https://vdoto2.com/calculator/",
            badge: "配速工具",
            desc: "输入当前 5K/10K 成绩，一键算出精准 E 有氧 / T 乳酸阈值 / I 间歇 / R 重复配速",
          },
          {
            title: "中国田径协会官网（10K / 路跑大众等级标准）",
            url: "https://www.athletics.org.cn/",
            badge: "等级标准",
            desc: "查询中国田协 10 公里及中长跑大众精英一级/二级达标线与官方竞赛规程",
          },
          {
            title: "Runner's World 10K 专项训练与赛事科学",
            url: "https://www.runnersworld.com/",
            badge: "训练前沿",
            desc: "5K/10K 间歇跑（400m/1000m）、乳酸阈值节奏跑与碳板竞速鞋实战评测",
          },
        ],
        radars: [
          {
            id: "r_10k_1",
            title: "全国 10公里精英赛 / 5K 城市路跑标牌赛报名窗口雷达",
            category: "competition",
            keywords: ["10公里精英赛", "十公里路跑", "中国田协10K", "5公里精英赛"],
            why_it_matters: "精准锁定上海/北京/深圳/成都等地高规格 10K 精英赛报名与直通达标通道，不和全马混推。",
            target_url: "https://www.runchina.org.cn/",
            frequency: "daily",
            enabled: true,
          },
          {
            id: "r_10k_2",
            title: "VO2max 最大摄氧量间歇跑 & 乳酸阈值（T配速）训练动态",
            category: "custom",
            keywords: ["10K间歇跑", "乳酸阈值节奏跑", "VDOT配速", "10公里破40"],
            why_it_matters: "10 公里竞速成败 80% 取决于最大摄氧量与抗乳酸能力，紧盯科学课表与配速区间。",
            target_url: "https://vdoto2.com/calculator/",
            frequency: "daily",
            enabled: true,
          },
          {
            id: "r_10k_3",
            title: "竞速路跑新闻、碳板跑鞋实测与场地测验资讯",
            category: "industry",
            keywords: ["10K世界纪录", "路跑碳板测评", "中国田协路跑", "心率漂移"],
            why_it_matters: "只筛选真正影响比赛成绩的跑鞋中底反馈、配速策略与国内外路跑要闻。",
            target_url: "https://www.runnersworld.com/",
            frequency: "daily",
            enabled: true,
          },
        ],
        campaign: {
          title: "10 公里精英赛 PB 突破战役",
          category: "competition",
          target_date: addDaysIso(56),
          goal_summary: "用 8 周「有氧底盘 + T 配速乳酸阈值 + I 配速 1000m 间歇」金字塔训练，锁定 10K 精英赛大幅刷新 PB。",
          current_focus: "每周 1 次 T 配速节奏跑（20分钟）+ 1 次 1000m 场地间歇 + 3 次轻松有氧",
          milestones: [
            { title: "5K 场地全力测验 + VDOT 算出专属五区配速", due_date: addDaysIso(7), alert_level: "high", note: "访问 vdoto2.com 输入 5K 成绩校准 E/T/I 配速" },
            { title: "锁定目标城市 10 公里精英赛官方报名与体检报告", due_date: addDaysIso(16), alert_level: "critical", note: "登录中国马拉松官方平台确认田协认证赛历" },
            { title: "完成 6×1000m 目标配速间歇课（组间慢跑 200m）", due_date: addDaysIso(38), alert_level: "high", note: "验证 10K 目标配速下的心率稳定性与经济性" },
            { title: "赛前 7 天减量保锐度 + 10K 精英赛正赛破 PB", due_date: addDaysIso(56), alert_level: "critical", note: "采用负分段策略：前 3K 压住配速，后 3K 提频冲刺" },
          ],
        },
        weeklyPlan: [
          { phase: "第 1-2 周 · 有氧经济性与基线", focus: "80% E 轻松跑建立毛细血管密度 + 跑姿大步频（180spm）", weekly_cadence: "周跑量 35-45km · 含 1 次 4×1km 门槛跑 + 6×100m 加速跑", deliverable: "用 VDOT 锁定 10K 目标配速区间" },
          { phase: "第 3-5 周 · 乳酸阈值（T）与间歇（I）叠加", focus: "提升乳酸清除速率 + VO2max 专项耐受", weekly_cadence: "周二 5×1000m（I配速）· 周四 20m 连续 T 节奏跑 · 周日 14km 稳态长距离", deliverable: "1000m 间歇配速稳快于目标 10K 配速 8-12 秒" },
          { phase: "第 6-8 周 · 赛事专项配速与减量巅峰", focus: "3×2000m 目标 10K 赛速巡航 + 赛前 7 天减量 35%", weekly_cadence: "赛前周仅保留 1 次短节奏唤醒，严防最后一周过度训练", deliverable: "10 公里精英赛稳步跑出负分段 PB" },
        ],
        newsSeeds: [
          {
            urgency: "red_alert",
            categoryLabel: "10K 赛事",
            title: "多城「10公里精英赛」陆续开闸：中国田协认证 10K 路跑已纳入官方成绩排名",
            factSummary: "10 公里精英赛因赛道平直、门槛适中且竞技氛围极强，成为检验中长跑速度耐力的黄金标尺，田协认证赛事成绩同步入库中国马拉松平台。",
            whyForYou: "你聚焦 10K 速度耐力而非纯长距离堆量，锁定平直赛道 10K 精英赛最容易跑出含金量极高的 PB。",
            actionItem: "前往中国马拉松官方平台筛选「10公里/路跑」近期赛历，并提前准备心电图/完赛证明。",
            sourceName: "中国马拉松官方平台",
            sourceUrl: "https://www.runchina.org.cn/",
          },
          {
            urgency: "high",
            categoryLabel: "配速科学",
            title: "10K 破 40 / 破 45 核心课表：别天天跑混氧，「80% 轻松跑 + 20% 阈值/间歇」才出成绩",
            factSummary: "丹尼尔斯 VDOT 体系证实，10K 跑者最大误区是每次训练都跑得“有点喘又不极限”；把轻松跑放慢、把周二间歇和周四阈值跑足，6 周即可见显著提速。",
            whyForYou: "精准分区训练既能大幅拉高最大摄氧量，又避免胫骨骨膜炎与过度疲劳。",
            actionItem: "打开 VDOT 配速计算器输入你最近的 5K 成绩，把专属 E/T/I 配速记到你的战役备注。",
            sourceName: "VDOT O2 科学计算器",
            sourceUrl: "https://vdoto2.com/calculator/",
          },
        ],
        advisorSummary: "已为你精准切入「跑步 · 5K / 10公里精英赛（速度耐力专项）」！挂载中国马拉松官方赛事日历、VDOT 科学配速计算器、田协等级标准与 Runner's World，并制定 8 周 T阈值+I间歇破 PB 计划。",
      };

    // =========================================================================
    // 3C. 跑步 · 长跑与马拉松耐力专项（半马 21.1km / 全马 42.195km）
    // =========================================================================
    case "running_marathon":
      return {
        trackId: "running_marathon",
        parentDomain: "跑步与田径",
        subFocusLabel: "长跑与马拉松（半马 / 全马耐力）",
        profession: "马拉松长跑耐力跑者",
        nickname: "42K 巡航者",
        noiseFilters: ["伪科学伤膝焦虑", "杂牌装备软文", "盲目全速死磕", "重复通稿"],
        resources: [
          {
            title: "中国马拉松官方信息平台（全国金标/认证赛事总库）",
            url: "https://www.runchina.org.cn/",
            badge: "赛事官网",
            desc: "北马/上马/厦马/锡马/汉马等田协 A1 类赛事日历、报名抽签入口与官方PB证书查询",
          },
          {
            title: "VDOT O2 马拉松 M 配速与完赛预测计算器",
            url: "https://vdoto2.com/calculator/",
            badge: "配速工具",
            desc: "科学换算全马/半马目标 M 配速、LSD 长距离 E 配速与等价成绩预测",
          },
          {
            title: "World Athletics 全球标牌马拉松赛历与纪录",
            url: "https://worldathletics.org/",
            badge: "国际标牌",
            desc: "世界大满贯（波马/柏林/芝加哥/东京等）与白金标/金标马拉松达标成绩与动态",
          },
          {
            title: "Runner's World 马拉松补给、减量与防撞墙指南",
            url: "https://www.runnersworld.com/",
            badge: "耐力科学",
            desc: "30公里防撞墙糖原补给策略（每小时 60g 碳水）、16 周跑量周期与赛后恢复",
          },
        ],
        radars: [
          {
            id: "r_mara_1",
            title: "全国 A1 类金标马拉松（北马/上马/厦马/锡马等）抽签报名雷达",
            category: "competition",
            keywords: ["马拉松报名", "半程马拉松抽签", "田协A1赛事", "直通成绩标准"],
            why_it_matters: "头部金标赛事报名窗口常仅开 3-7 天，提前预警绝不错过抽签与直通资格。",
            target_url: "https://www.runchina.org.cn/",
            frequency: "daily",
            enabled: true,
          },
          {
            id: "r_mara_2",
            title: "马拉松有氧长距离 LSD、M 配速巡航与防撞墙补给专题",
            category: "custom",
            keywords: ["马拉松LSD", "30公里撞墙", "能量胶补给策略", "赛前碳水负荷"],
            why_it_matters: "全马 32 公里后才真正开始，科学补糖、补钠与稳态 M 配速直接决定后半程掉不掉速。",
            target_url: "https://vdoto2.com/calculator/",
            frequency: "daily",
            enabled: true,
          },
          {
            id: "r_mara_3",
            title: "国内外重大马拉松赛事新闻与长距离缓震/竞速装备动态",
            category: "industry",
            keywords: ["世界大满贯马拉松", "中国马拉松纪录", "长跑防伤病", "竞速碳板"],
            why_it_matters: "滤除营销号水文，只抓对备赛有实质参考价值的赛事政策、气象应对与科学恢复。",
            target_url: "https://worldathletics.org/",
            frequency: "daily",
            enabled: true,
          },
        ],
        campaign: {
          title: "半马 / 全程马拉松科学完赛与 PB 战役",
          category: "competition",
          target_date: addDaysIso(84),
          goal_summary: "用 12 周有氧跑量递增 + 阶梯 LSD + 赛中能量胶演练，告别 30 公里撞墙，稳稳拿下目标完赛成绩。",
          current_focus: "遵循周跑量增幅 ≤10% 原则，每周日稳态完成 1 次长距离 LSD 并演练补给",
          milestones: [
            { title: "锁定目标 A1 类马拉松赛事报名抽签与体检心电图", due_date: addDaysIso(14), alert_level: "critical", note: "前往 runchina.org.cn 核对报名起止与直通门槛" },
            { title: "有氧底座达标：连续 3 周稳定周跑量 + 首场 22km LSD", due_date: addDaysIso(42), alert_level: "high", note: "全程压住有氧心率（Z2），练习每 35 分钟吃 1 支能量胶" },
            { title: "巅峰期 30km-32km 仿真演练（含后 8km M 配速巡航）", due_date: addDaysIso(63), alert_level: "high", note: "穿上正式比赛鞋服与腰包实测是否磨脚/磨腋下" },
            { title: "赛前 2 周 Taper 减量 + 碳水负荷 + 正赛稳态完赛", due_date: addDaysIso(84), alert_level: "critical", note: "赛前 3 天增加碳水比例，比赛前 5K 严禁跟跑超速" },
          ],
        },
        weeklyPlan: [
          { phase: "第 1-4 周 · 有氧底座与肌腱适应", focus: "Z2 轻松有氧为主，逐步拉升周跑量（每 4 周安排 1 次减量恢复周）", weekly_cadence: "周跑量 40-55km · 周中 3 次轻松跑 + 周末 16-20km LSD + 2 次核心臀腿稳态力量", deliverable: "同配速下有氧心率下降 4-6 bpm" },
          { phase: "第 5-9 周 · 马拉松专项 M 配速与长距离巅峰", focus: "周末 LSD 渐进至 28-32km，末端穿插 M 配速模拟后半程疲劳巡航", weekly_cadence: "周中 1 次中长距离稳态跑（12-16km）+ 周末大课实地测试能量胶与盐丸", deliverable: "完成至少 2 次 ≥28km 无抽筋长距离演练" },
          { phase: "第 10-12 周 · Taper 减量蓄能与赛周执行", focus: "跑量阶梯下调至 75% → 55% → 35%，充分修复微损伤并蓄满肌糖原", weekly_cadence: "保留短距离 M 配速唤醒体感，赛前 72 小时充足睡眠 + 碳水负荷", deliverable: "正赛稳控配速，后半程稳超大批撞墙跑者" },
        ],
        newsSeeds: [
          {
            urgency: "red_alert",
            categoryLabel: "马拉松赛事",
            title: "春季/秋季金标马拉松报名窗口密集开启：田协 A1 认证赛成绩方可计入大众等级与直通",
            factSummary: "中国马拉松官方平台明确，唯有中国田协 A1 类认证赛事的净计时成绩才可进入官方系统、申领大众精英级证书并作为北马/上马/锡马直通依据。",
            whyForYou: "你专注半马/全马长跑耐力，报名前先查 A1 认证状态，跑出来的每一场 PB 都能直接解锁头部赛事直通资格。",
            actionItem: "点开中国马拉松官方信息平台，把未来 3 个月心仪的 2 场 A1 认证赛事加入日历预警。",
            sourceName: "中国马拉松官方平台",
            sourceUrl: "https://www.runchina.org.cn/",
          },
          {
            urgency: "high",
            categoryLabel: "防撞墙科学",
            title: "全马 32 公里撞墙根因：不是腿没劲，而是开局前 5K 快了 10 秒 + 补糖晚了 30 分钟",
            factSummary: "耐力生理学研究表明，马拉松前 5 公里每快 10 秒/公里，后半程糖原耗竭将提前 25 分钟；从第 5-7 公里起每 30-40 分钟补给 1 支 25-30g 碳水能量胶可大幅稳住后程配速。",
            whyForYou: "把补给当作训练课的一部分在 24km+ LSD 中提前演练，正赛才能避免肠胃不适与抽筋。",
            actionItem: "用 VDOT 计算器锁定你的目标 M 配速，在本周末 LSD 第 35 分钟实测 1 支能量胶+温水吞服。",
            sourceName: "VDOT 配速实验室",
            sourceUrl: "https://vdoto2.com/calculator/",
          },
        ],
        advisorSummary: "已为你精准切入「跑步 · 长跑与马拉松耐力专项（半马/全马）」！挂载中国马拉松 A1 赛事总库、VDOT 配速器、世界田联标牌赛历与耐力补给指南，并生成 12 周防撞墙科学周期计划。",
      };

    // =========================================================================
    // 4. 公考（国考 / 省考 / 选调）
    // =========================================================================
    case "kaogong":
      return {
        trackId: "kaogong",
        parentDomain: "公考上岸",
        subFocusLabel: "国考 / 省考（行测提速 + 申论时政）",
        profession: "公考上岸备战官",
        nickname: "申论破题手",
        noiseFilters: ["天价协议班软文", "焦虑标题党", "无效碎片新闻"],
        resources: [
          { title: "国家公务员局官网", url: "http://www.scs.gov.cn/", badge: "国考官网", desc: "中央机关及其直属机构公务员招录公告、职位表与调剂唯一官网" },
          { title: "人民网 · 观点评论（申论大作文金句源）", url: "http://opinion.people.com.cn/", badge: "申论语料", desc: "每日权威时政评论、民生治理视角与可直接引用的标准规范表达" },
          { title: "中国政府网 · 政策文件库", url: "https://www.gov.cn/", badge: "政策权威", desc: "国务院最新民生、产业、乡村振兴与基层治理一手法规文件" },
        ],
        radars: [
          {
            id: "r_kg_1",
            title: "国考/省考招录公告、职位表与补录调剂死盯雷达",
            category: "exam",
            keywords: ["公务员招录公告", "省考报名", "岗位竞争比", "补录调剂"],
            why_it_matters: "选岗窗口极短，早 1 天比对专业限制与基层要求，进面概率倍增。",
            target_url: "http://www.scs.gov.cn/",
            frequency: "daily",
            enabled: true,
          },
          {
            id: "r_kg_2",
            title: "人民网时政评论 & 申论大作文权威论据日更",
            category: "policy",
            keywords: ["基层治理", "新质生产力", "乡村振兴", "人民日报评论"],
            why_it_matters: "把长篇时政提炼成 3 条能直接写进申论对策与大作文的规范表述。",
            target_url: "http://opinion.people.com.cn/",
            frequency: "daily",
            enabled: true,
          },
        ],
        campaign: {
          title: "公考笔面试全周期上岸战役",
          category: "exam",
          target_date: addDaysIso(75),
          goal_summary: "行测狠抓资料/判断/言语三大提分板块，申论每日积累规范词与人民网时政框架。",
          current_focus: "每日 20 道资料分析速算（18分钟内）+ 1 篇申论小题踩点精批",
          milestones: [
            { title: "招录公告发布与岗位三筛锁定", due_date: addDaysIso(15), alert_level: "critical", note: "登录官网核对专业代码、学历与历年进面最低分" },
            { title: "报名缴费确认与考区锁定", due_date: addDaysIso(25), alert_level: "critical", note: "务必完成缴费，逾期视作自动放弃" },
            { title: "行测 120m + 申论 150m 限时套卷 15 套达标", due_date: addDaysIso(58), alert_level: "high", note: "固化个人做题顺序与涂卡节奏" },
            { title: "准考证打印 + 近 3 个月高频时政押题复盘", due_date: addDaysIso(71), alert_level: "critical", note: "梳理 6 大民生/发展主题万能大作文分论点" },
          ],
        },
        weeklyPlan: [
          { phase: "第 1-4 周 · 三大模块提速", focus: "资料分析速算 + 判断推理图推规律 + 言语抓中心", weekly_cadence: "每日分模块刷题 100 道 + 1 篇人民网评论摘录", deliverable: "资料/判断正确率双双突破 85%" },
          { phase: "第 5-8 周 · 申论小题踩点与套卷卡表", focus: "申论概括/对策题材料忠实度 + 行测整卷取舍", weekly_cadence: "每周 3 套完整行测申论真题严格卡表", deliverable: "行测稳定 70+，申论小题不丢材料原词" },
          { phase: "第 9-11 周 · 时政闭环与模考", focus: "近半年中央会议关键词 + 错题回炉", weekly_cadence: "全真卡表 + 错题复盘，保持笔感", deliverable: "形成稳定考场策略与防超时预案" },
        ],
        newsSeeds: [
          {
            urgency: "high",
            categoryLabel: "申论时政",
            title: "申论高频命题锚点：基层减负、新质生产力与银发经济治理案例",
            factSummary: "人民网近期系列评论围绕「科技赋能基层治理」与「一老一小民生服务」展开，提供大量规范对策表述与典型地方样本。",
            whyForYou: "申论 70% 分值来自规范概括与务实对策，每天 3 分钟读懂 1 个治理模型，考场落笔立现行政思维。",
            actionItem: "点击人民网观点频道精读 1 篇今日评论，提炼 3 个规范动宾短语记入复盘本。",
            sourceName: "人民网观点频道",
            sourceUrl: "http://opinion.people.com.cn/",
          },
        ],
        advisorSummary: "已为你挂载国家公务员局、人民网评论与中国政府网政策库 3 大权威公考直达站点，并配置行测+申论 11 周提速上岸计划。",
      };

    // =========================================================================
    // 5. AI 黑客松 / 独立开发 / 技术竞赛
    // =========================================================================
    case "hackathon_ai": {
      const isPayathon = /payathon|支付宝/i.test(rawText);
      return {
        trackId: "hackathon_ai",
        parentDomain: "科技与赛事",
        subFocusLabel: isPayathon ? "PAYATHON 2026 · AI 连续订阅冲奖" : "AI 独立开发与黑客松冲奖",
        profession: "AI 独立开发者 / 参赛极客",
        nickname: "夺金极客",
        noiseFilters: ["震惊体AI营销号", "套壳焦虑帖", "纯概念吹水通稿"],
        resources: [
          { title: "GitHub Trending（每日高星开源神器）", url: "https://github.com/trending", badge: "开源前线", desc: "第一时间发现可复用的开源 Agent 框架、UI 组件与轻量工具" },
          { title: "Hugging Face Daily Papers", url: "https://huggingface.co/papers", badge: "AI 前沿", desc: "每日精选高影响力大模型与 Agent 开源论文及权重代码" },
          { title: "支付宝开放平台（Token Pay / 商业化文档）", url: "https://open.alipay.com/", badge: "支付文档", desc: "周期扣款、签约回调与开发者接入官方规范文档" },
          { title: "Next.js 官方文档", url: "https://nextjs.org/docs", badge: "技术文档", desc: "App Router、Server Actions 与生产级全栈最佳实践" },
        ],
        radars: [
          {
            id: "r_dev_1",
            title: isPayathon ? "PAYATHON 官方规则、榜单与赛道热度雷达" : "GitHub 高星开源工具与大模型实战降本雷达",
            category: "competition",
            keywords: isPayathon ? ["PAYATHON 2026", "Token Pay", "赛道评审标准", "获奖案例"] : ["GitHub Trending", "Agent框架", "LLM API降价", "开源组件"],
            why_it_matters: "第一时间拿到能直接提效、降算力成本或拉高评委打分的一手动态。",
            target_url: isPayathon ? "https://open.alipay.com/" : "https://github.com/trending",
            frequency: "hourly",
            enabled: true,
          },
          {
            id: "r_dev_2",
            title: "AI 订阅产品变现拆解与出海 SaaS 真实增长案例",
            category: "industry",
            keywords: ["AI订阅变现", "独立开发MRR", "冷启动拉新", "留存设计"],
            why_it_matters: "避开自嗨做工具，只看真实跑通付费闭环和口碑传播的产品案例。",
            target_url: "https://huggingface.co/papers",
            frequency: "daily",
            enabled: true,
          },
        ],
        campaign: {
          title: isPayathon ? "PAYATHON 2026 冲奖战役" : "AI 商业化产品 30 天上线变现战役",
          category: "competition",
          target_date: isPayathon ? "2026-12-09" : addDaysIso(30),
          goal_summary: isPayathon
            ? "打通真支付连续订阅闭环 + 极致视觉质感 + 高质量演示视频与冷启动拉新。"
            : "30 天完成 MVP 上线、支付闭环验证与首批 50 位真实种子付费用户获取。",
          current_focus: "打磨核心 AI 闭环体验 + 透明 Token 账本与真实转化路径",
          milestones: isPayathon
            ? [
                { title: "赛道报名占坑与作品建档", due_date: "2026-12-01", alert_level: "critical", note: "完成支付宝实人认证与官方赛道登记" },
                { title: "全栈 MVP 上线与 Token Pay 闭环实测", due_date: "2026-12-04", alert_level: "critical", note: "验证签约、首扣、周期续费与一键解约全流程" },
                { title: "社区冷启动发布与真实用户试用反馈", due_date: "2026-12-07", alert_level: "high", note: "收集真实用户评价与体验建议迭代打磨" },
                { title: "终版作品、90 秒演示视频与体验链接提报", due_date: "2026-12-09", alert_level: "critical", note: "提前 6 小时自检公网可达性与零报错" },
              ]
            : [
                { title: "核心场景痛点验证与原型定稿", due_date: addDaysIso(5), alert_level: "high", note: "1 分钟内让用户感知产品不可替代价值" },
                { title: "全栈可运行版上线 + 支付闭环跑通", due_date: addDaysIso(15), alert_level: "critical", note: "接入透明计费与自动续订机制" },
                { title: "首批种子用户冷启动与留存优化", due_date: addDaysIso(25), alert_level: "high", note: "跟踪首日激活与第 7 日留存" },
                { title: "公开发布与首月商业化复盘", due_date: addDaysIso(30), alert_level: "critical", note: "沉淀增长飞轮与下一代迭代路线" },
              ],
        },
        weeklyPlan: [
          { phase: "第 1 周 · 核心闭环", focus: "打通核心 AI 推理 + 真实数据持久化 + 关键支付流", weekly_cadence: "每日 1 个可演示里程碑，拒绝过度设计", deliverable: "可端到端跑通的公网预览版" },
          { phase: "第 2 周 · 质感与验证", focus: "极致视觉打磨 + 自动化冒烟测试 + 真实用户试跑", weekly_cadence: "每日修掉 Top 3 体验摩擦点", deliverable: "零报错高质感发布版 + 90s 演示视频" },
        ],
        newsSeeds: [
          {
            urgency: "high",
            categoryLabel: "开源前线",
            title: "GitHub Trending 本周焦点：轻量化本地/混合 AI Agent 编排工具热度飙升",
            factSummary: "开发者社区正从重型框架转向「零配置内置引擎 + 可插拔 OpenAI 兼容多模型路由」架构，大幅降低用户首次上手门槛。",
            whyForYou: "这与你打造「开箱即用 + 可自由切换大模型」的 AI 订阅产品理念完全同频。",
            actionItem: "打开 GitHub Trending 浏览今日 AI 榜 Top 5，提炼 1 个可复用的交互或架构细节。",
            sourceName: "GitHub Trending",
            sourceUrl: "https://github.com/trending",
          },
        ],
        advisorSummary: "已切入「AI 独立开发与黑客松」模式，挂载 GitHub Trending、Hugging Face Papers、支付宝开放平台与 Next.js 官方文档。",
      };
    }

    // =========================================================================
    // 6. 跨境电商 / 求职 / 通用高成长探索者
    // =========================================================================
    case "ecommerce":
      return {
        trackId: "ecommerce",
        parentDomain: "商业运营",
        subFocusLabel: "跨境电商选品与平台合规",
        profession: "跨境电商选品/运营专家",
        nickname: "爆品捕手",
        noiseFilters: ["割韭菜选品课", "虚假月入百万软文", "重复通稿"],
        resources: [
          { title: "Amazon Seller Central 官方卖家中心", url: "https://sellercentral.amazon.com/", badge: "平台官网", desc: "亚马逊政策公告、FBA 费率更新与合规审核官方入口" },
          { title: "TikTok Shop Academy 官方学院", url: "https://seller.tiktokglobalshop.com/", badge: "官方规则", desc: "TikTok Shop 美区/英区/东南亚热销类目政策与直播转化指南" },
          { title: "雨果跨境（一线关税/物流/平台新规）", url: "https://www.cifnews.com/", badge: "行业前线", desc: "每日跨境平台费率调整、海运运价与海外消费趋势快报" },
        ],
        radars: [
          {
            id: "r_ec_1",
            title: "TikTok Shop / Amazon 细分爆品与差评痛点雷达",
            category: "industry",
            keywords: ["TikTok Shop爆款", "Amazon类目趋势", "差评改造机会"],
            why_it_matters: "比同行早 7 天发现刚起势的细分单品和微创新溢价点。",
            target_url: "https://www.cifnews.com/",
            frequency: "daily",
            enabled: true,
          },
          {
            id: "r_ec_2",
            title: "平台合规新规、关税政策与 FBA 费用预警雷达",
            category: "policy",
            keywords: ["亚马逊FBA费用", "跨境关税", "合规认证", "海运运费"],
            why_it_matters: "提前 14 天规避违规下架与运费暴涨吞噬净利润。",
            target_url: "https://sellercentral.amazon.com/",
            frequency: "daily",
            enabled: true,
          },
        ],
        campaign: {
          title: "跨境细分爆品 45 天上架冷启动战役",
          category: "project",
          target_date: addDaysIso(45),
          goal_summary: "用差评分析定差异化卖点，守住合规与毛利红线，45 天跑出首批自然单。",
          current_focus: "每天拆解 3 条竞品 1-3 星差评 + 核对头程物流与合规认证",
          milestones: [
            { title: "细分利基选品锁定与专利/合规排查", due_date: addDaysIso(10), alert_level: "critical", note: "排查外观专利与目标国认证要求" },
            { title: "样品微创新定版与首批头程发货", due_date: addDaysIso(24), alert_level: "high", note: "精算 FBA 尺寸分段避开超标附加费" },
            { title: "Listing 视觉上线与首批达人/广告测款", due_date: addDaysIso(38), alert_level: "high", note: "紧盯点击率 CTR 与转化率 CVR" },
            { title: "45 天单品毛利与复购数据复盘", due_date: addDaysIso(45), alert_level: "critical", note: "决定放量补货或快速迭代下一 SKU" },
          ],
        },
        weeklyPlan: [
          { phase: "第 1-2 周 · 选品与合规排雷", focus: "锁定高复购低退货类目 + 专利和合规自检", weekly_cadence: "每日分析 5 个上升榜 ASIN 与 TikTok 短视频钩子", deliverable: "3 个候选 SKU 毛利测算表" },
          { phase: "第 3-6 周 · 供应链与冷启动", focus: "样品优化 + 达人建联 + 精准广告词收口", weekly_cadence: "每周复盘 ACOS 与自然排位爬坡", deliverable: "跑通正现金流核心单品" },
        ],
        newsSeeds: [
          {
            urgency: "high",
            categoryLabel: "跨境前线",
            title: "欧美精细化家居/宠物类目差评突围：轻量合规微创新成高毛利密码",
            factSummary: "TikTok Shop 与亚马逊最新类目报告显示，解决「易清洗、低噪音、模块化替换」等单一差评痛点的新品转化率普遍高出均线 35%。",
            whyForYou: "与其卷低价红海，不如紧盯海外消费者 2-3 星差评做精准微改造。",
            actionItem: "打开雨果跨境核对本周类目合规变动，并摘录 3 条目标类目高频差评。",
            sourceName: "雨果跨境",
            sourceUrl: "https://www.cifnews.com/",
          },
        ],
        advisorSummary: "已切入「跨境电商选品与合规」模式，挂载 Amazon Seller Central、TikTok Shop Academy 与雨果跨境 3 大官方前线入口。",
      };

    case "career_job":
      return {
        trackId: "career_job",
        parentDomain: "求职跃迁",
        subFocusLabel: "校招 / 社招大厂 Offer 冲刺",
        profession: "高薪 Offer 求职冲刺官",
        nickname: "Offer 猎手",
        noiseFilters: ["贩卖失业焦虑帖", "伪内推引流贴", "过期招聘信息"],
        resources: [
          { title: "牛客网（实时校招日程与真实面经）", url: "https://www.nowcoder.com/", badge: "面经日程", desc: "互联网/硬件/金融实时校招补录进度、笔试真题与最新面经" },
          { title: "LeetCode Hot 100（高频手撕算法清单）", url: "https://leetcode.cn/studyplan/top-100-liked/", badge: "算法必刷", desc: "技术岗面试命中率最高的 100 道核心算法题" },
          { title: "国家大学生就业服务平台（24365 官网）", url: "https://www.ncss.cn/", badge: "官方招聘", desc: "教育部直属全国高校毕业生官方招聘与央国企岗位汇集" },
        ],
        radars: [
          {
            id: "r_job_1",
            title: "目标岗位最新开放 HC、内推与笔试节点雷达",
            category: "job",
            keywords: ["校招补录", "社招急招HC", "大厂内推", "笔试通知"],
            why_it_matters: "抢占岗位发布前 48 小时首筛黄金期，简历回复率高出 3 倍。",
            target_url: "https://www.nowcoder.com/",
            frequency: "daily",
            enabled: true,
          },
          {
            id: "r_job_2",
            title: "近 30 天真实一二面高频拷打题与简历避坑雷达",
            category: "job",
            keywords: ["最新面经", "项目深挖", "系统设计", "薪资谈薪"],
            why_it_matters: "用当季真题倒推复习重点，每次面试结束后立刻复盘补齐盲区。",
            target_url: "https://leetcode.cn/studyplan/top-100-liked/",
            frequency: "daily",
            enabled: true,
          },
        ],
        campaign: {
          title: "高薪 Offer 斩获攻坚战",
          category: "job",
          target_date: addDaysIso(42),
          goal_summary: "用数据量化简历 + 每日高频面经押题 + 抢占首筛 HC，6 周稳拿理想 Offer。",
          current_focus: "精修 2 个硬核项目 STAR 话术 + 每日 2 道高频面试真题复盘",
          milestones: [
            { title: "一页纸核心简历量化定稿 + 作品集链接上线", due_date: addDaysIso(5), alert_level: "critical", note: "每条经历用「动作 + 量化指标」重写" },
            { title: "首批 20 个核心目标岗位内推投递完成", due_date: addDaysIso(14), alert_level: "high", note: "优先抢占新开 HC，建立投递状态表" },
            { title: "高频专业面 + 项目深挖 5 轮模拟通关", due_date: addDaysIso(28), alert_level: "high", note: "把每次面试卡壳写进复盘本当天消灭" },
            { title: "终面谈薪与多 Offer 决策定案", due_date: addDaysIso(40), alert_level: "critical", note: "对比总包结构、团队业务增长与个人上限" },
          ],
        },
        weeklyPlan: [
          { phase: "第 1 周 · 弹药定版", focus: "简历去水量化 + 2 个主攻项目架构与取舍话术", weekly_cadence: "每天模拟 3 个追问 + 精投 5 个高匹配岗位", deliverable: "高转化率终版简历" },
          { phase: "第 2-4 周 · 密集面经闭环", focus: "高频题库 + 每场面试录音复盘补漏洞", weekly_cadence: "面完 2 小时内必复盘并更新问答库", deliverable: "拿到首批二面/终面直通票" },
          { phase: "第 5-6 周 · 终面谈薪收官", focus: "业务视角表达 + 薪资谈判底牌整理", weekly_cadence: "用已获意向书拉高理想岗位谈薪筹码", deliverable: "签下高匹配度心仪 Offer" },
        ],
        newsSeeds: [
          {
            urgency: "high",
            categoryLabel: "求职风向",
            title: "技术与产品岗面试新变化：重「真实项目取舍权衡」，轻死记八股文",
            factSummary: "牛客网近 30 天大厂面经统计显示，超过 75% 的面试官会围绕你简历中最核心的 1 个项目连续深挖 4 层（为什么选这个方案、瓶颈在哪、上线数据如何）。",
            whyForYou: "提前准备每个项目的「背景-瓶颈-方案对比-量化结果」四联答，面试通过率立竿见影。",
            actionItem: "打开牛客网检索你目标岗近 7 天最新 3 篇面经，勾出自己尚未准备好的 2 个高频追问。",
            sourceName: "牛客网面经库",
            sourceUrl: "https://www.nowcoder.com/",
          },
        ],
        advisorSummary: "已切入「求职 Offer 攻坚」模式，挂载牛客网、LeetCode Hot 100 与国家 24365 就业官网。",
      };

    // =========================================================================
    // 8. 服装搭配与日常审美（100% 专属穿搭体系，零无关科技链接！）
    // =========================================================================
    case "fashion":
      return {
        trackId: "fashion",
        parentDomain: "生活美学",
        subFocusLabel: "服装搭配与日常审美",
        profession: "个人衣品与造型进阶者",
        nickname: "衣品造型官",
        noiseFilters: ["滤镜精修买家秀", "99元平替大牌带货", "制造身材焦虑软文", "无成分表杂牌"],
        resources: [
          {
            title: "国家标准全文公开系统（GB 18401 / 羽绒新国标）",
            url: "https://openstd.samr.gov.cn/",
            badge: "国标鉴真",
            desc: "查询贴身衣物 A/B/C 安全级别与 GB/T 14272 羽绒服绒子含量国标原文",
            region: "domestic",
          },
          {
            title: "知乎高赞穿搭与面料版型专栏",
            url: "https://www.zhihu.com/search?type=content&q=%E7%A9%BF%E6%90%AD+%E7%89%88%E5%9E%8B+%E9%9D%A2%E6%96%99+%E8%83%B6%E5%9B%8A%E8%A1%A3%E6%A9%B1",
            badge: "知乎干货",
            desc: "聚焦身材比例、版型肩线、天然面料与低成本胶囊衣橱长文拆解",
            region: "domestic",
          },
          {
            title: "Pinterest Outfit Lookbook（全球色系与剪裁灵感库）",
            url: "https://www.pinterest.com/search/pins/?q=minimalist+smart+casual+outfit",
            badge: "海外图库",
            desc: "按季节/色系/身形关键词直接检索全球实拍街拍与经典配色方案",
            region: "global",
          },
          {
            title: "Vogue Runway / GQ Style（季度剪裁与风格档案）",
            url: "https://www.gq.com/style",
            badge: "国际审美",
            desc: "海外一线男装/女装剪裁比例、材质叠穿与长青经典风格深度图谱",
            region: "global",
          },
        ],
        radars: [
          {
            id: "r_fash_1",
            title: "同体型实穿测评与高口碑版型雷达",
            category: "custom",
            keywords: ["版型剪裁", "身材比例", "胶囊衣橱", "平价质感基础款"],
            why_it_matters: "自动过滤精修滤镜软广，只抓真实身形动态试穿与高复穿率单品。",
            target_url: "https://www.zhihu.com/search?type=content&q=%E7%A9%BF%E6%90%AD+%E7%89%88%E5%9E%8B",
            frequency: "daily",
            enabled: true,
          },
          {
            id: "r_fash_2",
            title: "面料成分鉴真、克重标准与洗护避坑雷达",
            category: "industry",
            keywords: ["精梳棉克重", "羊毛大衣成分", "羽绒绒子含量", "GB18401"],
            why_it_matters: "买前看清成分表与国标线，彻底告别起球、缩水、透肉和虚标溢价。",
            target_url: "https://openstd.samr.gov.cn/",
            frequency: "daily",
            enabled: true,
          },
          {
            id: "r_fash_3",
            title: "Pinterest / YouTube 极简与四季配色灵感",
            category: "custom",
            keywords: ["capsule wardrobe", "color palette", "smart casual", "layering"],
            why_it_matters: "直接对接海外原版极简/知识分子/Clean Fit 审美，审美提升快人一步。",
            target_url: "https://www.pinterest.com/search/pins/?q=capsule+wardrobe+outfit",
            frequency: "daily",
            enabled: true,
          },
        ],
        campaign: {
          title: "30 天日常衣品与胶囊衣橱升级计划",
          category: "project",
          target_date: addDaysIso(30),
          goal_summary: "通过身形量体、三色配色与面料鉴真，搭建 15 件高复用胶囊衣橱并形成稳定个人风格。",
          current_focus: "完成精准肩宽/胸围/裤长量体，梳理出衣柜里 3 套最合身模板",
          milestones: [
            { title: "完成精准三围/肩宽/内长量体与旧衣断舍离", due_date: addDaysIso(5), alert_level: "critical", note: "记录自己最合身 1 件上衣和 1 条裤子的平铺厘米数" },
            { title: "锁定个人主色盘（3 中性基底 + 1 点缀色）与灵感板", due_date: addDaysIso(14), alert_level: "high", note: "在 Pinterest / 小红书建 20 张同体型实穿参考图集" },
            { title: "用 3 下装 × 5 上衣跑通 15 套通勤/周末实穿闭环", due_date: addDaysIso(28), alert_level: "high", note: "每天出门拍照 10 秒复盘比例与鞋包呼应" },
          ],
        },
        weeklyPlan: [
          { phase: "第 1 周 · 身形与衣柜诊断", focus: "精准量体 + 找出身材优势与版型雷区", weekly_cadence: "记录平铺尺码表，整理衣柜剔除不合身/起球单品", deliverable: "个人专属平铺尺码卡 + 缺失基础款清单" },
          { phase: "第 2-3 周 · 面料与三色实战", focus: "高克重精梳棉/垂坠裤装 + 70/20/10 配色法则", weekly_cadence: "每周只试穿/验证 2 组核心廓形组合，看自然光全身照", deliverable: "稳定跑通 10-15 套日常零纠结穿搭公式" },
          { phase: "第 4 周 · 质感细节与配饰收口", focus: "鞋履清洁、腰带/包袋/眼镜与发型体态联动", weekly_cadence: "对照海外 Lookbook 微调叠穿层次与材质碰撞", deliverable: "沉淀个人四季胶囊衣橱手册" },
        ],
        newsSeeds: [
          {
            urgency: "high",
            categoryLabel: "穿搭避坑",
            title: "羽绒与针织选购自查：认准 GB/T 14272「绒子含量」与水洗标前两位成分",
            factSummary: "实测显示，避开高比例聚酯纤维与虚标克重，把预算集中在裤型、大衣和鞋履三件核心单品上，质感提升最立竿见影。",
            whyForYou: "用国标与版型参数替代情绪化种草，省下 50% 试错退货成本。",
            actionItem: "量出你目前最显瘦合身的一件上衣和裤子平铺厘米数，存进手机备忘录。",
            sourceName: "知界穿搭库",
            sourceUrl: "https://openstd.samr.gov.cn/",
          },
        ],
        advisorSummary: "已为你切入「服装搭配与日常审美」专属模式：100% 围绕身形比例、面料国标鉴真、国内外不恰饭穿搭博主、电子衣橱工具与 30 天胶囊衣橱实操路线定制。",
      };

    // =========================================================================
    // 9. 环球路径 · 海外留学 / 打工度假 WHV / 机会卡 / 工签 / 数字游民（融合 Global Lane）
    // =========================================================================
    case "global_lane":
      return {
        trackId: "global_lane",
        parentDomain: "全球探索",
        subFocusLabel: "海外合规路径与官方溯源",
        profession: "全球路径规划探索者",
        nickname: "环球探路者",
        noiseFilters: ["包中抽签黑中介", "大陆可办英国YMS假广告", "免语言高薪出国务工骗局", "制造焦虑移民软文"],
        resources: [
          {
            title: "澳大利亚内政部官网（462 打工度假签 Subclass 462）",
            url: "https://immi.homeaffairs.gov.au/visas/getting-a-visa/visa-listing/work-holiday-462",
            badge: "澳洲官方",
            desc: "官方 EOI 抽签规则、年龄/雅思/资金硬门槛与实时签证费公示",
            region: "global",
          },
          {
            title: "新西兰移民局官网（China WHS 打工度假计划）",
            url: "https://www.immigration.govt.nz/new-zealand-visas/visas/visa/china-working-holiday-visa",
            badge: "新西兰官方",
            desc: "每年 1,000 个中国大陆名额抢申开放时间、英语与资金证明官方清单",
            region: "global",
          },
          {
            title: "Make it in Germany（德国机会卡 Chancenkarte 官网）",
            url: "https://www.make-it-in-germany.com/en/visa-residence/types/job-search-opportunity-card",
            badge: "德国新政",
            desc: "德国联邦政府官方求职积分自测、Anabin 学历核验与 1-2 年求职居留指南",
            region: "global",
          },
          {
            title: "爱尔兰企业贸易部（CSEP 关键技能工签）",
            url: "https://enterprise.gov.ie/en/what-we-do/workplace-and-skills/employment-permits/permit-types/critical-skills-employment-permit/",
            badge: "爱尔兰官方",
            desc: "紧缺职业列表、薪资门槛与 21 个月转 Stamp 4 长期居留官方细则",
            region: "global",
          },
        ],
        radars: [
          {
            id: "r_gl_1",
            title: "澳新 WHV 抽签/抢名额开放窗口预警雷达",
            category: "policy",
            keywords: ["澳洲462抽签", "新西兰WHS开放", "immi.homeaffairs", "名额窗口"],
            why_it_matters: "不错过每年仅开放一次的 462 EOI 入池与新西兰千人名额抢申窗口。",
            target_url: "https://immi.homeaffairs.gov.au/visas/getting-a-visa/visa-listing/work-holiday-462",
            frequency: "daily",
            enabled: true,
          },
          {
            id: "r_gl_2",
            title: "德国机会卡 / 欧洲工签 / 迪拜求职签新政雷达",
            category: "policy",
            keywords: ["Chancenkarte", "CSEP爱尔兰", "数字游民签证", "薪资门槛调整"],
            why_it_matters: "第一时间核实各国签证薪资线、语言门槛与 30+ 岁可申路径变动。",
            target_url: "https://www.make-it-in-germany.com/",
            frequency: "daily",
            enabled: true,
          },
          {
            id: "r_gl_3",
            title: "海外申请防骗避坑与历年 ROI 回本复盘",
            category: "custom",
            keywords: ["WHV账本", "海外求职DIY", "黑中介避雷", "护照资质核验"],
            why_it_matters: "用官方原文 + 往年亲历账本拆穿夸大收益与违规代办话术。",
            target_url: "https://www.gov.uk/youth-mobility/eligibility",
            frequency: "daily",
            enabled: true,
          },
        ],
        campaign: {
          title: "海外合法路径核验与 90 天启动战役",
          category: "project",
          target_date: addDaysIso(90),
          goal_summary: "完成自身预算/年龄/语言/学历条件体检，锁定 1-2 条大陆护照官方可申路径并备齐 DIY 材料。",
          current_focus: "对照官方原件核清资格门槛、启动资金账本与语言考试排期",
          milestones: [
            { title: "完成条件自检与目标国官方资格核验（排除暂不适用项）", due_date: addDaysIso(7), alert_level: "critical", note: "逐一在政府 .gov 官网核实大陆护照资格与年龄线" },
            { title: "攻克核心语言门槛（雅思 4.5-6.5 / PTE / 德语 A1）", due_date: addDaysIso(45), alert_level: "high", note: "提前出分锁定入池或递签资格，不做临时抱佛脚" },
            { title: "备齐资金证明、学历认证与官方 DIY 账号提交", due_date: addDaysIso(75), alert_level: "critical", note: "算出前期投入与 3-4 个月落地生活安全垫" },
          ],
        },
        weeklyPlan: [
          { phase: "第 1-2 周 · 官方核验与算账", focus: "按预算/年龄/学历筛出 2 条合规目标路径", weekly_cadence: "核对政府官网原文件 + 用 Numbeo 估算落地月开销与回本周期", deliverable: "2 条官方可申路径对比表 + 真实启动预算单" },
          { phase: "第 3-8 周 · 语言与硬材料攻坚", focus: "雅思/PTE 达标 + 学历公证/APS/英文简历定稿", weekly_cadence: "每周 1 次全真语言模考 + 整理无犯罪/存款/护照基础材料", deliverable: "拿到有效语言成绩单与全套 DIY 材料夹" },
          { phase: "第 9-12 周 · 窗口提交与远程投递", focus: "盯紧官方入池/开放日 + 提前 60 天海外岗位直投", weekly_cadence: "每周 LinkedIn / StepStone 精投 15 岗 + 跟进签证进度", deliverable: "完成官方递签或拿到海外面试邀约" },
        ],
        newsSeeds: [
          {
            urgency: "red_alert",
            categoryLabel: "官方核验",
            title: "海外签证 DIY 铁律：先在政府 .gov 官网查清「大陆护照适用性」再付任何一分钱",
            factSummary: "澳洲 462、新西兰 WHS、德国机会卡、爱尔兰 CSEP 与阿联酋求职签均明确面向中国大陆申请人开放且支持官网自申；英国 YMS 则明确不包含大陆护照。",
            whyForYou: "把所有门槛与资金账本锚定在政府原文，一眼识别黑中介信息差陷阱。",
            actionItem: "先对照本方案「政策与硬门槛」核对你的年龄、语言与启动预算匹配哪 1-2 条路径。",
            sourceName: "知界环球路径库",
            sourceUrl: "https://www.make-it-in-germany.com/en/visa-residence/types/job-search-opportunity-card",
          },
        ],
        advisorSummary: "已为你切入「环球路径 · 海外官方溯源」模式：严格标注中国大陆护照适用性、资金/语言/年龄硬门槛、防黑中介警示、往年 ROI 账本与政府官方直达入口。",
      };

    // =========================================================================
    // 10. 英语口语与听力专项
    // =========================================================================
    case "english_spoken":
      return {
        trackId: "english_spoken",
        parentDomain: "语言能力",
        subFocusLabel: "英语口语与原生听力突破",
        profession: "英语流利表达进阶者",
        nickname: "双语破壁官",
        noiseFilters: ["30天速成母语广告", "高价焦虑外教课推销", "只背单词不开口打卡", "二手洗稿笔记"],
        resources: [
          {
            title: "BBC Learning English（免费原版精听与发音库）",
            url: "https://www.bbc.co.uk/learningenglish/",
            badge: "国际官源",
            desc: "6 Minute English 与 Pronunciation 音标口腔示范，附免费音频与逐字稿",
            region: "global",
          },
          {
            title: "YouGlish（真实母语语境发音与连读搜索引擎）",
            url: "https://youglish.com/",
            badge: "母语语境",
            desc: "搜任意单词或短语，瞬间定位上万条 YouTube 真人英美澳发音片段",
            region: "global",
          },
          {
            title: "每日英语听力 / 欧路词典官网",
            url: "https://www.eudic.net/v4/ting/home",
            badge: "国内精听",
            desc: "单句循环、盲听隐藏字幕与倍速影子跟读主力工具",
            region: "domestic",
          },
          {
            title: "Cambridge Dictionary（权威英美双音标与地道搭配）",
            url: "https://dictionary.cambridge.org/",
            badge: "剑桥词典",
            desc: "查清每个词的 CEFR 级别、英美真人发音与最地道的动词搭配",
            region: "global",
          },
        ],
        radars: [
          {
            id: "r_ensp_1",
            title: "BBC / Podcast 原版慢速→常速精听语料雷达",
            category: "custom",
            keywords: ["6 Minute English", "影子跟读", "连读弱读", "Podcast"],
            why_it_matters: "每日 15 分钟可理解输入，彻底打通听不懂母语正常语速的瓶颈。",
            target_url: "https://www.bbc.co.uk/learningenglish/",
            frequency: "daily",
            enabled: true,
          },
          {
            id: "r_ensp_2",
            title: "高频生活/职场口语表达与发音纠偏雷达",
            category: "custom",
            keywords: ["口语地道表达", "职场英语", "发音纠错", "CEFR B2"],
            why_it_matters: "把中式逐字翻译替换成母语者每天脱口而出的高频短句块。",
            target_url: "https://youglish.com/",
            frequency: "daily",
            enabled: true,
          },
        ],
        campaign: {
          title: "60 天英语口语与听力流利突破计划",
          category: "project",
          target_date: addDaysIso(60),
          goal_summary: "用「每日 20 分钟影子跟读 + 1 分钟话题录音自测」彻底告别哑巴英语。",
          current_focus: "每天精听 1 段 2 分钟原声片段并录下 1 条 60 秒复述语音",
          milestones: [
            { title: "打通 44 个音标与核心连读/弱读/失爆规则", due_date: addDaysIso(14), alert_level: "high", note: "跟完 Rachel's English 或 BBC 发音入门核心课" },
            { title: "完成 30 个高频生活与职场话题 1 分钟脱稿复述", due_date: addDaysIso(38), alert_level: "high", note: "录音回听自查时态与重音，不追求一次完美" },
            { title: "无字幕听懂 1 期常速英文 Podcast 并做 3 分钟总结", due_date: addDaysIso(58), alert_level: "critical", note: "完成 CEFR B2 目标验收" },
          ],
        },
        weeklyPlan: [
          { phase: "第 1-2 周 · 听觉解码与纠音", focus: "连读/弱读/意群断句 + 每天 10 分钟慢速跟读", weekly_cadence: "每天 1 期 BBC 6 Minute English 盲听 + 对照文本精听", deliverable: "搞懂自己听不懂的 5 大连读盲区" },
          { phase: "第 3-5 周 · 影子跟读与开口脱敏", focus: "同速 Shadowing + 每天 1 分钟英文语音日记", weekly_cadence: "每周吃透 5 个场景短语块，用手机录音回听改错", deliverable: "积累 25 条可脱口而出的个人话题语料库" },
          { phase: "第 6-8 周 · 真实对话实战", focus: "常速播客盲听 + AI/语伴 10 分钟即兴对话", weekly_cadence: "每周完成 3 场 10 分钟全英对话并整理卡壳表达", deliverable: "能自然围绕工作/热点展开 3 分钟英文观点输出" },
        ],
        newsSeeds: [
          {
            urgency: "trend",
            categoryLabel: "英语精听",
            title: "BBC Learning English 2026 新专题上线：用 6 分钟原速新闻练就地道连读",
            factSummary: "实证表明，精听 1 段 2 分钟材料 10 遍并逐句影子跟读，对口语流利度的提升远超泛听 2 小时无字幕美剧。",
            whyForYou: "零学费直连国际一手语料，通勤 15 分钟即可完成高质量输入输出闭环。",
            actionItem: "打开 BBC Learning English 选 1 期你感兴趣的话题，盲听 2 遍后跟读 1 遍。",
            sourceName: "BBC Learning English",
            sourceUrl: "https://www.bbc.co.uk/learningenglish/",
          },
        ],
        advisorSummary: "已为你切入「英语口语与听力」专项模式：直连 BBC / YouGlish / 欧路精听与国内外千万级发音名师频道，配 60 天影子跟读与开口脱敏计划。",
      };

    default: {
      const topic = extractTopicCore(rawText);
      const q = encodeURIComponent(topic);
      return {
        trackId: "general_pro",
        parentDomain: "专题探索",
        subFocusLabel: topic,
        profession: `${topic.slice(0, 8)}探索者`,
        nickname: "知界探索者",
        noiseFilters: ["营销号软文", "焦虑贩卖帖", "高价速成班广告", "标题党水文"],
        resources: [
          {
            title: `知乎「${topic}」高赞亲历与避坑专题`,
            url: `https://www.zhihu.com/search?type=content&q=${q}`,
            badge: "知乎干货",
            desc: `直达知乎站内关于「${topic}」的高赞一线实操与反共识复盘`,
            region: "domestic",
          },
          {
            title: `B站「${topic}」免费体系化长视频教程`,
            url: `https://search.bilibili.com/all?keyword=${q}`,
            badge: "系统视频",
            desc: `按高播放与口碑筛选「${topic}」从入门到进阶的完整免费合集`,
            region: "domestic",
          },
          {
            title: `YouTube「${topic}」海外原版指南与实测`,
            url: `https://www.youtube.com/results?search_query=${encodeURIComponent(`${topic} guide`)}`,
            badge: "海外原版",
            desc: `跨语言对照海外一线创作者关于「${topic}」的方法论与工具实测`,
            region: "global",
          },
          {
            title: `Reddit「${topic}」海外真实用户口碑讨论`,
            url: `https://www.reddit.com/search/?q=${q}`,
            badge: "国际社区",
            desc: `去中心化无滤镜社区评价，交叉核验「${topic}」真实成本与避雷点`,
            region: "global",
          },
        ],
        radars: [
          {
            id: "r_gen_1",
            title: `「${topic}」最新政策、行业标准与一手动态雷达`,
            category: "policy",
            keywords: [topic, "最新政策", "一手指南", "避坑"],
            why_it_matters: `每天 3 分钟锁定「${topic}」真正影响决策的一手信息，滤掉 90% 碎片水文。`,
            target_url: `https://www.zhihu.com/search?type=content&q=${q}`,
            frequency: "daily",
            enabled: true,
          },
          {
            id: "r_gen_2",
            title: `「${topic}」国内外高口碑工具与亲历复盘雷达`,
            category: "custom",
            keywords: [topic, "工具对比", "亲历复盘", "海外对照"],
            why_it_matters: `持续跟踪「${topic}」高赞亲历者的实操方法与海外新趋势。`,
            target_url: `https://www.youtube.com/results?search_query=${encodeURIComponent(`${topic} guide`)}`,
            frequency: "daily",
            enabled: true,
          },
        ],
        campaign: {
          title: `30 天「${topic}」系统精进计划`,
          category: "project",
          target_date: addDaysIso(30),
          goal_summary: `围绕「${topic}」建立国内外高信噪比输入、最小实操验证与 10 秒复盘闭环。`,
          current_focus: `精读 3 篇「${topic}」高赞避坑复盘并确定首周最小行动`,
          milestones: [
            { title: `核清「${topic}」核心规则、预算账本与避坑清单`, due_date: addDaysIso(5), alert_level: "critical", note: `先在知乎与官方渠道核实「${topic}」的硬门槛与常见套路` },
            { title: `跑通「${topic}」首轮最小实战输出并记录卡点`, due_date: addDaysIso(15), alert_level: "high", note: "用真实实操代替只收藏不行动" },
            { title: `「${topic}」30 天复盘与升级路线定稿`, due_date: addDaysIso(30), alert_level: "high", note: "沉淀个人可复用笔记并设定下一阶段目标" },
          ],
        },
        weeklyPlan: [
          { phase: "第 1 周 · 全景扫盲与避坑", focus: `摸清「${topic}」底层框架与常见智商税`, weekly_cadence: "精读 3 篇高赞亲历复盘 + 对比 1 份海外原版指南", deliverable: `一页纸「${topic}」避坑与资源清单` },
          { phase: "第 2-3 周 · 最小闭环实操", focus: "上手 1-2 款核心口碑工具完成真实练习", weekly_cadence: "每天 30-60 分钟实战输出 + 每晚 10 秒复盘卡点", deliverable: `产出 2-3 份可见的「${topic}」实操成果` },
          { phase: "第 4 周 · 复盘固化与进阶", focus: "对照国内外标杆查漏补缺", weekly_cadence: "用三方圆桌拆解核心难点，沉淀个人 SOP", deliverable: `形成长期可复利的「${topic}」个人方法论` },
        ],
        newsSeeds: [
          {
            urgency: "high",
            categoryLabel: "专题洞察",
            title: `已为「${topic}」建立国内外双轨追踪与避坑方案`,
            factSummary: `围绕「${topic}」聚合知乎高赞实操复盘、海外原版渠道、最新规则核验与 30 天分阶段行动节奏。`,
            whyForYou: "所有推荐资源、建议与计划均严格锁定当前主题，绝不混入无关杂音。",
            actionItem: `先查阅「${topic}」的政策门槛与往年亲历避坑清单，再启动首周最小行动。`,
            sourceName: "知界知识库",
            sourceUrl: `https://www.zhihu.com/search?type=content&q=${q}`,
          },
        ],
        advisorSummary: `已围绕「${topic}」生成专属国内外方案：覆盖高口碑平台博主、政策与规则核验、往年亲历避坑复盘与 30 天可执行计划。`,
      };
    }
  }
}

/**
 * 剔除「不要/别推/区分/区别于/而非」等否定或对比从句，防止如「跑10公里精英赛，请区分短跑与全马」误判到被排除的子赛道
 */
export function stripExcludedClauses(text: string): string {
  return (text || "")
    .replace(/(?:不要|别推|别发|不用|不是|区别于|彻底区分|请区分|区分|而非|排除)[^，。！？；\n]*/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * 超精细化中文语义识别器：自动判别大领域 + 子维度（特别细致区分短跑/10K中跑/马拉松长跑、四级/六级/雅思/托福、考研408/通用等）
 */
export function detectDomainTrack(text: string, fallbackTrack = ""): string {
  const cleaned = stripExcludedClauses(text);
  const t = cleaned || (text || "").trim();
  const lower = t.toLowerCase();

  // 0. 服装搭配与日常审美 —— 100% 锁定穿搭与面料体系，绝不混入代码/考试
  if (/服装|穿搭|衣品|造型|日常审美|搭配|显高|衣橱|胶囊衣橱|面料|时尚|男装|女装|大衣|鞋履|配色/.test(lower)) {
    return "fashion";
  }

  // 0.5 环球路径 · 海外留学/打工度假/工签/数字游民（融合 Global Lane 信息差体系）
  if (/海外|出国|留学|打工度假|whv|工签|数字游民|移民|澳洲462|新西兰|机会卡|chancenkarte|海外求职|海外实习|环球小径|国外工作|申研|签证|游学|换宿/.test(lower)) {
    return "global_lane";
  }

  // 1. 跑步与田径 —— 极其细致区分 短跑 vs 5K/10K中跑精英赛 vs 马拉松/半马长跑！
  const hasRunning = /跑步|田径|短跑|长跑|中跑|马拉松|半马|全马|十公里|10公里|10k|5公里|5k|100米|200米|400米|百米|配速|路跑|越野跑|间歇跑|破三|破四|精英赛/.test(lower);
  if (hasRunning) {
    if (/十公里|10公里|10k|5公里|5k|800米|1500米|中跑|中长跑|精英赛|破40|破45|破35|间歇跑/.test(lower)) {
      return "running_middle";
    }
    if (/短跑|60米|60m|100米|100m|200米|200m|400米|400m|百米|爆发力|起跑器|钉鞋/.test(lower)) {
      return "running_sprint";
    }
    return "running_marathon";
  }

  // 2. 英语与外语 —— 精准区分 雅思 / 托福 / 四六级 / 口语与听力
  if (/雅思|ielts/.test(lower)) return "ielts";
  if (/托福|toefl/.test(lower)) return "toefl";
  if (/四级|六级|四六级|cet-?4|cet-?6|cet4|cet6/.test(lower)) return "cet46";
  if (/英语|英文|口语|听力|美音|英音|背单词|外刊|发音|连读/.test(lower)) return "english_spoken";

  // 3. 考研升学 —— 精准区分 计算机 408 vs 通用考研
  if (/考研|研招|408|保研|复试|调剂/.test(lower)) {
    return /408|计算机|软件工程|网安|人工智能考研/.test(lower) ? "kaoyan_408" : "kaoyan_general";
  }

  // 4. 公考
  if (/考公|国考|省考|行测|申论|事业编|选调/.test(lower)) return "kaogong";

  // 5. 黑客松 / AI 开发
  if (/黑客松|payathon|独立开发|全栈|大模型|agent|github|saas|编程|蓝桥杯|acm/.test(lower)) {
    return "hackathon_ai";
  }

  // 6. 跨境电商
  if (/跨境|电商|亚马逊|amazon|tiktok|选品|独立站|shopify/.test(lower)) return "ecommerce";

  // 7. 求职
  if (/秋招|春招|求职|实习|面试|跳槽|校招|offer|简历/.test(lower)) return "career_job";

  return fallbackTrack || "general_pro";
}

/**
 * 按用户多维度背景聚合「官方直达资源列表」（同时兼容用户主领域 + 所有进行中的战役标题，去重返回！）
 */
export function resolveUserAuthoritativeResources(params: {
  domainTrack?: string;
  profession?: string;
  rawInput?: string;
  campaignTitles?: string[];
  radarTitles?: string[];
}): {
  primaryTrack: string;
  subFocusLabel: string;
  resources: DomainResourceLink[];
  weeklyPlan: StudyPlanPhase[];
} {
  const combinedText = [
    params.profession || "",
    params.rawInput || "",
    ...(params.campaignTitles || []),
    ...(params.radarTitles || []),
  ].join(" ");

  const primaryTrack =
    params.domainTrack && params.domainTrack !== "general_pro"
      ? params.domainTrack
      : detectDomainTrack(combinedText, "general_pro");

  const primaryPack = buildDomainPack(primaryTrack, combinedText);
  const seenUrls = new Set<string>();
  const resources: DomainResourceLink[] = [];

  for (const r of primaryPack.resources) {
    if (!seenUrls.has(r.url)) {
      seenUrls.add(r.url);
      resources.push({ ...r, track: primaryPack.subFocusLabel });
    }
  }

  // 若用户跨领域并行多个战役（例如同时考研 + 打黑客松，或备考雅思 + 练 10K 跑步），自动融合次领域官网！
  for (const title of params.campaignTitles || []) {
    const subTrack = detectDomainTrack(title, "");
    if (subTrack && subTrack !== primaryTrack && subTrack !== "general_pro") {
      const subPack = buildDomainPack(subTrack, title);
      for (const r of subPack.resources.slice(0, 2)) {
        if (!seenUrls.has(r.url)) {
          seenUrls.add(r.url);
          resources.push({ ...r, track: subPack.subFocusLabel });
        }
      }
    }
  }

  return {
    primaryTrack,
    subFocusLabel: primaryPack.subFocusLabel,
    resources: resources.slice(0, 6),
    weeklyPlan: primaryPack.weeklyPlan,
  };
}

/**
 * 为单场战役解析其专属官方直达网址 + 分阶段计划（精准匹配考研/四六级/雅思/短跑/10K/马拉松等）
 */
export function resolveCampaignKnowledge(campaignTitle: string, fallbackTrack = ""): {
  trackId: string;
  subFocusLabel: string;
  resources: DomainResourceLink[];
  weeklyPlan: StudyPlanPhase[];
} {
  const track = detectDomainTrack(campaignTitle, fallbackTrack || "general_pro");
  const pack = buildDomainPack(track, campaignTitle);
  return {
    trackId: pack.trackId,
    subFocusLabel: pack.subFocusLabel,
    resources: pack.resources,
    weeklyPlan: pack.weeklyPlan,
  };
}
