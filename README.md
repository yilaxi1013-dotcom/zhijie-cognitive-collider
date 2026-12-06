<div align="center">

![知界 · 认知对撞机](public/images/zhijie-banner.jpg)

# 知界 · 认知对撞机（ZHIJIE）

**让观点相遇，让认知进化 — 2026 知乎黑客松 S3「AI × 知识与探索」参赛作品**

[![在线公网体验](https://img.shields.io/badge/在线体验-edxmlfg9fxgj.aiworks.site-2563EB?style=for-the-badge)](https://edxmlfg9fxgj.aiworks.site)
[![完整演示视频](https://img.shields.io/badge/演示视频-1080P_高清讲解-10B981?style=for-the-badge)](https://www.zhihu.com/pin/2113077078094525776)
[![知乎 AI Works](https://img.shields.io/badge/知乎_AI_Works-项目详情_825-0066FF?style=for-the-badge)](https://www.zhihu.com/project/detail/825)
[![Next.js 15](https://img.shields.io/badge/Next.js-15_App_Router-111827?style=for-the-badge)](#技术架构)
[![Three.js 3D](https://img.shields.io/badge/Three.js-昼夜双态3D地球-0EA5E9?style=for-the-badge)](#核心能力)

</div>

---

## 一、项目简介与核心痛点

当下信息流充斥情绪宣泄、二手搬运与信息茧房：面对热点议题，普通用户难以分辨事实与站队；面对陌生领域（如考研、服装审美、海外合规路径、AI 一人公司），又缺少兼顾**国内实操经验**与**海外一手信源**的系统化指南。

**《知界 · 认知对撞机》** 深度结合 **知乎开放平台专业问答生态** 与 **全球多源实时情报**，打造面向深度探索者与超级个体（OPC）的 AI 认知破壁与决策行动台：

- **免登录秒开体验**：已部署于知乎 AI Works（腾讯云 CloudBase），国内直连无需代理与账号即可体验完整功能：[https://edxmlfg9fxgj.aiworks.site](https://edxmlfg9fxgj.aiworks.site)
- **1080P 高清演示视频**：完整功能解说与实机演示：[https://www.zhihu.com/pin/2113077078094525776](https://www.zhihu.com/pin/2113077078094525776)
- **双主题 × 沉浸交互**：默认「白天鲜活版」搭配流光轨道加载动画与北极狐「刘看山」4 步新手引导，顶部一键切换「黑夜静谧版」，3D 地球同步昼夜变身。

---

## 二、核心能力

| 模块 | 核心体验与创新点 |
| :--- | :--- |
| **1. 3D 实景地球 × 每日全球日报** | Three.js 加载高精度 NASA 昼夜贴图与云层，并发聚合知乎全网实时搜索与国内外高速科技/产业源，按真实城市经纬度标注当日新闻与「环球路径」合规机会，支持一键复制格式化日报。 |
| **2. 知乎热榜去水 × 三方圆桌对撞** | 实时拉取知乎热榜并自动过滤低质情绪灌水（典型降噪率 80%+）；对任意热榜或自定义议题一键召开 **「产业主流派 × 知乎十年亲历者 × 国际前沿观察员」** 三方取证圆桌，输出 5 维真相体检雷达、可溯源知乎引用与 1 条可执行微行动。 |
| **3. 国内外双轨成长蓝图 × 实时换博主** | 大白话输入任意目标（服装搭配、环球路径、英语口语、考研、AI 创业等），生成 100% 领域锁定的国内外不恰饭高口碑博主（支持单卡「更换」与「换一批」去重检索）、国标/官方政策门槛、往年踩坑复盘与工具清单。 |
| **4. 长期战役复利引擎** | 探索方案自动沉淀为带倒计时与里程碑的长期行动计划，内置 10 秒日复盘教练、习惯激励语录与认知通票卡包，形成「看真知 → 破盲区 → 去行动 → 沉淀复利」闭环。 |

---

## 三、深度接入的知乎开放平台能力

所有开放平台接口均在服务端通过 `Authorization: Bearer <ZHIHU_ACCESS_SECRET>` + `X-Request-Timestamp` 安全调用，前端与公开仓库**零密钥暴露**：

| 知乎开放平台能力 | 接口路径 | 在知界中的核心作用 |
| :--- | :--- | :--- |
| **知乎实时热榜** | `GET /api/v1/content/hot_list` | 驱动首页「热榜去水」滤镜与热榜一键发起对撞 |
| **知乎站内搜索** | `GET /api/v1/content/zhihu_search` | 检索知乎高赞专业回答，为三方圆桌提供社区亲历者论据 |
| **问题高赞回答摘要** | `GET /api/v1/content/question_answers` | 深度提取真实知乎热榜问题的多视角高赞回答 |
| **全网实时搜索** | `GET /api/v1/content/global_search` | `SearchDB=realtime` 实时抓取当日国内外科技、政策与行业快讯 |
| **问题发现推荐** | `GET /api/v1/user/question_recommendations` | 为创作者挖掘低竞争、高关注度的知乎蓝海选题 |
| **知乎直答大模型** | `POST /v1/chat/completions` | 调用 `zhida-fast-1p5` 等云端模型执行观点拆解与蓝图规划 |
| **实时额度监控** | `GET /api/v1/quota` | 在「我的 → 引擎配置」实时展示知乎 API 连通状态与剩余额度 |

---

## 四、技术架构

```mermaid
flowchart LR
    U["Web / Mobile Browser<br/>Next.js 15 + Three.js 3D Earth + Framer Motion"] --> API["Next.js App Router API (29 Routes)<br/>Fast Cold-Start &lt;600ms + Timeout Guard"]
    API --> ZH["知乎数据开放平台<br/>hot_list / zhihu_search / global_search<br/>question_answers / zhida-fast-1p5 / quota"]
    API --> NEWS["多路实时情报聚合<br/>36氪 / 少数派 / 虎嗅 / IT之家 / Bing CN"]
    API --> STORE["数据持久层<br/>本地 Prisma SQLite / 云端轻量会话存储"]
```

### 云端部署专项工程优化（AI Works / CloudBase）
- **首屏极速加载**：Three.js 3D 地球动态懒加载 + 客户端分包合并（初始请求压至 5 个，首屏 JS 降至 256 kB），杜绝预览网关并发 `429` 限流。
- **冷启动抗超时**：`/api/state` 优先缓存直出 + 350ms 快速兜底，首屏渲染后错峰拉取实时日报与热榜，确保在 CloudBase 3 秒函数超时约束内稳定返回；全站分析/对撞/换博主接口均设严格竞速超时与无缝降级机制。

---

## 五、本地快速启动

### 环境要求
- Node.js `20.x` 或 `22.x`

### 1. 安装依赖与初始化数据库
```bash
npm install
npx prisma db push
```

### 2. 配置环境变量
复制 `.env.example` 为 `.env`，并填入你的 [知乎数据开放平台](https://developer.zhihu.com/profile) Access Secret（可选，未填时亦可运行公开源体验模式）：
```bash
cp .env.example .env
# 在 .env 中设置 ZHIHU_ACCESS_SECRET="your_access_secret"
```

### 3. 启动本地开发或生产服务
```bash
# 开发模式（默认 http://127.0.0.1:3006）
npm run dev

# 生产构建与启动
npm run build
npm run start
```

---

## 六、项目目录结构

```text
src/
├── app/
│   ├── api/                 # 29 个后端接口（状态、日报、热榜去水、圆桌对撞、蓝图分析、博主刷新、战役等）
│   ├── layout.tsx           # 默认白天主题与基础元信息
│   └── page.tsx             # 入口页面
├── components/
│   ├── WatchOwlApp.tsx      # 主交互框架与流光轨道加载动画
│   ├── CognitiveColliderGlobe.tsx # 3D 全球日报与城市追踪
│   ├── ThreeEarthGlobe.tsx  # Three.js 双昼夜 NASA 实景 3D 地球
│   ├── BlueprintWizard.tsx  # 国内外双轨蓝图定制与博主单换/换一批
│   ├── RoundtableTheaterDrawer.tsx # 三方圆桌对撞剧场与 5 维真相雷达
│   ├── OnboardingTour.tsx   # 刘看山 4 步交互新手教学
│   └── LuxeDock.tsx         # 定制浮岛底栏
└── lib/
    ├── zhihu-adapter.ts     # 知乎开放平台 7 大官方 API 适配器
    ├── daily-digest.ts      # 当天全球实时新闻聚合与城市坐标映射
    ├── collision-engine.ts  # 三方认知对撞与信源完整性校验引擎
    ├── creator-refresh.ts   # 国内外博主实时重查与去重刷新引擎
    └── domain-knowledge.ts  # 100% 领域锁定知识图谱与国标政策库
```

---

## 许可证

MIT License — Created for **2026 知乎黑客松 S3（AI × 知识与探索）**.
