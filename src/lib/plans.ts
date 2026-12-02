import type { PlanCode, SubscriptionPlanDef } from "./types";

export const SUBSCRIPTION_PLANS: Record<PlanCode, SubscriptionPlanDef> = {
  free: {
    code: "free",
    name: "体验观察员",
    badge: "免费体验",
    price_fen: 0,
    price_label: "¥0",
    period_label: "永久基础",
    period_days: 30,
    max_radars: 2,
    max_campaigns: 1,
    token_quota: 18000,
    allow_webhook: false,
    allow_hourly: false,
    highlights: [
      "大白话生成专属定制蓝图 + 首次实时巡检",
      "最多 2 条日常情报雷达 + 1 个长期战役倒计时",
      "每月 18,000 AI 巡检 Token 电量",
    ],
  },
  scout_weekly: {
    code: "scout_weekly",
    name: "轻骑兵周卡",
    badge: "最受欢迎 · 冲刺首选",
    price_fen: 99,
    price_label: "¥0.99",
    period_label: "/周（自动续期·随时可解）",
    period_days: 7,
    max_radars: 5,
    max_campaigns: 2,
    token_quota: 120000,
    allow_webhook: true,
    allow_hourly: true,
    highlights: [
      "支付宝 Token Pay 连续周订：5 条高精雷达 + 2 个长期战役",
      "每周 120,000 Token 巡检电量 + 博查全网实时抓取",
      "解锁企微/飞书/钉钉主动推送 + 每日复盘动态调优",
      "断订保留全部历史笔记与蓝图，一键随时解约零套路",
    ],
  },
  chief_monthly: {
    code: "chief_monthly",
    name: "总参谋月卡",
    badge: "重度备考 / 职场主力",
    price_fen: 299,
    price_label: "¥2.99",
    period_label: "/月（自动续期·随时可解）",
    period_days: 30,
    max_radars: 15,
    max_campaigns: 5,
    token_quota: 600000,
    allow_webhook: true,
    allow_hourly: true,
    highlights: [
      "无限级情报覆盖：15 条高频雷达 + 5 个并行长期战役",
      "每月 600,000 Token 电量 + 红灯截止变动即时强预警",
      "深度长期记忆演化（越用越准）+ 每周 3:4 复盘战报卡",
      "全透明 Token 账本与续期日历，一键暂停/解约",
    ],
  },
};

export function getPlanDef(code?: string | null): SubscriptionPlanDef {
  if (code === "scout_weekly" || code === "chief_monthly") {
    return SUBSCRIPTION_PLANS[code];
  }
  return SUBSCRIPTION_PLANS.free;
}
