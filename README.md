# 知界 · 认知对撞机（ZHIJIE）

> **知乎黑客松 S3 · 湾区共创季** — 冲击 **「AI × 知识与探索」最佳知识洞察奖**  
> **30 秒撕开知乎热议表层：让主流机会、知乎十年亲历者避坑与海外一手对照当场对撞。**

---

## 为什么做「知界」？

信息爆炸时代，用户打开热榜或 AI 聊天窗口，最痛的不是“搜不到信息”，而是 **三大认知陷阱**：

| 传统痛点 | 知界的破局方案 |
| :--- | :--- |
| **热榜吃瓜噪音多**，刷半小时没收获 | **热榜吃瓜去水滤镜 + 真 AI 语义筛榜**：实时扫描 30 条知乎热榜，自动拦截吃瓜娱乐水文，并让大模型写出毒辣一句话 AI 锐评 |
| **AI 回答爱和稀泥、爱编案例（幻觉）** | **三方 AI 专家实时 SSE 圆桌 + 严格实证溯源**：强制先检索知乎高赞答主（`@作者 + 赞同数`）与海外一手网页，再由三方立场互怼，严禁编造假公司/假案例 |
| **看完就忘，无法沉淀与回流知乎创作** | **活体追问持久化 + 5 维真相雷达 + 一键高清海报 PNG & 知乎体导出 + 蓝海好问题发现**：看懂之后能现场插嘴质问专家、存长图发知乎、发现蓝海好题写高赞回答 |

---

## 核心技术创新亮点（精准填补「知识与探索」赛道开源空白区）

1. **交互式「论证攻防图（Claim → Support ↔ Attack）」+ Self-Ask 断言事实核查** (`/api/zhihu/debate-stream` & `RoundtableTheaterDrawer.tsx`)
   - 借鉴 ACL 2025 `Debate-Augmented-RAG` 证据互质思路与 `Socratic-Council` 论证图谱：不只吐大段文字，而是把争论实时解构成可点击查证的 **核心论题 → 支持论据 ↔ 反驳拆坑 ↔ 海外对照** 结构化 SVG 论证图，每个节点绑定真实检索原帖 `[1]/[2]`；
   - 同步执行 **Self-Ask 原子断言逐条核查**，打出三色状态灯（`🟢 已实证` / `🟡 存在争议` / `⚪ 证据不足·不硬猜`），彻底抑制 AI 编造虚假案例的幻觉。
2. **证据完整度审计：让「可核验」变成能当场复算的数字**（`collision-engine.ts` · `computeEvidenceIntegrity`）
   - 大模型对自身可信度的自评本身就是幻觉高发区。这项指标**完全绕开模型**：服务端只读三类客观事实——实际抓回的信源条数与中英分布、论证图上有多少论点真的绑定了原帖编号、Self-Ask 断言里有多少条拿到实证，按 `信源 35% + 双轨 15% + 绑定 25% + 断言 25%` 加权算出 0–100 分并给出 A/B/C/D 等级；
   - **单轨封顶**：产品主张是「中英双轨对照」，若某一侧完全没有信源，无论其他维度多高一律压到 B 档并在界面明示扣分原因——不允许把「只看了知乎」包装成「看过两个世界」；
   - 评委可按界面列出的信源列表与论证图逐条手工复算，分数与复算结果完全一致（`npm run test:audit` 覆盖双轨满分、单轨封顶、零信源、除零等 8 项边界）。
3. **「中英两个世界」跨语言概念对齐 + 国内外高口碑平台与博主指路** (`live-search.ts`, `ai-engine.ts`, `BlueprintWizard.tsx`)
   - 不止简单翻译，而是自动对齐中文本土语境词与海外英文社区原生概念（如 `AI 工具焦虑` ⇄ `Tool Fatigue & Workflow Grounding`），左右并排揭示 **知乎中文社区 vs 海外英文社区（HN / GitHub / YouTube / Reddit）的结构性认知温差**；
   - 支持从硬核科技到日常高频探索（如 **服装搭配 / 英语学习 / 法语考试 / AI 开发**），一键按「国内平台（知乎/B站/小红书）vs 国外原版平台（YouTube/Pinterest/Instagram/Podcast）」推荐高口碑不恰饭博主与直达检索入口。
4. **实时 SSE 多智能体三方圆桌 + 用户下场质问专家（永久持久化）** (`/api/zhihu/debate-challenge`)
   - 产业主流派 / 知乎十年亲历者 / 国际前沿观察员 现场交锋 + **AI 5 维真相体检雷达**；用户可随时插嘴追问，二次联网补搜并将全部对话永久沉淀至活体知识档案。
