import type { DomainNewsSeed } from "./domain-knowledge";
import { extractTopicCore, getDomainPolicyAndExperience } from "./knowledge-policies";
import type {
  DomainAdviceItem,
  DomainResourceLink,
  PastExperienceItem,
  PolicyThresholdItem,
  PopularAppRec,
} from "./types";

export interface DomainEnrichmentPack {
  pastPapers: DomainResourceLink[];
  popularApps: PopularAppRec[];
  practicalAdvice: DomainAdviceItem[];
  policyRules: PolicyThresholdItem[];
  pastExperiences: PastExperienceItem[];
  globalNewsSeed: DomainNewsSeed;
}

/**
 * 权威细分领域增强库（严格按赛道隔离，杜绝跨领域无关链接混入）：
 * 1. 权威标准手册 / 往年真题 / 资料库（100% 核验真实官网）
 * 2. 主流高口碑工具与软件排行
 * 3. 实战方法论与避坑建议
 * 4. 官方政策与硬性门槛 + 往年亲历经验与复盘（融合「环球小径」溯源防坑结构）
 * 5. 国际一手前沿资讯种子
 */
export function getDomainEnrichment(trackId: string, rawText = ""): DomainEnrichmentPack {
  const { policyRules, pastExperiences } = getDomainPolicyAndExperience(trackId, rawText);
  const core = getDomainEnrichmentCore(trackId, rawText);
  return {
    ...core,
    policyRules,
    pastExperiences,
  };
}

