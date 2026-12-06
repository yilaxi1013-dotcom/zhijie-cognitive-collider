import { detectDomainTrack } from "./domain-knowledge";
import { extractTopicCore } from "./knowledge-policies";
import { searchLiveWebForTopic } from "./live-search";
import { callConfiguredLlmJson, type UserRuntimeLlmOverride } from "./llm-router";
import type { CreatorPlatformRec } from "./types";

function buildCreatorSearchUrl(name: string, platform: string, topic: string): string {
  const q = encodeURIComponent((name || topic).trim().slice(0, 44));
  const p = (platform || "").toLowerCase();
  if (/知乎|zhihu/.test(p)) return `https://www.zhihu.com/search?type=people&q=${q}`;
  if (/b站|bilibili|哔哩/.test(p)) return `https://search.bilibili.com/all?keyword=${q}`;
  if (/小红书|xiaohongshu|rednote/.test(p)) return `https://www.xiaohongshu.com/search_result?keyword=${q}`;
  if (/youtube|油管/.test(p)) return `https://www.youtube.com/results?search_query=${q}`;
  if (/pinterest/.test(p)) return `https://www.pinterest.com/search/pins/?q=${q}`;
  if (/github/.test(p)) return `https://github.com/search?q=${q}`;
  if (/reddit/.test(p)) return `https://www.reddit.com/search/?q=${q}`;
  if (/instagram|ins\b/.test(p)) return `https://cn.bing.com/search?q=instagram+${q}`;
  if (/podcast|播客|小宇宙/.test(p)) return `https://cn.bing.com/search?q=podcast+${q}`;
  return `https://cn.bing.com/search?q=${encodeURIComponent(`${platform} ${name}`.slice(0, 48))}`;
}

/**
 * 丰富多批次精选博主池（每个赛道 10-12 位国内外不同细分风格博主，支持连续多次「换一批 / 换一个」永不重复）
 */