5. **一键导出 2x 高清「认知洞察长图海报 (PNG)」+ 蓝海好问发现 + 关系星图「双题跨界碰撞」**
   - 纯前端 Canvas 毫秒级生成 `1520×2280` 曜黑×知乎蓝洞察长图回流知乎想法；接入 `question_discovery` 发现高关注蓝海好问题；关系星图开启「双题跨界」后点选 2 个节点即可触发跨界碰撞。
6. **AI Works 零库容器自适应 + 纯云端知乎直答容灾** (`src/lib/db.ts`, `scripts/pack-aiworks.ps1`)
   - 自动检测只读云容器环境并将模板库复制至 `/tmp` 可写运行，支持 `PORT` 环境变量自适应与纯云端路由至 **知乎直答云端 AI (`zhida-fast-1p5`)** 或兼容云端模型；执行 `npm run pack:aiworks` 一键生成可上传项目广场的 ZIP 发布包。

---

## 系统架构

```mermaid
flowchart LR
  U["用户 / 知乎创作者"] --> UI["知界 Mobile-First 交互层<br/>仪表盘 · 干货热榜 · 蓝海好问 · 关系星图 · 圆桌剧场 · 认知护照"]
  UI --> SSE["/api/zhihu/debate-stream<br/>实时 SSE 多智能体编排"]
  UI --> CH["/api/zhihu/debate-challenge<br/>用户下场追问 & 持久化"]
  UI --> DISC["/api/zhihu/discover<br/>蓝海好问题发现"]
  UI --> RANK["/api/zhihu/hot-ai-rank<br/>AI 语义筛榜"]

  SSE & CH & DISC --> ZH["知乎数据开放平台<br/>zhihu_search · global_search<br/>question_discovery · quota · hot_list"]
  SSE & CH --> WEB["国际一手检索<br/>Bing · Hacker News Algolia"]
  SSE & CH & RANK --> LLM["纯云端多引擎大模型路由<br/>知乎直答云端 AI / DeepSeek / Qwen / Gemini"]
  SSE & CH --> DB[("SQLite + Prisma<br/>CollisionCard 活体档案")]
  UI --> PNG["HTML5 Canvas 2x<br/>一键高清洞察海报 PNG & 知乎体 MD"]
```

---

## 知乎开放平台 API 接入清单

| 知乎官方能力 | 接口路径 | 在「知界」中的实际应用 |
| :--- | :--- | :--- |
| **知乎站内搜索** | `GET /api/v1/content/zhihu_search?SortBy=VoteUpCount:desc` | 按赞同数拉取真实答主 `@作者`、赞数与正文作为圆桌反共识实证 |
| **知乎全网实时搜索** | `GET /api/v1/content/global_search?SearchDB=realtime` | 联动海外信源完成国内外双轨核验 |
| **知乎直答云端 AI** | `POST /v1/chat/completions` (`zhida-fast-1p5` 等) | 免本地 GPU，纯云端执行三方辩论、AI 筛榜与定制分析 |
| **问题发现** | `GET /api/v1/content/question_discovery` | 发现高关注蓝海好问题，直通圆桌拆解并辅助回流知乎创作 |
| **免费配额查询** | `GET /api/v1/quota`（0 额度消耗） | 个人护照内实时展示各项官方接口剩余额度，耗尽自动降级不报错 |
| **知乎实时热榜** | `topstory/hot-lists/total` + `hot_list` 兜底 | 首页热榜吃瓜去水滤镜与 AI 语义锐评 |

---

## 快速启动

### 1. 安装依赖与初始化数据库
```bash
npm install
npm run db:setup
```

### 2. 配置环境变量（`.env`）
```env
DATABASE_URL="file:./dev.db"
ZHIHU_API_BASE="https://developer.zhihu.com"
ZHIHU_API_TOKEN="你的_developer.zhihu.com_Access_Secret"
```
> 无需本地 GPU：完成知乎实名与黑客松 S3 报名后，可在应用「我的 → 切换大模型」中一键启用 **知乎直答云端 AI**（或填入 DeepSeek / 通义千问 Key），全云端合规运行。

### 3. 启动生产服务与全链路自动化测试
```bash
npm run build
npm run start        # 启动于 http://127.0.0.1:3006
npm run test:audit   # 证据完整度审计的 8 项边界单测
npm run test:smoke   # 运行 9 项全链路 E2E 自动化验证
npm run test         # 两者串行执行
```