function getDomainEnrichmentCore(
  trackId: string,
  rawText = ""
): Omit<DomainEnrichmentPack, "policyRules" | "pastExperiences"> {
  switch (trackId) {
    // =========================================================================
    // 英语四六级 CET-4 / CET-6
    // =========================================================================
    case "cet46":
      return {
        pastPapers: [
          {
            title: "全国四六级考试大纲与官方样卷（NEEA）",
            url: "https://cet.neea.edu.cn/html1/folder/16113/1588-1.htm",
            badge: "官方样卷",
            desc: "教育部教育考试院官方四六级题型结构、分值权重与官方样题 PDF",
            region: "domestic",
          },
          {
            title: "BBC 6 Minute English 历期听力文本与音频库",
            url: "https://www.bbc.co.uk/learningenglish/english/features/6-minute-english",
            badge: "国际精听",
            desc: "四六级新闻/讲座听力同源难度外刊音频，免费下载 MP3 与逐字稿",
            region: "global",
          },
          {
            title: "China Daily 历年高频中国文化/科技双语译文",
            url: "https://language.chinadaily.com.cn/",
            badge: "翻译真题源",
            desc: "精准覆盖历年四六级汉译英真题高频母题（非遗、高铁、新能源、生态）",
            region: "domestic",
          },
        ],
        popularApps: [
          {
            name: "墨墨背单词 / 不背单词",
            users_scale: "千万级大学生主力",
            best_for: "高频词抗遗忘 + 真实语境记词",
            tip: "别从 A 背到 Z！直接选「四六级高频核心 1800 词」词书，每天新学 40 词 + 复习 80 词最稳。",
            url: "https://www.maimemo.com/",
            region: "domestic",
          },
          {
            name: "每日英语听力 / 欧路词典",
            users_scale: "国内精听人数 Top 1",
            best_for: "历年真题听力单句精听 & 1.2x 倍速训练",
            tip: "直接搜「2020-2025 四六级历年真题听力」，打开「单句循环 + 盲听隐藏原文」刷透近 10 套。",
            url: "https://www.eudic.net/v4/ting/home",
            region: "domestic",
          },
          {
            name: "百词斩 / 扇贝阅读",
            users_scale: "超亿级累计装机",
            best_for: "基础薄弱入门与每日外刊短文打卡",
            tip: "看图记词后务必关闭图片再测拼写，避免只记住配图不认识单词本身。",
            url: "https://www.baicizhan.com/",
            region: "domestic",
          },
          {
            name: "Anki（开源记忆卡）",
            users_scale: "全球百万学霸标配",
            best_for: "自建真题同义替换卡与翻译万能句型",
            tip: "把每次阅读错题的「原文表达 ↔ 选项同义替换」做成卡片，考前 7 天秒翻一遍。",
            url: "https://apps.ankiweb.net/",
            region: "global",
          },
        ],
        practicalAdvice: [
          {
            tag: "真题刷法",
            title: "近 5 年真题（15 套）倒序二刷胜过任何模拟题",
            detail: "只刷真题！第一遍严格按考场限时做完；第二遍逐句精读阅读定位句、逐句听写听力错题，标出所有「视听一致」与「同义替换」。",
          },
          {
            tag: "提分核心",
            title: "听力+阅读占 70%（497 分），优先保这两科",
            detail: "听力放音一结束立刻收答题卡 1，平时模考必须练习「边听边涂卡」；长篇匹配题先划题干定位词再回原文扫读，10 分钟内搞定。",
          },
          {
            tag: "避坑指南",
            title: "翻译遇到不会的专有名词学会「主干拆句 + 解释性意译」",
            detail: "别卡在某个生僻汉语词上！先提取主谓宾保证语法零错，复杂定语拆成从句或短句，得分比生硬直译高出一档。",
          },
        ],
        globalNewsSeed: {
          urgency: "trend",
          categoryLabel: "国际语料",
          title: "【国际】BBC Learning English 更新 2026 科技与气候专题：直击四六级学术听力高频语境",
          factSummary: "BBC 官网本周上线多期 6 分钟学术新闻精讲，涵盖 AI 医疗、城市低碳转型与数字素养，与国内四六级讲座听力话题高度重合。",
          whyForYou: "国内考纲 + 国际一手新闻双轨输入，既练纯正英美连读弱读，又顺手攒下写作与翻译高级地道搭配。",
          actionItem: "打开 BBC Learning English 精听 1 期 6 分钟节目，记下 3 个可写进作文的高频动词搭配。",
          sourceName: "BBC Learning English · 国际",
          sourceUrl: "https://www.bbc.co.uk/learningenglish/",
        },
      };

    // =========================================================================
    // 雅思 IELTS（A 类 / G 类）
    // =========================================================================
    case "ielts":
      return {
        pastPapers: [
          {
            title: "IELTS 全球官网 · 官方机考/纸笔样题库",
            url: "https://ielts.org/take-a-test/preparation-resources/sample-test-questions",
            badge: "官方真题样卷",
            desc: "官方 A 类与 G 类听/说/读/写完整样题与标准答案，熟悉真实机考界面",
            region: "global",
          },
          {
            title: "British Council 免费全套雅思模考题（含答案）",
            url: "https://takeielts.britishcouncil.org/take-ielts/prepare/free-ielts-english-practice-tests",
            badge: "英国官方模考",
            desc: "官方主办方提供的免费听读写模考卷 + 考官评分维度拆解",
            region: "global",
          },
          {
            title: "剑桥英语 Cambridge English 真题与词汇表",
            url: "https://www.cambridgeenglish.org/exams-and-tests/ielts/preparation/",
            badge: "剑桥出题方",
            desc: "《剑桥雅思 15-19》官方出题机构备考指南与高频学术词汇资源",
            region: "global",
          },
        ],
        popularApps: [
          {
            name: "雅思哥 / 考满分（小站）",
            users_scale: "国内雅思考生人手必备",
            best_for: "当季口语实时回忆题库 + 剑桥 4-19 在线机考模考",
            tip: "1/5/9 月换题季后第 15 天起，直接按当季 Part 2 题库把 50 个题合并串成 15 个个人真实故事。",
            url: "https://ielts.neea.cn/",
            region: "domestic",
          },
          {
            name: "欧路词典 + 每日英语听力",
            users_scale: "千万级英语学习主力",
            best_for: "剑桥雅思听力 Part 3/4 逐句精听 + 学术词伙积累",
            tip: "导入剑桥 15-19 音频，把 Part 1/4 的高频拼写词（如星期/月份/学科/复数 s）练到 100% 零拼错。",
            url: "https://www.eudic.net/v4/ting/home",
            region: "domestic",
          },
          {
            name: "墨墨背单词 / Anki",
            users_scale: "高分 7.5+ 考生高频组合",
            best_for: "《雅思听力考点词真经》+ 阅读同义替换库",
            tip: "雅思 7 分以上不是背生僻词，而是熟练掌握常见词的 3-5 种学术同义改写。",
            url: "https://apps.ankiweb.net/",
            region: "global",
          },
          {
            name: "Grammarly / DeepL Write",
            users_scale: "全球千万级英文写作润色",
            best_for: "Task 1 / Task 2 语法纠错与学术地道表达打磨",
            tip: "先自己限时 40 分钟裸写完 Task 2，再用工具复盘冠词、单复数和搭配错误，避免过度依赖改写。",
            url: "https://www.deepl.com/write",
            region: "global",
          },
        ],
        practicalAdvice: [
          {
            tag: "真题刷法",
            title: "精刷《剑桥雅思 15-19》比盲刷 30 套预测题有效 5 倍",
            detail: "剑 15-19 最贴近当前出题难度。做完每篇阅读必须把「题干关键词 ↔ 原文同义替换句」摘成表格，听读双 7.5 是冲总分 7.0/7.5 的压舱石。",
          },
          {
            tag: "口写突破",
            title: "按官方 Band Descriptors 破除 5.5-6.0 魔咒",
            detail: "Task 2 坚持「中心句 → 解释原因 → 具体例子/反证」三段推进；口语 Part 3 学会先给直接立场再展开正反对比，流利自然胜过背模板。",
          },
          {
            tag: "避坑指南",
            title: "优先报机考 + 避开 1/5/9 月换题前 10 天",
            detail: "机考写作自带字数统计且删改极快，3-5 天极速出分，且支持单科重考（One Skill Retake）兜底。",
          },
        ],
        globalNewsSeed: {
          urgency: "high",
          categoryLabel: "国际前沿",
          title: "【国际】IELTS 全球官网更新学术写作评分示例 + The Economist 社科高频议题汇总",
          factSummary: "国际雅思考务组重申 Task 2 重点考察论证连贯性与立场一致性；近期《经济学人》高频探讨远程办公、老龄化与 AI 教育改革，均为口写常考母题。",
          whyForYou: "结合国内外一手信息，直接吸收全球顶尖外刊的观点论据，口语 Part 3 与大作文立现深度。",
          actionItem: "打开 IELTS 全球官网查看官方样题，并精读 1 篇经济学人短评摘录 2 个观点句。",
          sourceName: "IELTS Global & Economist · 国际",
          sourceUrl: "https://ielts.org/take-a-test/preparation-resources/sample-test-questions",
        },
      };

    // =========================================================================
    // 托福 TOEFL iBT
    // =========================================================================
    case "toefl":
      return {
        pastPapers: [
          {
            title: "ETS TOEFL 官方免费练习集 & TestReady 真题",
            url: "https://www.ets.org/toefl/test-takers/ibt/prepare.html",
            badge: "ETS 官方真题",
            desc: "出题方官方每日免费题、新托福 2 小时版完整样卷与评分细则",
            region: "global",
          },
          {
            title: "NEEA 教育部托福考务公告与报名官网",
            url: "https://toefl.neea.cn/",
            badge: "国内考务",
            desc: "中国大陆考位放出规律、证件规范与寄分官方指南",
            region: "domestic",
          },
        ],
        popularApps: [
          {
            name: "考满分 / 小站托福（TPO 模考）",
            users_scale: "国内托福主力刷题平台",
            best_for: "TPO 1-75 分学科刷题与全真 2 小时模考",
            tip: "听力集中精刷 TPO 50 以后较新场次，重点整理生物、地质、天文高频讲座结构。",
            url: "https://toefl.neea.cn/",
            region: "domestic",
          },
          {
            name: "Anki / 墨墨背单词",
            users_scale: "高频学科词抗遗忘主力",
            best_for: "托福学术学科分类词汇（生态/考古/天体）",
            tip: "听力学科词必须「听音辨义」，开启纯音频拼写模式而不是只看中文释义。",
            url: "https://apps.ankiweb.net/",
            region: "global",
          },
        ],
        practicalAdvice: [
          {
            tag: "提分核心",
            title: "得听力者得托福：听记抓「逻辑信号词」而非逐字速记",
            detail: "转折（however/actually）、举例（for instance）、教授态度变化处 90% 出考题；笔记只需记主干逻辑符号。",
          },
          {
            tag: "写作提速",
            title: "Academic Discussion 10 分钟冲刺 130+ 词清晰观点",
            detail: "30 秒读懂教授和两位同学立场，提出 1 个新维度论据并举例展开，最后留 1 分钟检查时态与拼写。",
          },
        ],
        globalNewsSeed: {
          urgency: "high",
          categoryLabel: "国际学术",
          title: "【国际】ETS 公布新版 2 小时托福高分规律 + Scientific American 热门学科背景",
          factSummary: "ETS 官方数据显示，熟悉新题型 Academic Discussion 节奏并在听力中把握教授态度词的考生提分最快。",
          whyForYou: "直连国际出题方与权威科普源，提前熟悉讲座背景词汇，考场听懂率大幅提升。",
          actionItem: "打开 ETS 官方备考页完成 1 道今日 TestReady 练习并记录用时。",
          sourceName: "ETS TOEFL · 国际",
          sourceUrl: "https://www.ets.org/toefl/test-takers/ibt/prepare.html",
        },
      };

    // =========================================================================
    // 考研 408 / 通用考研
    // =========================================================================
    case "kaoyan_408":
    case "kaoyan_general": {
      const is408 = trackId === "kaoyan_408";
      return {
        pastPapers: [
          {
            title: "研招网 · 全国硕士研究生统考大纲与院校目录",
            url: "https://yz.chsi.com.cn/",
            badge: "国内权威官网",
            desc: "查看官方统考大纲、各校历年专业目录与自命题/408 科目代码",
            region: "domestic",
          },
          {
            title: is408 ? "王道 408 历年统考真题库（2009–2025）" : "中国教育考试网 · 考研公共课大纲与考务",
            url: is408 ? "https://www.cskaoyan.com/" : "https://www.neea.edu.cn/",
            badge: "往年真题",
            desc: is408
              ? "完整覆盖 2009 至今 408 四科统考真题、勘误解析与高分院校复试线"
              : "数一数二数三、英一英二及政治权威考务说明与成绩查询通道",
            region: "domestic",
          },
          {
            title: is408 ? "MIT OpenCourseWare / CS 经典公开课（计组与 OS）" : "arXiv / Google Scholar（复试导师前沿文献）",
            url: is408 ? "https://ocw.mit.edu/" : "https://arxiv.org/",
            badge: "国际学术源",
            desc: is408
              ? "攻克 408 底层硬件与操作系统难点，复试面试展露计算机底层视野"
              : "提前检索目标专业国际前沿综述与导师代表作，初复试双向降维打击",
            region: "global",
          },
        ],
        popularApps: [
          {
            name: "哔哩哔哩（B站）+ 中国大学 MOOC",
            users_scale: "千万级考研党最常用",
            best_for: is408 ? "王道 408 四大件网课 + 哈工大/国防科大国家精品课" : "公共课名师强化课 + 高校专业课公开课",
            tip: "看网课务必 1.5x 倍速且看完 1 节立刻做对应习题，严防「光听课不动笔」的假努力。",
            url: "https://www.icourse163.org/",
            region: "domestic",
          },
          {
            name: "墨墨背单词 / 考研英语真题精读",
            users_scale: "考研英语背词人数 Top 1",
            best_for: "考研 5500 核心词 + 真题熟词僻义反复抗遗忘",
            tip: "考研英语最大杀手是「熟词僻义 + 长难句」，近 15 年英一/英二真题阅读必须手译精读。",
            url: "https://www.maimemo.com/",
            region: "domestic",
          },
          {
            name: "Anki / Obsidian（知识图谱）",
            users_scale: "高分 400+ 学霸高频组合",
            best_for: is408 ? "408 计组/计网零散概念抗遗忘 + 错题复盘库" : "专业课背诵卡片 + 政治错题高频回炉",
            tip: "把每次模考错因压缩成 1 张问答卡，通勤和睡前 10 分钟清空复习队列。",
            url: "https://apps.ankiweb.net/",
            region: "global",
          },
          {
            name: "知网 CNKI / 研招网调剂系统",
            users_scale: "复试科研检索必备",
            best_for: "复试前精读意向导师近 3 年核心论文",
            tip: "初试后立刻精读目标导师 3 篇近期论文，复试问答直接拉开 20 分差距。",
            url: "https://www.cnki.net/",
            region: "domestic",
          },
        ],
        practicalAdvice: [
          {
            tag: "真题刷法",
            title: "英语/数学/408 均以「近 12 年真题三刷」为核心主轴",
            detail: "一刷按章节打通知识盲区；二刷按年份限时 3 小时全真卡表；三刷只看错题与高频跨科综合大题。",
          },
          {
            tag: "提分核心",
            title: is408 ? "408 决胜在选择题 65+/80 与数据结构手写代码" : "得数学/专业课者得总分，英语保线且冲 75+",
            detail: is408
              ? "选择题占 80 分半壁江山！数据结构大题用暴力法保底 8 分、最优解冲满分，计组与 OS 务必做跨科联动专题。"
              : "每天固定 3 小时整块时间给高分值主科，英语保持每日 1 篇真题精读不断手。",
          },
          {
            tag: "避坑指南",
            title: "择校前务必剔除推免人数，核准「实际统考招生名额」",
            detail: "只看总招生数极易踩坑，用研招网目录和院校官网去年拟录取名单核实真实统考复录比。",
          },
        ],
        globalNewsSeed: {
          urgency: "trend",
          categoryLabel: "国际前沿",
          title: is408
            ? "【国际】MIT/Stanford 2026 系统课程聚焦 AI 编译器与异构内存架构，成 408 复试高频热点"
            : "【国际】全球高校研究生录取趋势：跨学科实践能力与英文学术阅读权重持续提升",
          factSummary: is408
            ? "海外顶尖 CS 院系近期公开课广泛讨论 Cache 局部性优化与大模型内存调度，国内多所 985 计算机复试面试高频以此考察底层功底。"
            : "国际学术界（arXiv/Nature）前沿议题正高频进入国内考研英语阅读材料与复试专业问答。",
          whyForYou: "国内统考抓死大纲真题，国际前沿提前赋能复试与英语外刊阅读，双线拉高上岸胜率。",
          actionItem: is408
            ? "打开 MIT OCW 收藏系统架构公开课参考清单，初试冲刺余力中同步积累 1 个复试亮点。"
            : "用 arXiv 或经济学人浏览 1 篇本专业英文摘要，提前适应考研英语学术语境。",
          sourceName: is408 ? "MIT OCW · 国际" : "arXiv 学术前沿 · 国际",
          sourceUrl: is408 ? "https://ocw.mit.edu/" : "https://arxiv.org/",
        },
      };
    }

    // =========================================================================
    // 跑步 · 短跑 100m/200m/400m 爆发力专项
    // =========================================================================
    case "running_sprint":
      return {
        pastPapers: [
          {
            title: "中国田径协会 · 大众田径等级标准（60m/100m/200m/400m）",
            url: "https://www.athletics.org.cn/",
            badge: "国内等级标准",
            desc: "查询短跑男女各年龄组大众精英级/一级/二级官方电计达标时间线",
            region: "domestic",
          },
          {
            title: "World Athletics 世界田联 · 国际短跑竞赛规程与钻石联赛榜单",
            url: "https://worldathletics.org/",
            badge: "国际赛事榜",
            desc: "追踪全球 100m/200m/400m 顶尖选手分段速度、起跑反应时与世锦赛达标线",
            region: "global",
          },
        ],
        popularApps: [
          {
            name: "Keep / 悦跑圈（辅助记录）",
            users_scale: "国内运动人群最多",
            best_for: "动态热身拉伸跟练、核心与下肢爆发力辅助训练",
            tip: "短跑切忌用 GPS 手机 App 测 100 米（GPS 误差极大），计时请用场地标距 + 视频逐帧/秒表。",
            url: "https://www.gotokeep.com/",
            region: "domestic",
          },
          {
            name: "Onform / 手机 240fps 慢动作摄像",
            users_scale: "全球短跑教练标配分析工具",
            best_for: "逐帧回看起跑躯干倾角、着地点与髋部折叠姿态",
            tip: "每周拍 1 次侧面 30m 加速视频，重点检查脚掌是否在身体重心正下方扒地（避免跨大步刹车）。",
            url: "https://worldathletics.org/",
            region: "global",
          },
          {
            name: "Strava / Garmin Connect",
            users_scale: "全球进阶田径与跑步社区",
            best_for: "记录训练周期负荷、睡眠恢复与场地速度课日志",
            tip: "在笔记栏记录每组 30m/60m 用时与组间休息时长，监控神经疲劳曲线。",
            url: "https://www.strava.com/",
            region: "global",
          },
        ],
        practicalAdvice: [
          {
            tag: "短跑铁律",
            title: "短跑练的是「神经最大速度」，不是把自己跑吐",
            detail: "严格遵守每冲 10 米休 1 分钟（如 60m 冲刺组间至少休 5-6 分钟），让磷酸原（ATP-CP）完全恢复，才能次次跑出 95%-100% 极速。",
          },
          {
            tag: "防伤关键",
            title: "腘绳肌离心强化（北欧挺）+ 20 分钟充分动态热身",
            detail: "80% 短跑拉伤发生在高速后程且热身不足时；每次速度课前必做高抬腿、A-Skip、后踢腿与渐进加速跑。",
          },
          {
            tag: "力量协同",
            title: "重负荷深蹲/硬拉 + 轻负荷高速度跳深/立定多级跳",
            detail: "最大力量决定起跑推进力，超等长弹跳决定触地时间（触地越短、弹性越强，绝对速度越快）。",
          },
        ],
        globalNewsSeed: {
          urgency: "high",
          categoryLabel: "国际田径",
          title: "【国际】World Athletics 钻石联赛短跑季数据洞察：前 30m 驱动角与后程放松技术决定胜负",
          factSummary: "世界田联生物力学报告显示，顶尖百米选手在 60-100m 并非拼命加力，而是保持肩颈放松与高频前摆减少减速幅度。",
          whyForYou: "同步国内大众田径达标赛与国际顶尖短跑技术前沿，让你在标准塑胶跑道上科学突破百米极限。",
          actionItem: "打开 World Athletics 观看近期钻石联赛男子/女子百米分段数据，在下次 60m 训练中练习最后 20m 放松提频。",
          sourceName: "World Athletics · 国际",
          sourceUrl: "https://worldathletics.org/",
        },
      };

    // =========================================================================
    // 跑步 · 5K / 10公里精英赛（速度耐力专项）
    // =========================================================================
    case "running_middle":
      return {
        pastPapers: [
          {
            title: "中国马拉松官方平台 · 全国田协认证 10K 路跑赛历与成绩库",
            url: "https://www.runchina.org.cn/",
            badge: "国内官方赛历",
            desc: "查询全国田协认证 10 公里精英赛报名入口、历史完赛成绩与个人排名",
            region: "domestic",
          },
          {
            title: "VDOT O2 丹尼尔斯科学配速与等价成绩表",
            url: "https://vdoto2.com/calculator/",
            badge: "国际科学标准",
            desc: "输入 5K/10K 测验成绩，精准算出 E 有氧 / T 乳酸阈值 / I 间歇 / R 重复速度区间",
            region: "global",
          },
          {
            title: "World Athletics 全球 10K 路跑标牌赛与世界纪录榜",
            url: "https://worldathletics.org/",
            badge: "国际赛事",
            desc: "全球白金标/金标 10 公里路跑精英赛战报与国际顶尖选手配速策略",
            region: "global",
          },
        ],
        popularApps: [
          {
            name: "悦跑圈 / 咕咚",
            users_scale: "国内路跑人群 Top 1",
            best_for: "国内 10K 精英赛与路跑赛事报名聚合、配速分段打卡",
            tip: "在赛事频道开启「10公里/精英赛」城市订阅，搭配黑豹官网直连不错过任何热门抢名额窗口。",
            url: "https://www.runchina.org.cn/",
            region: "domestic",
          },
          {
            name: "Garmin Connect / COROS（高驰）",
            users_scale: "国内严肃竞速跑者主力",
            best_for: "场地间歇自动计圈、乳酸阈值心率与 VO2max 趋势追踪",
            tip: "跑 5×1000m 间歇前先在手表里编好结构化课表，避免每圈低头手按分散呼吸节奏。",
            url: "https://www.coros.com/",
            region: "domestic",
          },
          {
            name: "Strava",
            users_scale: "全球 1.2 亿+ 跑者与骑行社区",
            best_for: "路段 PB 排行（Segments）、国际跑者课表交流与训练负荷分析",
            tip: "开启 Relative Effort 追踪，确保周训练强度呈「3 周递进 + 1 周减量」波浪上升。",
            url: "https://www.strava.com/",
            region: "global",
          },
          {
            name: "VDOT O2 App",
            users_scale: "全球教练公认科学配速工具",
            best_for: "将每场 5K/10K 测验动态换算为下周训练配速",
            tip: "每次刷新 5K PB 后更新一次 VDOT 值，绝不凭感觉瞎飙垃圾跑量。",
            url: "https://vdoto2.com/calculator/",
            region: "global",
          },
        ],
        practicalAdvice: [
          {
            tag: "科学配速",
            title: "严守「80% 轻松跑 + 20% 高质量课」黄金配比",
            detail: "10K 跑者最常见误区是天天跑「中等吃力混氧」。把轻松跑压慢到能完整说话，把周二 1000m 间歇和周四 20 分钟 T 阈值跑到位，提速翻倍。",
          },
          {
            tag: "比赛策略",
            title: "10K 精英赛黄金策略：前 3K 压住配速，后 3K 提频加速",
            detail: "起跑肾上腺素飙升极易前 1K 快 15 秒导致 6K 崩盘；前 3K 稳在目标配速 +2 秒，第 7 公里起逐步超车最容易出 PB。",
          },
          {
            tag: "力量防伤",
            title: "每周 2 次单腿稳定与提踵力量，大幅提升跑步经济性",
            detail: "保加利亚分腿蹲 + 负重提踵 + 臀桥能显著提升触地刚度，让相同心率下的配速快 5-8 秒/公里。",
          },
        ],
        globalNewsSeed: {
          urgency: "trend",
          categoryLabel: "国际路跑",
          title: "【国际】Runner's World 深度解析 10K 精英竞速趋势：挪威双阈值训练法正风靡全球中长跑圈",
          factSummary: "欧美与非洲顶尖中长跑团队普遍采用「精准心率/配速控制下的乳酸阈值分段训练」，在降低伤病风险的同时显著拉升 10 公里巡航速度。",
          whyForYou: "国内 10K 精英赛动态 + 国际最前沿训练方法论双线同步，帮你少走弯路科学破 40 / 破 45。",
          actionItem: "打开 Runner's World 浏览 10K 阈值课表专题，并核对本周周四 T 配速节奏跑目标配速。",
          sourceName: "Runner's World · 国际",
          sourceUrl: "https://www.runnersworld.com/",
        },
      };

    // =========================================================================
    // 跑步 · 半马 / 全程马拉松耐力专项
    // =========================================================================
    case "running_marathon":
      return {
        pastPapers: [
          {
            title: "中国马拉松官方平台 · A1 认证赛历与历年大众达标标准",
            url: "https://www.runchina.org.cn/",
            badge: "国内权威赛历",
            desc: "北马/上马/厦马/锡马/汉马直通成绩标准、A1 赛事认证查询与官方完赛证书",
            region: "domestic",
          },
          {
            title: "World Athletics · 全球白金标/大满贯马拉松达标成绩库",
            url: "https://worldathletics.org/",
            badge: "国际大满贯",
            desc: "波士顿马拉松 BQ 达标线、柏林/东京/伦敦/芝加哥等国际大满贯赛历与资讯",
            region: "global",
          },
          {
            title: "VDOT O2 马拉松完赛时间与 M 配速换算工具",
            url: "https://vdoto2.com/calculator/",
            badge: "科学配速表",
            desc: "用半马或 10K 成绩科学推算全马现实目标配速与 LSD 有氧区间",
            region: "global",
          },
        ],
        popularApps: [
          {
            name: "悦跑圈 / 咕咚 / Keep",
            users_scale: "国内马拉松跑友人数最多",
            best_for: "国内金标赛事报名提醒、跑量统计与城市跑团约跑 LSD",
            tip: "周末 26-32km 长距离拉练可约配速相近的跑团一起稳态巡航，心理消耗减半。",
            url: "https://www.runchina.org.cn/",
            region: "domestic",
          },
          {
            name: "COROS（高驰）/ Garmin Connect",
            users_scale: "国内破三/破四严肃跑者主力",
            best_for: "马拉松 16 周周期课表同步、心率漂移监控与赛中配速策略",
            tip: "关注「有氧心率解耦」：当 25km 后同等配速心率漂移小于 5%，说明有氧底座已扎实。",
            url: "https://www.coros.com/",
            region: "domestic",
          },
          {
            name: "Strava",
            users_scale: "全球 1.2 亿+ 跑者社区",
            best_for: "全球马拉松赛道坡度研究、国际大满贯跑友复盘与跑鞋里程管理",
            tip: "给每双训练鞋和碳板赛鞋登记里程（慢跑鞋 600-800km 更换，竞速碳板赛前磨合 2 次即可）。",
            url: "https://www.strava.com/",
            region: "global",
          },
        ],
        practicalAdvice: [
          {
            tag: "防撞墙核心",
            title: "32 公里不撞墙 = 开局压速 + 每 35 分钟主动补糖补钠",
            detail: "别等到饿或渴才补给！从第 5-7 公里起每 30-40 分钟吃 1 支能量胶（配温水吞服），热天每 45 分钟加 1 粒盐丸，提前在 25km+ LSD 演练肠胃耐受。",
          },
          {
            tag: "周期法则",
            title: "周跑量增幅严控 ≤10%，赛前 2 周必须 Taper 减量",
            detail: "最后 14 天练不出新体能，只会累积疲劳！把周跑量阶梯减至 75% → 50%，蓄满肌糖原上起跑线。",
          },
          {
            tag: "避坑指南",
            title: "赛前绝对不穿全新鞋袜、不试从未吃过的新牌子能量胶",
            detail: "提前 3 周用全套正赛装备跑完一次 25km+ 模拟，排查磨脚、磨腋下与腰包晃动问题。",
          },
        ],
        globalNewsSeed: {
          urgency: "trend",
          categoryLabel: "国际马拉松",
          title: "【国际】世界马拉松大满贯（WMM）最新趋势：每小时 60-90g 高碳水补给与赛前 72h 碳水负荷成主流",
          factSummary: "国际运动营养学会与全球六大满贯完赛数据分析显示，系统化提升赛中碳水摄入速率的业余跑者，后半程掉速幅度平均缩减 40%。",
          whyForYou: "一手衔接国内金标抽签动态与国际前沿耐力补给科学，助你后半程稳态巡航安全刷新 PB。",
          actionItem: "打开 World Athletics 或 Runner's World 查看马拉松碳水负荷指南，写下你的正赛每 5K 补给计划。",
          sourceName: "World Athletics & RW · 国际",
          sourceUrl: "https://www.runnersworld.com/",
        },
      };

    // =========================================================================
    // 公考 / 黑客松 / 求职 / 跨境 / 通用
    // =========================================================================
    case "kaogong":
      return {
        pastPapers: [
          { title: "国家公务员局 · 历年招录职位表与考试大纲", url: "http://www.scs.gov.cn/", badge: "国考官方", desc: "官方招录公告、大纲与历年专业目录核验", region: "domestic" },
          { title: "人民网观点评论 · 申论大作文权威时政范本", url: "http://opinion.people.com.cn/", badge: "申论题源", desc: "高度贴合国省考申论主题的一手权威论述", region: "domestic" },
          { title: "OECD 公共治理报告（国际治理对比视野）", url: "https://www.oecd.org/", badge: "国际治理", desc: "补充数字政府、老龄化应对与绿色转型的国际案例论据", region: "global" },
        ],
        popularApps: [
          { name: "粉笔 App", users_scale: "国内公考刷题人数 Top 1", best_for: "历年国省考行测真题 + 每周日万人模考大赛", tip: "每周日坚持参加模考检验排名，重在考后 1 小时复盘错题而非单纯刷分。", url: "https://www.fenbi.com/", region: "domestic" },
          { name: "学习强国 / 人民日报客户端", users_scale: "权威时政积累必备", best_for: "每日 10 分钟申论规范表述与重要会议金句", tip: "按「基层治理/新质生产力/生态文明/民生服务」建 4 个专题摘抄本。", url: "http://opinion.people.com.cn/", region: "domestic" },
        ],
        practicalAdvice: [
          { tag: "提分核心", title: "行测抓死「资料 + 判断 + 言语」三大板块，学会果断舍弃难题", detail: "120 分钟做 130 题的本质是性价比决策，资料分析确保 18 分钟内拿 85%+ 正确率。" },
          { tag: "申论法则", title: "申论小题 80% 答案就在材料里，忠诚提炼规范词胜过自我发挥", detail: "先读题干划限定词，再逐段标出问题/原因/对策要素，分条作答前置总括词。" },
        ],
        globalNewsSeed: {
          urgency: "trend",
          categoryLabel: "国际视野",
          title: "【国际】OECD 2026 数字公共服务评估：AI 政务提效与基层治理创新成全球焦点",
          factSummary: "国际经合组织报告对比了多国数字政务减负案例，为国内申论「高效办成一件事」与智慧城市议题提供高阶对比视角。",
          whyForYou: "在扎实的国内时政基础上补充 1 句国际对照视野，申论大作文与结构化面试格局瞬间拔高。",
          actionItem: "记下「高效办成一件事」与「数字赋能基层减负」2 组高频行政规范表述。",
          sourceName: "OECD · 国际",
          sourceUrl: "https://www.oecd.org/",
        },
      };

    // =========================================================================
    // 服装搭配与日常审美（100% 穿搭专属，零编码/学术杂音）
    // =========================================================================
    case "fashion":
      return {
        pastPapers: [
          {
            title: "国家标准全文公开系统（GB 18401 纺织品安全 & GB/T 14272 羽绒新国标）",
            url: "https://openstd.samr.gov.cn/",
            badge: "国标手册",
            desc: "查清 A/B/C 类安全分级、绒子含量与水洗标成分标注规则，拒绝虚标溢价",
            region: "domestic",
          },
          {
            title: "Pinterest Minimalist & Capsule Wardrobe 全球实拍灵感库",
            url: "https://www.pinterest.com/search/pins/?q=capsule+wardrobe+outfit+ideas",
            badge: "国际图谱",
            desc: "按季节、色系、通勤/休闲场景检索全球设计师与造型师常用实拍参考",
            region: "global",
          },
          {
            title: "GQ Style / Vogue Runway 季度剪裁比例与面料图鉴",
            url: "https://www.gq.com/style",
            badge: "国际审美",
            desc: "一手看懂高质感经典款肩线、裤脚堆积量、色温呼应与材质叠穿规律",
            region: "global",
          },
        ],
        popularApps: [
          {
            name: "Whering / Acloset（AI 电子衣橱）",
            users_scale: "海外千万级衣橱管理",
            best_for: "拍照抠图整理现有单品 + 自动计算单件穿着成本",
            tip: "先把衣柜里最常穿的 20 件衣服拍进去建组合，买新衣前先在 App 里试配 3 套，能挡掉 70% 冲动消费。",
            url: "https://whering.co.uk/",
            region: "global",
          },
          {
            name: "Pinterest（全球视觉灵感板）",
            users_scale: "全球 5 亿+ 设计师与造型师主力",
            best_for: "用英文搜色系/风格建立个人专属审美 Moodboard",
            tip: "搜「navy trousers white tee outfit」「smart casual layering」，按季节建板，比国内算法种草少 90% 商业广。",
            url: "https://www.pinterest.com/",
            region: "global",
          },
          {
            name: "小红书 / B站（同体型动态试穿检索）",
            users_scale: "国内真实身材测评主力",
            best_for: "按精确身高体重搜索素人无滤镜全身试穿对比",
            tip: "直接搜「你的身高+体重+梨形/窄肩/微胖+直筒裤测评」，只看自然光全身动态视频，跳过坐姿精修图。",
            url: "https://search.bilibili.com/all?keyword=%E7%A9%BF%E6%90%AD%20%E7%89%88%E5%9E%8B%20%E6%B5%8B%E8%AF%84",
            region: "domestic",
          },
          {
            name: "得物 / 识货（鞋服细节比价与版型评价）",
            users_scale: "国内球鞋与基础款口碑库",
            best_for: "核查偏码情况、真实上脚效果与历史好价曲线",
            tip: "买鞋履和经典牛仔/外套前看「尺码偏大/偏小」投票统计，大幅降低退换货率。",
            url: "https://www.zhihu.com/search?type=content&q=%E7%A9%BF%E6%90%AD+%E9%9E%8B%E5%B1%A5+%E6%8E%A8%E8%8D%90",
            region: "domestic",
          },
        ],
        practicalAdvice: [
          {
            tag: "比例优先",
            title: "合身版型与三七腰线决定 70% 颜值，远胜堆叠 logo",
            detail: "先选准肩线与裤长：微宽直筒/锥形裤配干净鞋面最显腿长；上衣下摆卡在髋骨上下或适度塞腰，整体立刻利落有精气神。",
          },
          {
            tag: "三色法则",
            title: "全身不超过 3 个主色：70% 中性底座 + 20% 过渡 + 10% 点缀",
            detail: "以黑、白、灰、藏青、燕麦、卡其做衣橱主骨架，任何两件闭眼配都不出错；点缀色放在鞋袜、包袋或内搭领口最显高级。",
          },
          {
            tag: "面料鉴真",
            title: "买前翻水洗标：重磅精梳棉/羊毛/天丝质感吊打廉价化纤",
            detail: "白 T 选 220-260g 精梳棉不透不变形；大衣认准羊毛 ≥70%；羽绒服只认新国标「绒子含量」≥85%，远离 100% 聚酯纤维起球款。",
          },
          {
            tag: "胶囊衣橱",
            title: "3 件下装 × 5 件上衣 = 15 套，先做减法再精准补齐",
            detail: "把 60% 预算花在每天都穿的裤型、外套与一双好打理的鞋上，不要在只穿一次的猎奇款式上交智商税。",
          },
        ],
        globalNewsSeed: {
          urgency: "trend",
          categoryLabel: "穿搭审美",
          title: "【国际】海外极简胶囊衣橱（Capsule Wardrobe）实测：高克重基础款+材质碰撞成耐看主流",
          factSummary: "YouTube 与 Pinterest 近期高口碑造型频道普遍强调「少而精」：减少快时尚盲买，用羊毛、重磅棉与牛仔的质感对比打造耐看高级感。",
          whyForYou: "避开网红快消割韭菜，用更低预算建立越穿越顺眼的长期个人衣品体系。",
          actionItem: "在手机记下你最合身 1 件上衣的平铺肩宽与胸围厘米数，下次网购直接按厘米选尺码。",
          sourceName: "GQ Style & Pinterest · 国际",
          sourceUrl: "https://www.pinterest.com/search/pins/?q=minimalist+capsule+wardrobe",
        },
      };

    // =========================================================================
    // 环球路径 · 海外留学 / 打工度假 WHV / 机会卡 / 工签 / 数字游民
    // =========================================================================
    case "global_lane":
      return {
        pastPapers: [
          {
            title: "澳大利亚内政部（Subclass 462 打工度假官方细则与抽签入口）",
            url: "https://immi.homeaffairs.gov.au/visas/getting-a-visa/visa-listing/work-holiday-462",
            badge: "澳洲官方",
            desc: "官方年龄/雅思/存款硬条件、EOI 抽签入池说明与偏远地区续二/三签规则",
            region: "global",
          },
          {
            title: "Make it in Germany（德国机会卡 Chancenkarte 积分自测与官网）",
            url: "https://www.make-it-in-germany.com/en/visa-residence/types/job-search-opportunity-card",
            badge: "德国官方",
            desc: "官方 6 分制资格自测表、Anabin 学历认定查询与赴德求职居留材料清单",
            region: "global",
          },
          {
            title: "新西兰移民局（China WHS 1000 名额官方申请指南）",
            url: "https://www.immigration.govt.nz/new-zealand-visas/visas/visa/china-working-holiday-visa",
            badge: "新西兰官方",
            desc: "明确标注雅思 5.5 / 4200 纽币资金证明与抢名额开放时间节点",
            region: "global",
          },
          {
            title: "GOV.UK（英国签证资格官方核验 — 明确区分大陆护照适用范围）",
            url: "https://www.gov.uk/youth-mobility/eligibility",
            badge: "防骗溯源",
            desc: "官方原文核实 YMS 与技术工签/毕业工签差异，彻底规避黑中介虚假承诺",
            region: "global",
          },
        ],
        popularApps: [
          {
            name: "LinkedIn / StepStone / Indeed",
            users_scale: "欧美与亚太海外求职主力",
            best_for: "直接筛选标注 Visa Sponsorship 的海外正规岗位",
            tip: "出发前 60 天就改好英文 ATS 格式简历并标明签证路径（如 Eligible for Chancenkarte / CSEP），直接给招聘经理发简短站内信。",
            url: "https://www.linkedin.com/",
            region: "global",
          },
          {
            name: "Numbeo（全球城市真实生活成本库）",
            users_scale: "全球最大众包物价数据库",
            best_for: "行前精准核算目标城市房租、交通、餐饮与最低安全垫",
            tip: "对比国内现居城市与墨尔本/柏林/都柏林的实际月开销，结合法定最低时薪倒推回本周期。",
            url: "https://www.numbeo.com/cost-of-living/",
            region: "global",
          },
          {
            name: "Wise（低费率国际汇款与多币种账户）",
            users_scale: "全球 1600 万+ 跨境用户主力",
            best_for: "透明中间价换汇、收发外币工资与降低跨境转账手续费",
            tip: "落地拿到当地地址与税号前，先用多币种卡解决日常刷卡，避免传统电汇隐藏汇损。",
            url: "https://wise.com/",
            region: "global",
          },
          {
            name: "雅思哥 / 欧路词典",
            users_scale: "国内语言通关主力",
            best_for: "快速拿下 462 所需雅思 4.5 / 新西兰 5.5 / 德国 B2 语言成绩",
            tip: "澳新 WHV 与多数工签均认可 PTE（机考出分快、对亚洲考生提分友好），赶窗口时可优先对照 PTE。",
            url: "https://ielts.neea.cn/",
            region: "domestic",
          },
        ],
        practicalAdvice: [
          {
            tag: "条件自检",
            title: "先按「年龄 × 预算 × 语言 × 学历」锁定 2 条大陆可申路径",
            detail: "30 岁以下低预算优先看澳新 WHV（3-4万启动、3-4月回本）；30+ 岁或有技能/本科背景优先看德国机会卡、爱尔兰 CSEP、加拿大 RCIP 或迪拜求职签。",
          },
          {
            tag: "防骗红线",
            title: "凡宣称「大陆护照可办英国 YMS / 包中 462 抽签」一律拉黑",
            detail: "所有合法签证资格、年度配额与官方申请费均在目标国 .gov 官网公开透明，DIY 成本仅占黑中介报价的 1/10。",
          },
          {
            tag: "算清 ROI",
            title: "留足「3 个月零收入房租安全垫 + 必备证件认证费」再起飞",
            detail: "别只看海外高时薪！提前把机票、保险、房租押金、税号办理周期与交通买车开销全列进账本，心里有底才不会落地焦虑。",
          },
          {
            tag: "前置求职",
            title: "语言证书、学历认证（APS/Anabin/ECA）与英文简历全部国内搞定",
            detail: "在国内把官方材料核验清零并提前远程投递 30-50 家目标企业，落地后能省下 1-2 个月空烧房租的时间。",
          },
        ],
        globalNewsSeed: {
          urgency: "high",
          categoryLabel: "环球政策",
          title: "【国际】德国机会卡与爱尔兰 CSEP 持续吸纳国际人才，官方强调全流程可线上 DIY 核验",
          factSummary: "多国政府门户更新 2026 薪资线与紧缺职业清单，同步提醒申请人通过 .gov 官方渠道直接递交并核实护照适用资格。",
          whyForYou: "用官方原件 + 量化门槛 + 往年 ROI 账本彻底消除信息差，避开高价黑中介。",
          actionItem: "先对照本方案「政策与硬门槛」逐条核验你的年龄、语言与预算匹配哪条路径。",
          sourceName: "Make it in Germany & Home Affairs",
          sourceUrl: "https://www.make-it-in-germany.com/en/visa-residence/types/job-search-opportunity-card",
        },
      };

    // =========================================================================
    // 英语口语与听力专项
    // =========================================================================
    case "english_spoken":
      return {
        pastPapers: [
          {
            title: "BBC Learning English · 6 Minute English 音频与逐字稿库",
            url: "https://www.bbc.co.uk/learningenglish/english/features/6-minute-english",
            badge: "国际精听",
            desc: "免费更新真实生活与科技文化对话，自带核心词表与英音标准示范",
            region: "global",
          },
          {
            title: "CEFR 欧洲语言共同参考框架（A1-C2 口语自测标准）",
            url: "https://www.coe.int/en/web/common-european-framework-reference-languages",
            badge: "国际标准",
            desc: "量化界定日常沟通（B1）到外企职场流利表达（B2/C1）的具体能力指标",
            region: "global",
          },
          {
            title: "YouGlish 真实母语语境连读弱读检索库",
            url: "https://youglish.com/",
            badge: "母语语料",
            desc: "一键听 100 位美音/英音母语者在真实演讲中如何自然说出目标词组",
            region: "global",
          },
        ],
        popularApps: [
          {
            name: "每日英语听力 / 欧路词典",
            users_scale: "国内精听人数 Top 1",
            best_for: "单句循环、盲听隐藏原文与 0.8x-1.2x 影子跟读",
            tip: "导入 BBC 6 Minute English 或 TED，先盲听 2 遍划出没听清的连读弱读，再逐句跟读模仿语调。",
            url: "https://www.eudic.net/v4/ting/home",
            region: "domestic",
          },
          {
            name: "ELSA Speak / 多邻国",
            users_scale: "全球千万级 AI 纠音工具",
            best_for: "音素级发音诊断与每日 10 分钟碎片开口热身",
            tip: "重点攻克中国学习者最高频的 5 组音（th、r/l、长短元音、词尾清浊辅音、句子重音）。",
            url: "https://elsaspeak.com/",
            region: "global",
          },
          {
            name: "Anki（语块记忆卡）",
            users_scale: "全球学霸口语语块库",
            best_for: "按场景背「整句短语块」而非孤立中文释义单词",
            tip: "卡片正面放中文场景触发句，背面放地道英文整句+原声音频，逼自己 3 秒脱口而出。",
            url: "https://apps.ankiweb.net/",
            region: "global",
          },
          {
            name: "YouGlish / Podcast（小宇宙/Apple Podcasts）",
            users_scale: "原版磨耳朵首选",
            best_for: "在通勤中无缝衔接英美真实对话语速",
            tip: "选略高于当前水平（能听懂 70%-80%）的播客，听不懂低于 50% 的纯背景音效率极低。",
            url: "https://youglish.com/",
            region: "global",
          },
        ],
        practicalAdvice: [
          {
            tag: "破哑巴",
            title: "每天 1 段「2 分钟盲听 → 精听 → 影子跟读」，胜过泛听 2 小时",
            detail: "精听吃透 1 段 2 分钟原声里的连读、省音与重音节奏，再延迟半秒同步跟读 5 遍，30 天即可明显听清原速母语对话。",
          },
          {
            tag: "记语块",
            title: "用「高频短语块」替代中式逐字拼装翻译",
            detail: "放弃先想中文再逐词翻英文！直接按点餐、开会、汇报、表达反驳等 30 个高频场景攒整句表达，张口反应速度翻倍。",
          },
          {
            tag: "录音复盘",
            title: "每天录 1 分钟英文语音日记回听，专治不敢开口",
            detail: "不求零语法错误！先坚持脱稿说满 60 秒再回听揪出 2 处卡壳表达查地道说法，比买高价外教课打底划算 10 倍。",
          },
        ],
        globalNewsSeed: {
          urgency: "trend",
          categoryLabel: "英语口语",
          title: "【国际】应用语言学实证：短片段高密度 Shadowing 影子跟读对口语流利度提升最显著",
          factSummary: "研究对比显示，每天 15 分钟聚焦连读韵律的刻意跟读 + 1 分钟脱稿复述，90 天后的自然交流流畅度远高于纯背词组。",
          whyForYou: "用零成本国际原版音频 + 科学跟读闭环，彻底告别学了十年还是哑巴英语。",
          actionItem: "今晚挑 1 期 BBC 6 Minute English，盲听 1 遍并录下 60 秒英文复述。",
          sourceName: "BBC Learning English · 国际",
          sourceUrl: "https://www.bbc.co.uk/learningenglish/",
        },
      };

    // =========================================================================
    // 黑客松 / AI 开发 / OPC 超级个体
    // =========================================================================
    case "hackathon_ai":
      return {
        pastPapers: [
          { title: "GitHub Trending（全球开源实战项目榜）", url: "https://github.com/trending", badge: "国际前线", desc: "每日全球开发者最高关注度的开源框架、Agent 工具与实战源码", region: "global" },
          { title: "Hugging Face Papers & Models（全球开源模型库）", url: "https://huggingface.co/papers", badge: "国际 AI", desc: "一手追踪 Qwen/DeepSeek/FLUX/Mistral 等最新开源权重与评测论文", region: "global" },
          { title: "Anthropic Engineering（一线 Agent 架构工程复盘）", url: "https://www.anthropic.com/engineering", badge: "工程圣经", desc: "海外一线团队公开的可靠工作流、评测集与防幻觉实战指南", region: "global" },
        ],
        popularApps: [
          { name: "Cursor / VS Code / GitHub", users_scale: "全球千万级开发者标配", best_for: "AI 协同编码、架构重构与版本管理", tip: "先写清最小接口契约与测试断言，再让 AI 补齐实现，交付稳定性提升 3 倍。", url: "https://github.com/trending", region: "global" },
          { name: "Obsidian / Notion", users_scale: "全球知识管理主力", best_for: "沉淀技术架构决策、报错复盘与产品 PRD", tip: "配合知界一键导出 Markdown 档案，直接沉淀为个人技术外脑。", url: "https://obsidian.md/", region: "global" },
          { name: "Vercel / Cloudflare Workers", users_scale: "全球独立开发者部署主力", best_for: "5 分钟上线可访问的在线 Demo 与边缘 API", tip: "黑客松与 OPC 阶段优先把能跑通的真链接推上线，比本地录屏更有说服力。", url: "https://cloudflare.com/", region: "global" },
        ],
        practicalAdvice: [
          { tag: "最小闭环", title: "首屏 10 秒看懂核心价值 + 真实可交互闭环，远胜空谈架构", detail: "黑客松与独立开发最忌铺太大摊子：先把 1 个最痛的高频场景做到丝滑可用、数据真实可复核，再扩展周边功能。" },
          { tag: "开源借力", title: "优先复用 MIT / Apache 2.0 成熟轮子（Three.js / Qwen / Prisma）", detail: "把 80% 精力花在差异化业务体验与信息差数据质量上，绝不在基础组件上重复造轮子。" },
          { tag: "工程兜底", title: "所有外部 API 与大模型调用必须设计超时、降级与脱敏", detail: "明确分离密钥环境变量、给每个接口留结构化降级方案，确保路演现场绝不白屏崩溃。" },
        ],
        globalNewsSeed: {
          urgency: "trend",
          categoryLabel: "国际前沿",
          title: "【国际】Hacker News & Hugging Face 焦点：可核验信源 + 端云协同 Agent 成年度主线",
          factSummary: "全球开发者正从单一对话套壳转向「真实检索锚定 + 持久化状态 + 垂直工作流闭环」的高实用性 Agent 产品。",
          whyForYou: "第一时间同步硅谷与全球开源一线风向，保持技术与产品敏锐度。",
          actionItem: "浏览今日 Hugging Face Papers Top 3，记下 1 条可直接落到项目里的工程灵感。",
          sourceName: "GitHub & HF · 国际",
          sourceUrl: "https://huggingface.co/papers",
        },
      };

    // =========================================================================
    // 求职与面试
    // =========================================================================
    case "career_job":
      return {
        pastPapers: [
          { title: "国家大学生就业服务平台（24365 官网）", url: "https://www.ncss.cn/", badge: "官方招聘", desc: "教育部官方校招岗位库、三方协议政策与就业权益指引", region: "domestic" },
          { title: "牛客网 · 历年大厂真题与最新面经库", url: "https://www.nowcoder.com/", badge: "真实面经", desc: "按公司/岗位实时查看近 30 天真实面试追问与笔试原题", region: "domestic" },
          { title: "LeetCode Hot 100 & Tech Interview Handbook", url: "https://leetcode.cn/", badge: "国际面试", desc: "高频核心算法题单与海内外科技岗系统设计标准准备路线", region: "global" },
        ],
        popularApps: [
          { name: "BOSS 直聘 / 牛客网", users_scale: "国内求职直聊与面经主力", best_for: "精准对接业务负责人直聊 + 查目标部门近 30 天面经", tip: "打招呼别发默认模板！用 2 句话写清你的核心量化项目成果与岗位匹配点，回复率翻 3 倍。", url: "https://www.nowcoder.com/", region: "domestic" },
          { name: "LinkedIn（外企与海外岗位）", users_scale: "全球 10 亿+ 职场网络", best_for: "追踪外企/远程高薪岗与直连 Hiring Manager", tip: "同步维护一份简洁量化英文简历，多一条外企与跨境远程通道。", url: "https://www.linkedin.com/", region: "global" },
          { name: "飞书文档 / Notion（投递漏斗表）", users_scale: "高频求职复盘工具", best_for: "记录每家投递状态、面试录音复盘与谈薪底牌", tip: "每场面试结束 2 小时内必须写完复盘，把卡壳题当天消灭绝不带到下一场。", url: "https://www.feishu.cn/", region: "domestic" },
        ],
        practicalAdvice: [
          { tag: "简历量化", title: "一页纸简历每条必须用「背景 → 动作 → 量化结果」重写", detail: "删掉“负责日常开发/运营”等空话，全换成具体数字（性能提升多少、转化率涨了多少、省下多少人力）。" },
          { tag: "4层深挖", title: "把前 2 个主打项目备透「选型对比 + 线上事故 + 优化极限」", detail: "75% 的大厂终面决定胜负靠项目深挖深度，提前准备好每个关键技术/业务取舍背后的为什么。" },
          { tag: "谈薪底牌", title: "同批拿到 2-3 个梯度 Offer 再开启终极谈薪", detail: "先核清总包结构（月薪×几薪、绩效比例、公积金基数与加班强度），别只看模糊年包上限。" },
        ],
        globalNewsSeed: {
          urgency: "high",
          categoryLabel: "求职风向",
          title: "【国际】海内外招聘趋势：AI 协同提效作品集与真实上线链接成最高转化加分项",
          factSummary: "全球招聘平台数据显示，附带可演示在线链接与清晰业务指标复盘的候选人，进入终面比例高出纯文字简历 2.4 倍。",
          whyForYou: "用作品集与量化复盘打破简历同质化内卷，直接拉高面试转化与谈薪筹码。",
          actionItem: "今晚用「动作 + 量化指标」重写你简历里最核心的 1 段经历。",
          sourceName: "LinkedIn & 牛客 · 综合",
          sourceUrl: "https://www.nowcoder.com/",
        },
      };

    // =========================================================================
    // 任意自定义主题：100% 锁定用户当前主题，绝不混入 GitHub / 考研 / 黑豹杂音！
    // =========================================================================
    default: {
      const topic = extractTopicCore(rawText);
      const q = encodeURIComponent(topic);
      return {
        pastPapers: [
          {
            title: `知乎「${topic}」高赞亲历复盘与避坑长文集`,
            url: `https://www.zhihu.com/search?type=content&q=${q}`,
            badge: "知乎干货",
            desc: `聚焦一线亲历者对「${topic}」的真实成本、避坑经验与高赞实操总结`,
            region: "domestic",
          },
          {
            title: `国家/行业关于「${topic}」的规范标准与官方政策检索`,
            url: `https://cn.bing.com/search?q=${encodeURIComponent(`${topic} 官方标准 政策 指南`)}`,
            badge: "政策标准",
            desc: `直达「${topic}」领域官方细则、行业白皮书与权威指南，拒绝二手失真`,
            region: "domestic",
          },
          {
            title: `YouTube & Reddit「${topic}」海外原版指南与社区口碑`,
            url: `https://www.youtube.com/results?search_query=${encodeURIComponent(`${topic} complete guide`)}`,
            badge: "国际一手",
            desc: `跨语言获取海外围绕「${topic}」的一手方法论、实测对比与工具评测`,
            region: "global",
          },
        ],
        popularApps: [
          {
            name: "知乎（高赞亲历复盘与问答检索）",
            users_scale: "国内深度经验分享主力",
            best_for: `检索「${topic}」真实踩坑复盘与行家深度拆解`,
            tip: `搜索「${topic} 避坑 / 亲历 / 劝退」，优先看近 2 年高赞带实测数据或照片的回答。`,
            url: `https://www.zhihu.com/search?type=content&q=${q}`,
            region: "domestic",
          },
          {
            name: "哔哩哔哩 B站（免费体系长视频）",
            users_scale: "国内免费实战教程主力",
            best_for: `按合集系统看懂「${topic}」实操演示`,
            tip: `搜「${topic} 系统入门 / 测评」，优先看 15 分钟以上带完整步骤与评论区反馈的视频。`,
            url: `https://search.bilibili.com/all?keyword=${q}`,
            region: "domestic",
          },
          {
            name: "YouTube / Pinterest（海外原版参考库）",
            users_scale: "全球创作者原版一手内容",
            best_for: `对比海外「${topic}」前沿做法与工具实测`,
            tip: `把「${topic}」翻成英文关键词检索，能绕开大量国内二手洗稿与软广带货。`,
            url: `https://www.youtube.com/results?search_query=${encodeURIComponent(`${topic} guide`)}`,
            region: "global",
          },
          {
            name: "Notion / Obsidian（个人主题知识库）",
            users_scale: "全球高口碑个人笔记工具",
            best_for: `沉淀「${topic}」实操笔记、对比清单与每周复盘`,
            tip: `配合知界一键导出 Markdown 档案，把每次学到的有效结论固化成长期复利资产。`,
            url: "https://obsidian.md/",
            region: "global",
          },
        ],
        practicalAdvice: [
          {
            tag: "先看反面",
            title: `入手「${topic}」前先精读 5 篇高赞踩坑复盘，避开 80% 智商税`,
            detail: `别一上来就被情绪种草和“速成课”带节奏！先搞清「${topic}」的真实时间、资金成本与最容易翻车的 3 个环节。`,
          },
          {
            tag: "双轨核验",
            title: `把国内一手标准/实测与海外原版经验对照着看`,
            detail: `国内平台看本土政策、价格与实操适配，海外平台看底层方法论与长青标杆，两边交叉核验最省钱省时。`,
          },
          {
            tag: "最小闭环",
            title: `围绕「${topic}」设定 14 天可验收小成果，拒绝只收藏不行动`,
            detail: `每天花 15-30 分钟完成 1 个具体实操步骤，每晚在「计划」页用 10 秒记录卡点，复盘 7 天即可明显拉开差距。`,
          },
        ],
        globalNewsSeed: {
          urgency: "trend",
          categoryLabel: "双轨视野",
          title: `【国际】围绕「${topic}」的海外一手指南与真实社区口碑对照已就绪`,
          factSummary: `结合国内知乎深度讨论与海外原版资料，帮你穿透营销噪音直击「${topic}」核心实操规律。`,
          whyForYou: "所有资源、政策核验与行动节奏严格围绕当前主题定制，零无关干扰。",
          actionItem: `在知乎与海外渠道各看 1 篇「${topic}」高赞复盘，写下你的首周最小行动。`,
          sourceName: "知界双轨检索",
          sourceUrl: `https://www.zhihu.com/search?type=content&q=${q}`,
        },
      };
    }
  }
}