function getCuratedCreatorPool(trackId: string, topic: string): CreatorPlatformRec[] {
  const core = extractTopicCore(topic);
  switch (trackId) {
    case "fashion":
      return [
        {
          name: "知乎男装/女装高赞穿搭专栏",
          platform: "知乎",
          region: "domestic",
          specialty: "身材比例、版型面料与基础款胶囊衣橱",
          why_trust: "长文拆解版型与面料成分，少恰饭，适合建立底层穿搭审美",
          url: buildCreatorSearchUrl("穿搭 版型 面料 胶囊衣橱", "知乎", core),
        },
        {
          name: "B站同体型实穿测评 UP 主（素颜自然光）",
          platform: "B站",
          region: "domestic",
          specialty: "按身高体重对号入座的平价/通勤搭配",
          why_trust: "看全身动态视频而非精修图，直接避开买家秀翻车",
          url: buildCreatorSearchUrl("穿搭 显高 配色 通勤 测评", "B站", core),
        },
        {
          name: "Tim Dessaint（极简日常与叠穿）",
          platform: "YouTube",
          region: "global",
          specialty: "胶囊衣橱、色彩克制与基础款高级感",
          why_trust: "海外高口碑原版穿搭频道，专注剪裁、叠穿比例与耐看经典款",
          url: buildCreatorSearchUrl("Tim Dessaint minimalist style guide", "YouTube", core),
        },
        {
          name: "Pinterest Outfit Lookbook 灵感板",
          platform: "Pinterest",
          region: "global",
          specialty: "按季节/色系检索海量海外实拍街拍图库",
          why_trust: "全球设计师与造型师常用视觉检索库，搜英文色系关键词直接找灵感",
          url: buildCreatorSearchUrl("minimalist outfit lookbook", "Pinterest", core),
        },
        // 第二批新鲜轮换
        {
          name: "B站服装工艺与面料鉴真区（工厂/版师）",
          platform: "B站",
          region: "domestic",
          specialty: "拆解羽绒绒子含量、精梳棉克重与走线工艺",
          why_trust: "一线服装打版师与面料厂主讲真话，一眼识破溢价贴牌",
          url: buildCreatorSearchUrl("服装 面料 工艺 打版 测评 避坑", "B站", core),
        },
        {
          name: "小红书「一衣多穿」素人胶囊衣橱博主",
          platform: "小红书",
          region: "domestic",
          specialty: "10 件基础款搞定四季通勤与周末实穿",
          why_trust: "零品牌恰饭痕迹，全部用高频复穿旧衣示范低成本高级感",
          url: buildCreatorSearchUrl("胶囊衣橱 一衣多穿 通勤 素人穿搭", "小红书", core),
        },
        {
          name: "Lydia Tomlinson（色彩与身形比例公式）",
          platform: "YouTube",
          region: "global",
          specialty: "小个子与普通身材的黄金分割、三色配色演示",
          why_trust: "用左右对比图直观展示为什么差 2 厘米裤长质感完全不同",
          url: buildCreatorSearchUrl("Lydia Tomlinson style proportions tips", "YouTube", core),
        },
        {
          name: "Harry Has / Daniel Simmons（Clean Fit & 复古工装）",
          platform: "YouTube",
          region: "global",
          specialty: "宽松廓形平衡、鞋裤衔接与四季材质碰撞",
          why_trust: "实拍穿搭细节清晰，擅长用平价基础款穿出干净利落松弛感",
          url: buildCreatorSearchUrl("Harry Has Daniel Simmons outfits", "YouTube", core),
        },
        // 第三批新鲜轮换
        {
          name: "知乎鞋履/皮具/洗护保养深度答主",
          platform: "知乎",
          region: "domestic",
          specialty: "固特异皮鞋、百搭运动鞋与羊毛真丝防缩水洗护",
          why_trust: "聚焦长期耐用度与养护实操，让好衣服多穿 5 年不显旧",
          url: buildCreatorSearchUrl("皮鞋 穿搭 鞋履 羊毛 洗护 保养", "知乎", core),
        },
        {
          name: "B站色彩诊断与四季型人科普专栏",
          platform: "B站",
          region: "domestic",
          specialty: "冷暖肤色判别、低饱和莫兰迪与中性色调搭配",
          why_trust: "用真实肤色对比测光，避免盲目跟风显黑显土的流行色",
          url: buildCreatorSearchUrl("肤色 配色 穿搭 四季型人 显白", "B站", core),
        },
        {
          name: "Allison Bornstein（三词个人风格法）",
          platform: "YouTube",
          region: "global",
          specialty: "Three-Word Method 精准定位个人稳定审美风格",
          why_trust: "纽约明星造型师公开方法论，帮普通人彻底治好跟风乱买衣",
          url: buildCreatorSearchUrl("Allison Bornstein three word method style", "YouTube", core),
        },
        {
          name: "Derek Guy（经典男装剪裁与历史科普）",
          platform: "Reddit",
          region: "global",
          specialty: "西装肩线、大衣领型、牛仔丹宁与版型底层审美",
          why_trust: "海外公认最具深度的男装与面料文化评论者，干货密度极高",
          url: buildCreatorSearchUrl("Derek Guy menswear tailoring guide", "Reddit", core),
        },
      ];

    case "global_lane":
      return [
        {
          name: "知乎海外工签 / WHV / 欧洲求职亲历答主",
          platform: "知乎",
          region: "domestic",
          specialty: "真实资金账本、ROI 回本实录与黑中介拆坑",
          why_trust: "长文附官方政策原文截图与亲身税后收入明细，拒绝中介话术",
          url: buildCreatorSearchUrl("澳洲462 德国机会卡 海外求职 亲历 DIY", "知乎", core),
        },
        {
          name: "小红书签证 DIY 与海外落地账本博主",
          platform: "小红书",
          region: "domestic",
          specialty: "材料清单填表教程、抢名额实操与租房避雷",
          why_trust: "按最新月份检索刚获签/刚落地同龄人的真实时间线与开销",
          url: buildCreatorSearchUrl("WHV 德国机会卡 DIY 签证 账本", "小红书", core),
        },
        {
          name: "Reddit r/IWantOut 全球移居与工签社区",
          platform: "Reddit",
          region: "global",
          specialty: "各国签证门槛、本地税率与真实就业现状讨论",
          why_trust: "零国内中介滤镜，直接看目标国居民与外籍员工无滤镜评价",
          url: buildCreatorSearchUrl("IWantOut Germany Opportunity Card Ireland CSEP", "Reddit", core),
        },
        {
          name: "YouTube 欧洲/澳新官方政策与物价实拍频道",
          platform: "YouTube",
          region: "global",
          specialty: "柏林/悉尼/都柏林真实房租超市物价与求职复盘",
          why_trust: "实景镜头还原生活开销与职场文化，穿透滤镜看清真实利弊",
          url: buildCreatorSearchUrl("Germany Chancenkarte Australia WHV 462 guide", "YouTube", core),
        },
        // 第二批新鲜轮换
        {
          name: "B站欧陆免学费硕博 / APS 审核 DIY 攻略组",
          platform: "B站",
          region: "domestic",
          specialty: "德国/北欧/法国公立高校低预算 DIY 申请全流程",
          why_trust: "手把手演示学校官网网申与 APS 面试真题，省下 3-5 万中介费",
          url: buildCreatorSearchUrl("德国 留学 DIY APS 机会卡 免学费", "B站", core),
        },
        {
          name: "知乎数字游民与全球远程高薪岗位专栏",
          platform: "知乎",
          region: "domestic",
          specialty: "海外远程外包/全职通道、跨境收款与税务合规",
          why_trust: "分享真实平台单价、英文异步协作经验与各国数字游民签对比",
          url: buildCreatorSearchUrl("数字游民 远程工作 海外 Remote 税务", "知乎", core),
        },
        {
          name: "Simple Germany（德国生活与机会卡英语官感指南）",
          platform: "YouTube",
          region: "global",
          specialty: "德国落户 Anmeldung、医保、税级与机会卡实操",
          why_trust: "专注外国人落地德国的全部官方流程，细节更新极快",
          url: buildCreatorSearchUrl("Simple Germany Opportunity Card Chancenkarte", "YouTube", core),
        },
        {
          name: "Nomad List / Reddit r/digitalnomad 远程社区",
          platform: "Reddit",
          region: "global",
          specialty: "全球 30+ 热门远程城市真实生活成本、网速与治安评分",
          why_trust: "全球远程工作者一手众包真实体验，随时核对最新签证变化",
          url: buildCreatorSearchUrl("digitalnomad visa cost of living", "Reddit", core),
        },
      ];

    case "english_spoken":
    case "ielts":
    case "toefl":
    case "cet46":
      return [
        {
          name: "知乎英语高分亲历者与语言学答主",
          platform: "知乎",
          region: "domestic",
          specialty: "听力精听方法、真题同义替换与提分避坑",
          why_trust: "真实考分复盘与工具横向实测，避开贩卖焦虑的速成课",
          url: buildCreatorSearchUrl("英语 口语 听力 精听 雅思 复盘", "知乎", core),
        },
        {
          name: "B站英语连读弱读与原声精讲 UP 主",
          platform: "B站",
          region: "domestic",
          specialty: "美音/英音连读规律与电影播客逐句精听",
          why_trust: "免费体系长视频丰富，弹幕纠错与倍速跟读体验极佳",
          url: buildCreatorSearchUrl("英语 口语 连读 弱读 影子跟读", "B站", core),
        },
        {
          name: "English with Lucy / Rachel's English",
          platform: "YouTube",
          region: "global",
          specialty: "地道英音/美音口腔发声机制与高频地道搭配",
          why_trust: "千万级母语教师原版频道，发音讲解细致无搬运失真",
          url: buildCreatorSearchUrl("English with Lucy Rachel English pronunciation", "YouTube", core),
        },
        {
          name: "BBC Learning English / Luke's English Podcast",
          platform: "Podcast",
          region: "global",
          specialty: "真实常速听力磨耳朵与英美文化语境",
          why_trust: "全球公认零广告原版高质量音频，通勤碎片长期复利输入",
          url: buildCreatorSearchUrl("BBC Learning English Luke English Podcast", "YouTube", core),
        },
        // 第二批新鲜轮换
        {
          name: "B站外刊精读（经济学人/纽约客逻辑拆解）",
          platform: "B站",
          region: "domestic",
          specialty: "长难句切分、地道动词搭配与写作论据积累",
          why_trust: "直接带读国际顶尖外刊原文，一次打通阅读+写作高级表达",
          url: buildCreatorSearchUrl("经济学人 外刊 精读 英语 写作", "B站", core),
        },
        {
          name: "小红书雅思/口语自学者打卡与语料共享笔记",
          platform: "小红书",
          region: "domestic",
          specialty: "当季真实考场回忆、Part 2 个人故事串联法",
          why_trust: "看普通基础考生真实提分路径，避开昂贵 1v1 课包",
          url: buildCreatorSearchUrl("英语口语 影子跟读 雅思 7分 自学经验", "小红书", core),
        },
        {
          name: "Speak English With Vanessa（美式自然流利对话）",
          platform: "YouTube",
          region: "global",
          specialty: "日常真实高频句块、职场闲聊与跟读带练",
          why_trust: "语速自然亲切，每期配有可跟读复述的真实生活对话",
          url: buildCreatorSearchUrl("Speak English With Vanessa shadowing", "YouTube", core),
        },
        {
          name: "IELTS Advantage / E2 English（考官级评分拆解）",
          platform: "YouTube",
          region: "global",
          specialty: "逐项拆解 6.0 到 7.5+ 口写提分关键与常见失分点",
          why_trust: "严格对照官方评分标准示范真实高分作答，杜绝僵硬模板",
          url: buildCreatorSearchUrl("IELTS Advantage E2 English band 8", "YouTube", core),
        },
      ];

    case "hackathon_ai":
    case "career_job":
      return [
        {
          name: "知乎一线 AI 架构师与大厂面试官专栏",
          platform: "知乎",
          region: "domestic",
          specialty: "大模型 Agent 工程落地、系统设计与面试深挖复盘",
          why_trust: "实名一线研发写真实线上事故与取舍权衡，干货远胜营销号",
          url: buildCreatorSearchUrl("AI Agent 大模型 工程落地 架构 面试", "知乎", core),
        },
        {
          name: "B站跟李沐学 AI / 硬核源码拆解 UP 主",
          platform: "B站",
          region: "domestic",
          specialty: "论文精读、Transformer/Agent 源码级实战演示",
          why_trust: "从第一性原理讲透算法与工程实现，完全免费体系化",
          url: buildCreatorSearchUrl("李沐 AI Agent 源码 论文精读", "B站", core),
        },
        {
          name: "Andrej Karpathy（大模型底层第一性原理）",
          platform: "YouTube",
          region: "global",
          specialty: "从零手写 LLM、Tokenizer 与 AI 工程心智模型",
          why_trust: "全球公认最清晰的 AI 顶级布道者，每期都是必看经典",
          url: buildCreatorSearchUrl("Andrej Karpathy LLM deep dive", "YouTube", core),
        },
        {
          name: "AI Engineer / Fireship（海外一线工程与新工具速览）",
          platform: "YouTube",
          region: "global",
          specialty: "硅谷真实 Agent 生产架构大会分享与前端/全栈极速评测",
          why_trust: "零废话直击生产级最佳实践与海外开源生态最新动向",
          url: buildCreatorSearchUrl("AI Engineer World Fair Agents Fireship", "YouTube", core),
        },
        // 第二批新鲜轮换
        {
          name: "阮一峰科技爱好者周刊 / 少数派效率专栏",
          platform: "知乎",
          region: "domestic",
          specialty: "每周精选高信噪比开源项目、独立开发工具与行业趋势",
          why_trust: "坚持多年稳定筛选，极大降低全网淘金的时间成本",
          url: buildCreatorSearchUrl("独立开发 OPC AI工具 开源周刊", "知乎", core),
        },
        {
          name: "B站独立开发者与黑客松获奖项目拆解区",
          platform: "B站",
          region: "domestic",
          specialty: "48 小时 MVP 落地、出海变现与产品设计复盘",
          why_trust: "公开真实用户数据、踩坑成本与从 0 到 1 上线全记录",
          url: buildCreatorSearchUrl("独立开发 黑客松 产品 复盘 出海", "B站", core),
        },
        {
          name: "3Blue1Brown / ByteByteGo（可视化原理与系统设计）",
          platform: "YouTube",
          region: "global",
          specialty: "神经网络几何直觉与高并发分布式架构图解",
          why_trust: "天花板级动画可视化，10 分钟看懂复杂底层机制",
          url: buildCreatorSearchUrl("3Blue1Brown ByteByteGo system design", "YouTube", core),
        },
        {
          name: "Reddit r/LocalLLaMA & Hacker News",
          platform: "Reddit",
          region: "global",
          specialty: "开源模型量化实测、推理性价比与开发者无滤镜口碑",
          why_trust: "第一时间拿到 Qwen/DeepSeek/FLUX 真实显存与跑分反馈",
          url: buildCreatorSearchUrl("LocalLLaMA Qwen GGUF benchmark", "Reddit", core),
        },
      ];

    default:
      return [
        {
          name: `知乎「${core}」高赞一线亲历答主`,
          platform: "知乎",
          region: "domestic",
          specialty: `深度复盘「${core}」真实踩坑与长文横向对比`,
          why_trust: "按高赞筛选真实亲历者回答，一眼穿透表面宣传看清真实成本",
          url: buildCreatorSearchUrl(`${core} 避坑 亲历 经验`, "知乎", core),
        },
        {
          name: `B站「${core}」体系化免费实操 UP 主`,
          platform: "B站",
          region: "domestic",
          specialty: `手把手完整入门教程与无滤镜实测演示`,
          why_trust: "看高播放系列合集与真实评论区口碑，远离碎片营销号",
          url: buildCreatorSearchUrl(`${core} 系统入门 实测 教程`, "B站", core),
        },
        {
          name: `YouTube「${core}」海外原版深度频道`,
          platform: "YouTube",
          region: "global",
          specialty: `海外一手实操指南、前沿工具对比与长青方法论`,
          why_trust: "直接看原版一手长视频，比国内二手洗稿更新更快、细节更完整",
          url: buildCreatorSearchUrl(`${core} complete guide tutorial`, "YouTube", core),
        },
        {
          name: `Reddit「${core}」垂直社区精华帖`,
          platform: "Reddit",
          region: "global",
          specialty: `海外真实用户无滤镜评价、器材/工具口碑榜`,
          why_trust: "去中心化真实讨论，适合核验工具与方法是否真正有效",
          url: buildCreatorSearchUrl(core, "Reddit", core),
        },
        // 第二批新鲜轮换
        {
          name: `小红书「${core}」素人实测与避雷合集`,
          platform: "小红书",
          region: "domestic",
          specialty: `真实新手踩坑对比、平价替代清单与阶段打卡`,
          why_trust: "优先筛出零商业挂链的普通人长期使用对比笔记",
          url: buildCreatorSearchUrl(`${core} 避坑 实测 经验`, "小红书", core),
        },
        {
          name: `小宇宙 / 播客「${core}」深度对谈节目`,
          platform: "Podcast",
          region: "domestic",
          specialty: `一线从业者 1 小时深度访谈与行业内幕拆解`,
          why_trust: "通勤碎片时间听真内行聊真经验，远比刷短视频信息密度高",
          url: buildCreatorSearchUrl(`${core} 播客 访谈 经验`, "Podcast", core),
        },
        {
          name: `Pinterest「${core}」视觉灵感与图解库`,
          platform: "Pinterest",
          region: "global",
          specialty: `海外信息图、框架图谱与高质量案例灵感板`,
          why_trust: "一图胜千言，快速浏览全球创作者整理的可视化方法图谱",
          url: buildCreatorSearchUrl(`${core} guide infographic`, "Pinterest", core),
        },
        {
          name: `YouTube「${core}」进阶拆解与误区纠偏频道`,
          platform: "YouTube",
          region: "global",
          specialty: `专注剖析新手最常犯的 10 个隐性错误与进阶技巧`,
          why_trust: "直击痛点纠偏，帮你少走半年弯路",
          url: buildCreatorSearchUrl(`${core} mistakes tips advanced`, "YouTube", core),
        },
      ];
  }
}

