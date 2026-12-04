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

## 核心创新亮点

1. **实时 SSE 多智能体检索 × 三方专家圆桌剧场** (`/api/zhihu/debate-stream`)
   - 实时透明展示 AI 双语拆词 → 抓取知乎高赞原帖与国际一手网页 → **产业主流派 AI / 知乎十年亲历者 AI / 国际前沿观察员 AI** 三方现场互怼 → 自动输出 **AI 5 维真相体检雷达图**（长期价值 / 信息差 / 可上手度 / 踩坑风险 / 炒作泡沫）与曜黑核心金句。
2. **用户亲自下场「插嘴质问专家」且永久持久化** (`/api/zhihu/debate-challenge`)
   - 辩论不结束于单向输出！用户可一键点击 **`⚡ 让反方举真实踩坑例` / `⚡ 质问主流派前提` / `⚡ 问国际派海外数据`** 或自由追问，系统立即二次联网补搜并在角色内正面回应，所有追问与新增信源自动写回 SQLite/Prisma 档案。
3. **一键导出「曜黑 × 知乎蓝」2x 高清认知洞察海报 (PNG)** (`src/lib/poster-generator.ts`)
   - 纯前端 Canvas 毫秒级渲染包含话题标题、共识/反共识比例条、5 维雷达图、核心金句、三方精华与知乎实证数量的分享长图，可直接配图发布知乎想法或高赞回答。
4. **知乎「蓝海好问题」发现 + 话题关系星图「双题跨界碰撞」** (`/api/zhihu/discover` & `CognitiveStarMap.tsx`)
   - 接入知乎开放平台 `question_discovery` 发现高关注待深答的蓝海真问题；在交互式 2D SVG 关系星图中支持开启 **`双题跨界`**，任选两个不同话题节点连线碰撞，激发跨界新洞察。
5. **零冷启动 + 多引擎云/本地平滑容灾** (`src/lib/llm-router.ts`)
   - 原生支持 **知乎直答云端 AI**（`zhida-fast-1p5` / `zhida-agent` / `zhida-thinking-1p5`）、DeepSeek、通义千问、Gemini、OpenAI 与本地 Ollama；自带 **0 额度消耗实时配额监控面板**（`/api/v1/quota`）与自动降级保护。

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
  SSE & CH & RANK --> LLM["多引擎真大模型路由<br/>知乎直答云端 AI / Ollama / DeepSeek / Qwen"]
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
> 无需本地 GPU：完成知乎实名与黑客松 S3 报名后，可在应用「护照 → 切换大模型」中一键启用 **知乎直答云端 AI**（或填入 DeepSeek / 通义千问 Key）。本机运行 Ollama 时也会自动接管推理。

### 3. 启动生产服务与全链路自动化测试
```bash
npm run build
npm run start        # 启动于 http://127.0.0.1:3006
npm run test:smoke   # 运行 9 项全链路 E2E 自动化验证
```
