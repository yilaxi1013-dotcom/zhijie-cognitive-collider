import type { PastExperienceItem, PolicyThresholdItem } from "./types";

/**
 * 从用户自然语言输入中提取干净的 4-14 字核心主题词，避免兜底模块出现无关赛道内容。
 */
export function extractTopicCore(rawText: string): string {
  const firstLine = (rawText || "").split(/\r?\n|（定制偏好/)[0].trim();
  const stripped = firstLine
    .replace(
      /^(我想|我要|帮我|请问|请帮我|系统提升|系统学好|系统学习|学习|了解一下|想学|准备|计划|如何|怎么)/g,
      ""
    )
    .replace(/(请区分.*|给我推荐.*|推荐.*|攻略.*|方案.*|怎么选.*|有什么.*)$/g, "")
    .replace(/[，。！？、；：,.!?;:]+$/g, "")
    .trim();
  return (stripped || firstLine || "个人目标探索").slice(0, 16);
}

export interface PolicyAndExperiencePack {
  policyRules: PolicyThresholdItem[];
  pastExperiences: PastExperienceItem[];
}

/**
 * 权威政策/硬门槛 + 往年亲历经验复盘知识库（借鉴「环球小径」官方溯源、门槛量化与防坑警示框架，覆盖全赛道）
 */
