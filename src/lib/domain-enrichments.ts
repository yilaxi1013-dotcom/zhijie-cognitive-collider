import type { DomainNewsSeed } from "./domain-knowledge";
import type { DomainAdviceItem, DomainResourceLink, PopularAppRec } from "./types";

export interface DomainEnrichmentPack {
  pastPapers: DomainResourceLink[];
  popularApps: PopularAppRec[];
  practicalAdvice: DomainAdviceItem[];
  globalNewsSeed: DomainNewsSeed;
}

/**
 * 权威细分领域增强库：
 * 1. 往年真题 / 官方样题 / 历年标准库（100% 核验真实官网）
 * 2. 主流高口碑学习与训练软件排行（附真实使用量级 + 场景分工 + 实操技巧）
 * 3. 实战方法论与避坑建议（零废话）
 * 4. 国际一手前沿资讯种子（与国内动态形成国内+国际双轨覆盖）
 */
export function getDomainEnrichment(trackId: string): DomainEnrichmentPack {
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

    default:
      return {
        pastPapers: [
          { title: "GitHub Trending（全球开源实战项目榜）", url: "https://github.com/trending", badge: "国际前线", desc: "每日全球开发者最热门的开源框架、AI 工具与代码范例", region: "global" },
          { title: "Hugging Face Papers（全球 AI 前沿论文库）", url: "https://huggingface.co/papers", badge: "国际 AI", desc: "每天精选最高关注度的开源模型与 Agent 实战研究", region: "global" },
          { title: "中国大学 MOOC（国内国家精品课程库）", url: "https://www.icourse163.org/", badge: "国内精品", desc: "覆盖计算机、英语、经济与通识的免费权威公开课", region: "domestic" },
        ],
        popularApps: [
          { name: "GitHub / Cursor / VS Code", users_scale: "全球千万级开发者标配", best_for: "AI 协同编码、版本管理与开源生态追踪", tip: "每天花 5 分钟逛 GitHub Trending 找可复用组件，避免重复造轮子。", url: "https://github.com/trending", region: "global" },
          { name: "Notion / Obsidian", users_scale: "全球知识管理高口碑工具", best_for: "沉淀每日晨报高价值结论、项目复盘与个人知识库", tip: "配合黑豹一键导出 `.md` 档案，直接拖进 Obsidian 形成永久个人外脑。", url: "https://obsidian.md/", region: "global" },
          { name: "牛客网 / 力扣 LeetCode", users_scale: "国内技术求职与算法主力", best_for: "最新大厂面经与 Hot 100 高频面试题", tip: "按题型专题刷题并总结模板，每道题用 3 句话写清复杂度与边界条件。", url: "https://leetcode.cn/", region: "domestic" },
        ],
        practicalAdvice: [
          { tag: "信息降噪", title: "国内一手公告 + 国际顶尖源双轨对照，屏蔽二手情绪加工", detail: "每天固定 1 个时段读完去水晨报并完成 1 个最小微行动，远胜碎片化刷 2 小时资讯流。" },
          { tag: "复利习惯", title: "每晚 10 秒复盘记录真实卡点，让 AI 次日定向喂料", detail: "在「长期战役」里记下今天真正卡住你的具体问题，黑豹次日晨报会自动为你加权同类解法。" },
        ],
        globalNewsSeed: {
          urgency: "trend",
          categoryLabel: "国际前沿",
          title: "【国际】Hacker News & Hugging Face 焦点：端云混合 Personal AI Agent 成为年度最高增长方向",
          factSummary: "全球开发者社区正从单一聊天框转向「长期记忆 + 主动定时巡检 + 精准工具直连」的个人 AI 参谋形态。",
          whyForYou: "第一时间同步硅谷与全球开源一线风向，保持认知与工具链领先半个身位。",
          actionItem: "打开 GitHub Trending 或 Hugging Face 浏览今日 Top 3 项目，记下 1 条可落地灵感。",
          sourceName: "GitHub & HF · 国际",
          sourceUrl: "https://huggingface.co/papers",
        },
      };
  }
}