export async function findFreshCreators(params: {
  topic: string;
  domainTrack?: string;
  scope?: "dual" | "domestic" | "global";
  excludeNames?: string[];
  count?: number;
  preferredRegion?: "domestic" | "global";
  llmConfig?: UserRuntimeLlmOverride;
}): Promise<{
  creators: CreatorPlatformRec[];
  isLiveAi: boolean;
  provider: string;
}> {
  const cleanTopic = (params.topic || "").trim() || "知识探索与成长";
  const count = Math.max(1, Math.min(6, params.count ?? 4));
  const excludeSet = new Set(
    (params.excludeNames || []).map((n) => n.trim().toLowerCase()).filter(Boolean)
  );
  const track =
    params.domainTrack && params.domainTrack !== "general_pro"
      ? params.domainTrack
      : detectDomainTrack(cleanTopic, "general_pro");
  const core = extractTopicCore(cleanTopic);

  // 第 1 步：并行轻检索实时网页，辅助云端模型发现全新真实博主/频道
  const liveSearch = await searchLiveWebForTopic(
    `${core} 高口碑 博主 UP主 频道 推荐`,
    { scope: params.scope || "dual" }
  ).catch(() => ({ results: [] }));

  const liveHint = liveSearch.results
    .slice(0, 5)
    .map((r, i) => `${i + 1}. [${r.region === "global" ? "国外" : "国内"}] ${r.title} (${r.url})`)
    .join("\n");

  const excludeLine =
    excludeSet.size > 0
      ? `【绝对禁止重复的已推荐名单（必须全部避开，换成全新博主或栏目）】：${Array.from(excludeSet)
          .slice(0, 20)
          .join("、")}`
      : "";

  const regionRule =
    params.preferredRegion === "domestic"
      ? `只推荐 ${count} 位【国内】高口碑平台博主（知乎/B站/小红书/小宇宙播客）。`
      : params.preferredRegion === "global"
      ? `只推荐 ${count} 位【国外】高口碑原版频道（YouTube/Pinterest/Instagram/Podcast/Reddit）。`
      : `严格推荐 ${count} 位全新博主：其中一半为国内平台（知乎/B站/小红书），一半为国外原版平台（YouTube/Pinterest/Reddit/Podcast）。`;

  const sysPrompt = `你是《知界》的全球高口碑博主与信息源猎手。请严格围绕用户主题「${core}」重新发掘一批**全新且不重复**的高口碑博主/频道/专栏，严格输出合法 JSON：
{
  "creators": [
    {
      "name": "具体真实博主/频道或细分专栏名(22字内)",
      "platform": "知乎/B站/小红书/YouTube/Pinterest/Instagram/Podcast/Reddit",
      "region": "domestic或global",
      "specialty": "16字内擅长方向",
      "why_trust": "25-45字靠谱原因与避开营销号要点"
    }
  ]
}
铁律：
1. 100% 锁定「${core}」，绝不混入无关赛道（例如穿搭绝不推编程/GitHub）。
2. ${regionRule}
3. ${excludeLine || "优先挑选少恰饭、重实操、长期口碑过硬的创作者。"}
4. 绝不编造虚假人物；若不确定个人名，写清该平台上具体高口碑细分栏目/方向名。`;

  const userPrompt = `用户主题：${cleanTopic}\n\n实时参考线索：\n${liveHint || "请结合国内外真实高口碑平台生态推荐。"}\n\n请输出 ${count} 位全新不重复的博主 JSON。`;

  const llm = await callConfiguredLlmJson<{ creators?: CreatorPlatformRec[] }>(
    sysPrompt,
    userPrompt,
    params.llmConfig,
    { timeoutMs: 28_000, maxTokens: 900, temperature: 0.72 }
  );

  const liveCreators: CreatorPlatformRec[] = [];
  if (llm.isRealLlm && Array.isArray(llm.data?.creators)) {
    for (const c of llm.data.creators) {
      if (!c?.name || !c?.platform) continue;
      const key = c.name.trim().toLowerCase();
      if (excludeSet.has(key)) continue;
      const plat = c.platform.trim().slice(0, 16);
      const isGlobalPlat = /youtube|pinterest|instagram|reddit|github|podcast|substack|medium|x\b/i.test(
        plat
      );
      const region: "domestic" | "global" =
        params.preferredRegion ||
        (c.region === "global" || c.region === "domestic"
          ? c.region
          : isGlobalPlat
          ? "global"
          : "domestic");
      liveCreators.push({
        name: c.name.trim().slice(0, 36),
        platform: plat,
        region,
        specialty: (c.specialty || `聚焦「${core}」实操与避坑`).trim().slice(0, 48),
        why_trust: (c.why_trust || "重实操、少营销，适合长期跟看").trim().slice(0, 120),
        url: buildCreatorSearchUrl(c.name, plat, core),
      });
      excludeSet.add(key);
    }
  }

  // 用多批次内置博主池补足至目标数量（自动过滤已看过的博主，若全部轮完则自动开启新一轮循环）
  const fullPool = getCuratedCreatorPool(track, cleanTopic).filter((c) =>
    params.preferredRegion ? c.region === params.preferredRegion : true
  );
  const freshPool = fullPool.filter((c) => !excludeSet.has(c.name.trim().toLowerCase()));
  const fallbackSource = freshPool.length >= count ? freshPool : [...freshPool, ...fullPool];

  const picked: CreatorPlatformRec[] = [...liveCreators.slice(0, count)];
  const pickedNames = new Set(picked.map((x) => x.name.trim().toLowerCase()));

  // 若需要双轨（无单边限定），优先保证国内外均衡各半
  if (!params.preferredRegion && count >= 2) {
    const targetDom = Math.ceil(count / 2);
    const targetGlb = count - targetDom;
    const domCandidates = fallbackSource.filter(
      (c) => c.region === "domestic" && !pickedNames.has(c.name.trim().toLowerCase())
    );
    const glbCandidates = fallbackSource.filter(
      (c) => c.region === "global" && !pickedNames.has(c.name.trim().toLowerCase())
    );
    for (const c of domCandidates) {
      if (picked.filter((x) => x.region === "domestic").length >= targetDom) break;
      picked.push(c);
      pickedNames.add(c.name.trim().toLowerCase());
    }
    for (const c of glbCandidates) {
      if (picked.filter((x) => x.region === "global").length >= targetGlb) break;
      picked.push(c);
      pickedNames.add(c.name.trim().toLowerCase());
    }
  }

  for (const c of fallbackSource) {
    if (picked.length >= count) break;
    const k = c.name.trim().toLowerCase();
    if (!pickedNames.has(k)) {
      picked.push(c);
      pickedNames.add(k);
    }
  }

  return {
    creators: picked.slice(0, count),
    isLiveAi: liveCreators.length > 0,
    provider: liveCreators.length > 0 ? llm.provider : "ZhiJie-Creator-Pool",
  };
}