export function getDomainPolicyAndExperience(
  trackId: string,
  rawText = ""
): PolicyAndExperiencePack {
  switch (trackId) {
    // =========================================================================
    // 服装搭配与日常审美
    // =========================================================================
    case "fashion":
      return {
        policyRules: [
          {
            title: "国家纺织品安全技术规范 GB 18401（贴身衣物分级）",
            badge: "国标规范",
            threshold: "A类婴幼儿 · B类直接接触皮肤 · C类非直接接触",
            detail:
              "贴身 T 恤、衬衫、针织衫吊牌必须标明 GB 18401 B 类或 A 类；若内搭仅标 C 类或无完整成分水洗标，甲醛与色牢度风险高，建议直接退货。",
            url: "https://openstd.samr.gov.cn/",
            region: "domestic",
          },
          {
            title: "羽绒服新国标 GB/T 14272-2021（绒子含量替代含绒量）",
            badge: "面料鉴真",
            threshold: "绒子含量 ≥85%-90% · 明确标明充绒克数与蓬松度",
            detail:
              "新国标实施后，合格羽绒服必须标注「绒子含量」而非模糊的「含绒量」；低于 50% 绒子含量不能称作羽绒服，冬季通勤建议选 90% 白鸭绒/鹅绒、充绒 150g+。",
            url: "https://openstd.samr.gov.cn/",
            region: "domestic",
          },
          {
            title: "网购服饰 7 天无理由退换 + 实测平铺尺码核验法",
            badge: "消费维权",
            threshold: "保留吊牌完整 · 优先核对肩宽/胸围/衣长厘米数",
            detail:
              "《消费者权益保护法》保障网购服饰 7 天无理由退货；下单前别只看 S/M/L，直接对比自己最合身旧衣的平铺肩宽与胸围，实测误差超过 3cm 或成分虚标可申请退一赔三或全额运费险退换。",
            url: "https://www.samr.gov.cn/",
            region: "domestic",
          },
        ],
        pastExperiences: [
          {
            year_tag: "2024-2025 实测复盘",
            title: "网购翻车 80% 来自「精修棚拍图 + 身高滤镜」，看动态视频最稳",
            takeaway:
              "多位知乎与 B 站穿搭老手复盘：180cm/55kg 模特穿啥都像高定，普通身材选款必须优先看评论区「同身高体重实拍」和 B 站自然光全身动态走动视频，重点看裤裆褶皱、肩线是否塌陷。",
            pitfall_warning:
              "警惕小红书/短视频里「99 元穿出老钱风」「平替大牌羊绒」带货链接，300 元以下号称 100% 羊绒/真丝的 95% 含大量聚酯纤维或再生纤维。",
          },
          {
            year_tag: "胶囊衣橱 30 天经验",
            title: "先断舍离再做「3 下装 × 5 上衣 = 15 套」低成本高质感改造",
            takeaway:
              "连续 3 年最有效的普通人升级路径：先盘点衣柜里最常穿的 10 件基础款，用黑/白/灰/藏青/卡其建立 70% 中性底座，只补齐合身直筒裤、硬挺外套与 1 双干净鞋履，月置装费普遍下降 40%-50%。",
            pitfall_warning:
              "切忌按单品冲动买「设计感很强但搭不了任何旧衣服」的孤品，买任何新衣前先在脑中配出至少 3 套现有衣柜组合。",
          },
          {
            year_tag: "面料与克重老手心得",
            title: "同样是白 T 和卫衣，克重与支数直接决定显贵还是像睡衣",
            takeaway:
              "夏季白 T 选 220g-260g 精梳棉（不透点、领口双针螺纹不变形）；秋冬大衣认准羊毛含量 ≥70%（纯涤纶极易静电起球）；裤装垂坠感优先选高支精纺羊毛混纺、重磅斜纹棉或莱赛尔天丝。",
            pitfall_warning:
              "洗护不当是毁衣服第一元凶：真丝、羊毛、重磅针织绝对不要高温烘干，深浅色首洗分开防串色。",
          },
        ],
      };

    // =========================================================================
    // 环球路径：海外留学 / 打工度假 WHV / 工签 / 数字游民（融合 Global Lane 信息差体系）
    // =========================================================================
    case "global_lane":
      return {
        policyRules: [
          {
            title: "澳大利亚 462 打工度假签证（Subclass 462 · 抽签制）",
            badge: "大陆可申 · 5000名额/年",
            threshold: "18-30岁 · 雅思4.5(或PTE等效) · 高等教育2年+ · 约5000澳元存款",
            detail:
              "中国大陆每年 5,000 个名额，现行采用官方 EOI 抽签机制（入池费约 25 澳元）；获签后可合法全职工作 12 个月，完成指定偏远地区工作可续二签、三签。全部流程均可在澳洲内政部官网 DIY。",
            url: "https://immi.homeaffairs.gov.au/visas/getting-a-visa/visa-listing/work-holiday-462",
            region: "global",
          },
          {
            title: "新西兰中国打工度假计划（China WHS）",
            badge: "大陆可申 · 1000名额/年",
            threshold: "18-30岁 · 雅思5.5(托福46/PTE42) · 高中及以上 · 4200纽币资金",
            detail:
              "每年固定开放 1,000 个名额（先到先得拼手速）；单雇主工作上限通常为 6 个月，总停留 12 个月，支持旅游、农场/酒店/专业短期工作与体验海外生活。",
            url: "https://www.immigration.govt.nz/new-zealand-visas/visas/visa/china-working-holiday-visa",
            region: "global",
          },
          {
            title: "德国机会卡（Chancenkarte / AufenthG §20a 求职居留）",
            badge: "无需提前拿Offer",
            threshold: "认可学历/2年职教 + 德语A1或英语B2 · 自保金(约1.2万欧/年) · 积分制",
            detail:
              "2024 年起德国正式落地的新政：无需提前拿到雇主 Offer 即可赴德求职最长 1 年（找到匹配工作可续延至 2 年或直转蓝卡/工签），期间允许每周合法打工 20 小时及 2 周试工，35 岁以下积分优势明显。",
            url: "https://www.make-it-in-germany.com/en/visa-residence/types/job-search-opportunity-card",
            region: "global",
          },
          {
            title: "爱尔兰关键技能就业许可（CSEP）& 阿联酋迪拜求职访问签",
            badge: "无年龄上限",
            threshold: "爱尔兰：紧缺职业Offer + 21个月转Stamp 4永居｜迪拜：60-120天无担保求职",
            detail:
              "爱尔兰 CSEP 覆盖软件/AI/医药/工程等高薪紧缺岗，21 个月即可脱离雇主限制拿 Stamp 4 长期居留；阿联酋求职签允许本科+技能 1-3 级或世界前 500 毕业生免担保入境 60/90/120 天找工作。",
            url: "https://enterprise.gov.ie/en/what-we-do/workplace-and-skills/employment-permits/permit-types/critical-skills-employment-permit/",
            region: "global",
          },
          {
            title: "⚠️ 防骗红牌警示：英国 YMS & 新加坡 WHP（大陆普通路径暂不适用）",
            badge: "⚠️防中介诈骗",
            threshold: "英国 YMS 仅含港澳台等 13 地（不含大陆护照）｜新加坡 WHP 限指定海外高校",
            detail:
              "官方核验明确：2026 年英国青年流动计划（YMS）未对中国大陆护照开放；新加坡 Work Holiday Pass 仅认可澳/法/德/港/日/荷/新/瑞/英/美高校在校或毕业生。凡声称「大陆护照可保签」的均为高价黑中介套路，正规路径请走学生签+毕业工签或雇主担保。",
            url: "https://www.gov.uk/youth-mobility/eligibility",
            region: "global",
          },
        ],
        pastExperiences: [
          {
            year_tag: "2024-2025 ROI 账本实录",
            title: "打工度假（澳/新）真实账本：前期投入 3-4 万，通常 3-4 个月回本",
            takeaway:
              "历年亲历者复盘数据：签证+机票+保险+落地首月房租启动资金约 3 万-4.5 万人民币；澳洲法定最低时薪已超 AUD 24（咖啡/仓储/肉厂/农场旺季周薪 AUD 1000-1500），克制消费下 1 年净结余常见在 8 万-15 万人民币。",
            pitfall_warning:
              "最大隐性成本是「落地空窗期房租 + 偏远地区二手车购置/保险」，千万不要没考语言或只带 1 万块裸飞落地。",
          },
          {
            year_tag: "欧洲求职与机会卡复盘",
            title: "先在国内过 APS 学历核验 + 远程投递 50 封简历，再订机票",
            takeaway:
              "2024-2025 德国机会卡与爱尔兰工签上岸者共性经验：提前用 Anabin 查清院校 H+ 认证状态，考出雅思 6.5/B2 或德语 B1，出发前 2 个月在 LinkedIn / StepStone 约好首轮视频面，落地烧钱周期直接砍半。",
            pitfall_warning:
              "欧洲很多中小企业虽用英语办公但极看重本地税号/住址注册（Anmeldung），落地前两周必须优先搞定合法可落户房源。",
          },
          {
            year_tag: "黑中介避坑血泪史",
            title: "凡是「包中抽签」「内部名额」「免语言直出工签」100% 是坑",
            takeaway:
              "政府官网签证费与审理周期完全透明：澳洲 462 抽签由系统随机抽取，没有任何机构有后台名额；所有材料清单、表格填写指南均可直接对照移民局官网原文件自己核验。",
            pitfall_warning:
              "切勿把护照原件交给无资质中介，转账前务必在对应国家官方政府域名（.gov.au / .govt.nz / .gov.uk / .gov.ie / .de）交叉核实项目存在性与最新费用。",
          },
        ],
      };

    // =========================================================================
    // 英语口语与听力（日常/职场/进阶）
    // =========================================================================
    case "english_spoken":
      return {
        policyRules: [
          {
            title: "CEFR 欧洲语言共同参考框架（A1-C2 口语/听力硬标准）",
            badge: "国际标准",
            threshold: "B1 日常独立沟通 · B2 职场流畅辩论 · C1 专业自如表达",
            detail:
              "告别模糊的「英语不错」，用国际通用 CEFR 量表自测当前档位：职场外企/海外面试通常要求达到 B2（相当于雅思 6.0-6.5），能听懂原速新闻并就复杂话题即时展开正反讨论。",
            url: "https://www.coe.int/en/web/common-european-framework-reference-languages",
            region: "global",
          },
          {
            title: "英美原版公开音频与发音标准库（BBC / VOA / 剑桥词典）",
            badge: "免费官源",
            threshold: "零学费 · 每日 20 分钟原速精听 + 跟读输入",
            detail:
              "BBC Learning English、VOA Learning English 与 Cambridge Dictionary 均免费提供英美双音标、真实语境例句和逐字稿，完全无需花数千元买二手录播课。",
            url: "https://www.bbc.co.uk/learningenglish/",
            region: "global",
          },
        ],
        pastExperiences: [
          {
            year_tag: "2024-2025 影子跟读实测",
            title: "哑巴英语破局核心：90 天「1.0x 精听 + 延迟半秒影子跟读」",
            takeaway:
              "大量国内非英语专业冲到流利口语的亲历者一致复盘：背 1 万个单词依然张不开嘴，真正管用的是每天选 2 分钟原声片段（如美剧/播客/YouTube），先盲听找连读弱读，再逐句模仿语调直到肌肉记忆。",
            pitfall_warning:
              "警惕「只开着美剧当背景音磨耳朵」的伪勤奋——听不懂的声音放 1000 小时仍是白噪音，必须配「可理解输入 + 逐句复述」。",
          },
          {
            year_tag: "外教与口语课避坑",
            title: "先用录音自测 + 免费语伴/AI 纠音打底，别一上来充上万元课包",
            takeaway:
              "基础低于 B1 时买昂贵一对一外教，80% 时间都在听外教聊天自己只会说 Yes/Right；先用 30 天打磨高频 30 个生活/工作话题的 1 分钟自述录音，能顺畅输出后再找真人纠错效率翻 3 倍。",
            pitfall_warning:
              "不要死磕「完美零口音」而羞于开口，全球职场最看重的是「语调清晰、重音准确、逻辑直白」，而非模仿伦敦腔。",
          },
        ],
      };

    // =========================================================================
    // 考研 408 / 通用考研
    // =========================================================================
    case "kaoyan_408":
    case "kaoyan_general":
      return {
        policyRules: [
          {
            title: "全国硕士研究生招生工作管理规定（研招网唯一官网）",
            badge: "教育部政策",
            threshold: "9月简章 · 10月预报名/正式网报 · 11月网上确认 · 12月下旬初试",
            detail:
              "所有招生简章、统考科目调整（如改考 408）、推免生拟录取名单与调剂系统均以研招网（yz.chsi.com.cn）及目标院校研究生院官网为准；网上确认未通过将直接失去考试资格。",
            url: "https://yz.chsi.com.cn/",
            region: "domestic",
          },
          {
            title: "推免比例与复试权重核验规则",
            badge: "选校红线",
            threshold: "重点核查「总拟招 - 推免实录 = 统考真实名额」与复试占比(30%-50%)",
            detail:
              "顶尖 985/211 热门院系推免占比常超 50%-70%，且复试机试/综合面试权重普遍上调；选校必须用目标院系近 3 年拟录取名单剔除推免与专项计划后评估真实统考名额。",
            url: "https://yz.chsi.com.cn/",
            region: "domestic",
          },
        ],
        pastExperiences: [
          {
            year_tag: "近 3 年高分上岸复盘",
            title: "考研不是拼谁坐图书馆 14 小时，而是拼「真题二刷精度 + 数学/专业课硬分」",
            takeaway:
              "知乎与王道论坛历年一战上岸者复盘：80% 落榜生败在「前期看网课太爽、动笔做真题太晚」，10 月前必须完成一轮真题并建立按错因分类的活页错题本，专业课与数学占总分 300/500 分，决定生杀大权。",
            pitfall_warning:
              "严防 9 月院校临时改考自命题/统考 408 却浑然不知，也不要轻信「保过协议班」与高价内部押题密卷。",
          },
          {
            year_tag: "复试与调剂教训",
            title: "初试考完别躺平到出分，压线逆袭全靠提前准备复试项目与代码机试",
            takeaway:
              "2024-2025 调剂系统开放仅 12 小时黄金窗口，历年成功捡漏上岸的考生都在出分前就做好了个人简历、成绩单、英语自我介绍与 5 所梯度调剂院校清单。",
            pitfall_warning:
              "切忌只刷偏题怪题忽略基础计算准确率，考场 3 小时高压下，稳拿基础与中档题即可超越 85% 对手。",
          },
        ],
      };

    // =========================================================================
    // 雅思 / 托福 / 四六级
    // =========================================================================
    case "ielts":
    case "toefl":
    case "cet46":
      return {
        policyRules: [
          {
            title:
              trackId === "ielts"
                ? "雅思单科重考（One Skill Retake）与机考出分新政"
                : trackId === "toefl"
                ? "新版 2 小时托福 iBT 题型与 MyBest Scores 拼分政策"
                : "全国四六级（CET-4/6）报考资格、口试与电子成绩报告单规则",
            badge: "官方考务政策",
            threshold:
              trackId === "ielts"
                ? "机考 3-5 天出分 · 支持 60 天内单科重考（需先核对目标校是否认可）"
                : trackId === "toefl"
                ? "总时长缩至 2 小时内 · Academic Discussion 替代独立写作 · 4-8 天出分"
                : "6月/12月一年两考 · 425 分以上视为过线 · 教育部官网永久查电子版",
            detail:
              trackId === "ielts"
                ? "优先选择机考可享受极速出分与字数统计红利；若仅写作或口语差 0.5 分，可查询目标大学官网是否接受 OSR 单科重考，节省重考全科精力。"
                : trackId === "toefl"
                ? "ETS 已全面启用 2 小时精简版托福，听力与阅读更紧凑，写作取消传统 300 词长文改考 10 分钟学术讨论；报名前务必查清目标项目是否接受拼分。"
                : "四级需达到 425 分方可报考六级；听力播放完毕立刻收答题卡 1，必须提前练熟边听边涂卡节奏。",
            url:
              trackId === "ielts"
                ? "https://ielts.org/"
                : trackId === "toefl"
                ? "https://www.ets.org/toefl/"
                : "https://cet-bm.neea.edu.cn/",
            region: trackId === "cet46" ? "domestic" : "global",
          },
        ],
        pastExperiences: [
          {
            year_tag: "近 3 年出分规律",
            title: "死磕官方真题同义替换表，比盲刷 20 套机构预测题提分快 3 倍",
            takeaway:
              "高分上岸考生共同经验：阅读和听力 85% 的考点本质都是「题干关键词 ↔ 原文同义改写」；把近 5 套真题里每一组错题同义替换整理进 Anki，2 周就能看到正确率跃升。",
            pitfall_warning:
              trackId === "ielts"
                ? "避开 1/5/9 月换题季前 10 天首考；切忌背烂大街的口语模板被考官直接判 5.5 模板分。"
                : "切忌只背单词书却不听音频、不卡表练整套卷，临场节奏崩盘是失分最大杀手。",
          },
        ],
      };

    // =========================================================================
    // 公考
    // =========================================================================
    case "kaogong":
      return {
        policyRules: [
          {
            title: "国家/省级公务员招录年龄、应届生身份与基层工作经历核验",
            badge: "招录政策",
            threshold: "常规 18-35 岁（应届硕博可放宽至 40 岁）· 核准专业代码与政治面貌",
            detail:
              "国考通常 10 月报名、11 月底笔试；应届生身份（含择业期内未缴社保口径各省有差异）是最大竞争红利，报岗前务必逐字核对《专业指导目录》及是否限户籍/基层 2 年经历。",
            url: "http://www.scs.gov.cn/",
            region: "domestic",
          },
        ],
        pastExperiences: [
          {
            year_tag: "历年进面复盘",
            title: "考得好不如报得巧：行测保三大块 80%+，选岗死盯「三不限避雷」",
            takeaway:
              "历年进面考霸共性：最后两天盯紧报名人数比再交表，尽量用足专业/学历/党员/应届限制条件筛掉 90% 竞争者；行测 120 分钟果断先拿资料分析+判断+言语，数量关系挑 5 道送分题做。",
            pitfall_warning:
              "警惕数万元「不过全退协议班」的退费周期与霸王条款，免费历年真题 + 系统复盘远胜盲目报大班。",
          },
        ],
      };

    // =========================================================================
    // 跑步与田径（短跑 / 10K / 马拉松）
    // =========================================================================
    case "running_sprint":
    case "running_middle":
    case "running_marathon":
      return {
        policyRules: [
          {
            title: "中国田协 A1/A2 认证赛事与大众选手等级达标标准",
            badge: "田协标准",
            threshold: "A1 级赛事成绩方计入中国马拉松官网排名与北马/上马/锡马直通资格",
            detail:
              "想用成绩直通头部金标马拉松或申报大众精英级（如男子全马 3:10 / 女子 3:30 档），报名前务必在 runchina.org.cn 核验该赛事是否具备 A1 类赛道认证与芯片净计时资质。",
            url: "https://www.runchina.org.cn/",
            region: "domestic",
          },
        ],
        pastExperiences: [
          {
            year_tag: "近 3 年破 PB 复盘",
            title: "80% 慢跑打有氧底座 + 20% 高质量强度课，最忌「天天中等配速垃圾跑量」",
            takeaway:
              "大量破 40（10K）与破三（全马）严肃跑者复盘：心率二区轻松跑敢慢下来，间歇日和乳酸阈值课才能顶上去；赛前 14 天严格 Taper 减量 + 提前演练能量胶补给，后半程稳态不掉速。",
            pitfall_warning:
              "周跑量单周暴增超 15% 是髂胫束综合征与足底筋膜炎头号诱因；正赛绝对不穿未经 2 次磨合的全新碳板鞋。",
          },
        ],
      };

    // =========================================================================
    // AI / 黑客松 / 超级个体 / 跨境 / 求职
    // =========================================================================
    case "hackathon_ai":
    case "career_job":
    case "ecommerce":
      return {
        policyRules: [
          {
            title:
              trackId === "career_job"
                ? "高校毕业生就业协议（三方）与《劳动合同法》试用期硬规范"
                : trackId === "ecommerce"
                ? "跨境电商平台合规、知识产权专利检索与欧美 VAT/GPSR 法规"
                : "开源协议（MIT / Apache 2.0 / GPL）与 AI 生成内容合规指引",
            badge: "合规与权益",
            threshold:
              trackId === "career_job"
                ? "试用期工资 ≥ 转正 80% · 1-3 年合同试用期不超 2 个月 · 核验五险一金基数"
                : trackId === "ecommerce"
                ? "上架前必查 USPTO/EUIPO 商标与外观专利 · 欧盟站需备齐欧代/GPSR 标识"
                : "商用优先选 MIT / Apache 2.0 · 保护用户 API 密钥绝不硬编码入仓库",
            detail:
              trackId === "career_job"
                ? "谈薪与签 Offer 时务必白纸黑字确认基本月薪、年终奖口径（是否写进合同）、公积金缴纳比例与毁约金条款，避免口头画饼。"
                : trackId === "ecommerce"
                ? "近两年亚马逊与 TikTok Shop 对外观侵权和欧洲产品安全法规（GPSR）封店极严，选品测款阶段先花 10 分钟在商标局官网自查可省数万元货损。"
                : "在黑客松与 OPC 独立开发中，优先选用 MIT / Apache 2.0 许可的开源组件与权重（如 Qwen、Three.js），明确标注数据源与 AI 免责边界。",
            url:
              trackId === "career_job"
                ? "https://www.ncss.cn/"
                : trackId === "ecommerce"
                ? "https://www.cifnews.com/"
                : "https://choosealicense.com/",
            region: trackId === "hackathon_ai" ? "global" : "domestic",
          },
        ],
        pastExperiences: [
          {
            year_tag: "2024-2025 实战复盘",
            title:
              trackId === "career_job"
                ? "大厂面试 75% 考察「核心项目 4 层深挖」，光背八股文已很难过终面"
                : trackId === "ecommerce"
                ? "小单测款 + 看清广告 ACOS 与退货率，别用首单重仓压死现金流"
                : "真能跑通的最小闭环 Demo + 清晰信息差价值，远胜 PPT 宏大叙事",
            takeaway:
              trackId === "career_job"
                ? "牛客与知乎近一年 Offer 收割者复盘：把简历前 2 个项目打磨成「业务痛点 → 技术选型对比 → 压测瓶颈 → 上线量化收益」四段式故事，比盲刷 500 道冷门算法题转化率高一倍。"
                : trackId === "ecommerce"
                ? "新手跨境 90% 亏损源于没算清头程海运+FBA仓储+退货销毁+CPC 竞价的真实净利润率；先用轻小件低退货类目跑通首单正向现金流再扩品。"
                : "历届黑客松与 OPC 盈利产品共同特征：切入一个高频具体痛点，首屏 10 秒看懂核心能力，配真实数据与可复核溯源，避免华而不实的空壳页面。",
            pitfall_warning:
              "警惕只看成功者幸存者偏差截图，任何投入前先跑出最小可行验证（MVP）与真实成本账本。",
          },
        ],
      };

    // =========================================================================
    // 任意自定义主题：100% 锁定用户当前主题，绝不混入无关编码/考研链接！
    // =========================================================================
    default: {
      const topic = extractTopicCore(rawText);
      const q = encodeURIComponent(topic);
      return {
        policyRules: [
          {
            title: `「${topic}」国家/行业官方标准与最新政策核验`,
            badge: "一手政策",
            threshold: `以官方公告/行业标准文件为准 · 警惕过期攻略与二手搬运`,
            detail: `在投入时间或资金学习「${topic}」前，先检索当年最新行业规范、准入门槛或官方公示细则，把核心硬条件（费用、周期、资质、售后/退费规则）一次核清。`,
            url: `https://cn.bing.com/search?q=${encodeURIComponent(`${topic} 最新政策 标准 官方`)}`,
            region: "domestic",
          },
          {
            title: `「${topic}」海外一手指南与国际实践对照`,
            badge: "国际信息差",
            threshold: `对比国内外方法论与工具生态 · 绕开国内溢价套壳`,
            detail: `直接对照海外原版指南与社区口碑，能迅速看清「${topic}」领域哪些是真正被长期验证的底层原则，哪些只是国内营销号制造的焦虑伪需求。`,
            url: `https://www.reddit.com/search/?q=${q}`,
            region: "global",
          },
        ],
        pastExperiences: [
          {
            year_tag: "近 2 年亲历复盘",
            title: `从零上手「${topic}」：先看高赞踩坑复盘，再搭最小行动闭环`,
            takeaway: `知乎高赞亲历者普遍总结：切入「${topic}」最省钱省时的顺序是——先花 1 天精读 5 篇真实踩坑长文摸清全貌，再挑 1-2 个免费高口碑工具连续实操 14 天，最后才按需为稀缺环节付费。`,
            pitfall_warning: `警惕一上来就买高价「速成训练营 / 一键神器 / 内部资料包」，绝大多数核心入门知识在知乎、B站与 YouTube 都有高质量免费一手资源。`,
          },
          {
            year_tag: "老手避坑清单",
            title: `给「${topic}」做一次真实时间与预算账本，拒绝盲目囤收藏`,
            takeaway: `把大目标拆成每周可验收的 1 个具体输出件（实操笔记、对比清单或作品小样），比囤积 100G 网盘教程有效 10 倍。`,
            pitfall_warning: `每晚花 10 秒在「计划」页记录今天卡住你的 1 个真实问题，连续复盘 7 天即可看到明显进步。`,
          },
        ],
      };
    }
  }
}
