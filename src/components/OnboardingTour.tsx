"use client";

import React, { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, Check, Moon, Sparkles, Sun, X } from "lucide-react";
import { useAppTheme } from "./ThemeContext";
import type { LuxeTabId } from "./LuxeDock";

export const TUTORIAL_STORAGE_KEY = "zhijie_tutorial_done_v1";

interface TourStep {
  title: string;
  badge: string;
  body: string;
  kanshanSrc: string;
  tab: LuxeTabId;
  globeMode?: "globe" | "filter";
}

const TOUR_STEPS: TourStep[] = [
  {
    badge: "01 / 04 · 全球地理日报",
    title: "3D 地球坐标 × 每日定制日报",
    body: "自选「AI·OPC / 知乎热榜 / 专属追踪」频道，点击任意城市标签，3D 地球立刻飞往发布地；展开可一键复制「📮 知界日报」或对单条事件直接发起三方圆桌对撞。",
    kanshanSrc: "/images/kanshan-hero.png",
    tab: "briefing",
    globeMode: "globe",
  },
  {
    badge: "02 / 04 · 像素开关与叠层卡",
    title: "热榜去水斜纹柱 & 快捷叠层卡",
    body: "拨动顶部像素 LED 开关可切到「热榜去水」查看斜纹净化统计；往下滑点击叠层卡可弹簧展开，一键直达知乎头条秒辩、穿搭/英语国内外博主榜与蓝海好问。",
    kanshanSrc: "/images/kanshan-front.png",
    tab: "briefing",
    globeMode: "filter",
  },
  {
    badge: "03 / 04 · 探索与点阵日程",
    title: "投入强度控台 & 28 天彩色点阵",
    body: "在「探索」调好投入强度生成国内外方案（切页不中断、自动保存）；在「计划」点击彩色日期圆点即可查看并打卡里程碑，或在空日期快速排期。",
    kanshanSrc: "/images/kanshan-side.png",
    tab: "campaigns",
  },
  {
    badge: "04 / 04 · 刘看山与双主题",
    title: "随时呼唤看山 AI & 日夜一键切",
    body: "点右上角「刘看山」召唤 AI 参谋，点日/夜图标随时在「黑夜克制」与「白天鲜活」之间切换；在「我的」点击看山可翻转三视图并导出全部认知资产。",
    kanshanSrc: "/images/kanshan-back.png",
    tab: "passport",
  },
];

const STARTER_CHANNELS = [
  { id: "opc", label: "AI · OPC 日报" },
  { id: "zhihu", label: "知乎干货热榜" },
  { id: "growth", label: "成长与双语" },
  { id: "all", label: "全部全球情报" },
] as const;

export function OnboardingTour({
  mode,
  onEnterApp,
  onFinishTour,
  onNavigateTab,
  onSwitchGlobeMode,
}: {
  mode: "hidden" | "welcome" | "tour";
  onEnterApp: (startTour: boolean, channelId: "opc" | "zhihu" | "growth" | "all") => void;
  onFinishTour: () => void;
  onNavigateTab: (tab: LuxeTabId) => void;
  onSwitchGlobeMode: (m: "globe" | "filter") => void;
}) {
  const { theme, setTheme, isDark } = useAppTheme();
  const [stepIdx, setStepIdx] = useState(0);
  const [pickedChannel, setPickedChannel] = useState<"opc" | "zhihu" | "growth" | "all">("opc");

  useEffect(() => {
    if (mode === "tour") {
      setStepIdx(0);
      const first = TOUR_STEPS[0];
      onNavigateTab(first.tab);
      if (first.globeMode) onSwitchGlobeMode(first.globeMode);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode]);

  const goStep = (next: number) => {
    const clamped = Math.max(0, Math.min(TOUR_STEPS.length - 1, next));
    setStepIdx(clamped);
    const st = TOUR_STEPS[clamped];
    onNavigateTab(st.tab);
    if (st.globeMode) onSwitchGlobeMode(st.globeMode);
  };

  if (mode === "hidden") return null;

  const curStep = TOUR_STEPS[stepIdx];

  return (
    <AnimatePresence>
      {mode === "welcome" && (
        <motion.div
          key="zhijie-welcome"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="absolute inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-md"
        >
          <motion.div
            initial={{ opacity: 0, y: 24, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 18, scale: 0.96 }}
            transition={{ type: "spring", stiffness: 380, damping: 30 }}
            className={`relative w-full max-w-[348px] rounded-[30px] overflow-hidden border p-5 space-y-4 shadow-2xl ${
              isDark
                ? "bg-[#11131B]/95 border-white/[0.12] text-[#EDF0F5]"
                : "bg-white/95 border-black/[0.08] text-[#0E1016]"
            }`}
          >
            {/* 顶部刘看山迎宾区 */}
            <div className="flex flex-col items-center text-center space-y-2 pt-1">
              <div
                className={`relative w-20 h-20 rounded-full flex items-center justify-center border ${
                  isDark
                    ? "bg-white/[0.06] border-white/15"
                    : "bg-gradient-to-br from-[#DEF96E]/45 via-[#7CEFB7]/45 to-[#B89EFF]/45 border-black/[0.06]"
                }`}
              >
                <motion.img
                  src="/images/kanshan-hero.png"
                  alt="刘看山欢迎你"
                  animate={{ y: [0, -4, 0] }}
                  transition={{ duration: 2.8, repeat: Infinity, ease: "easeInOut" }}
                  className="w-16 h-16 object-contain drop-shadow-[0_8px_14px_rgba(0,0,0,0.35)]"
                />
              </div>

              <div className="space-y-0.5">
                <h2 className="text-[18px] font-bold tracking-[-0.02em]">欢迎来到知界</h2>
                <p className={`text-[11.5px] ${isDark ? "text-white/55" : "text-[#5A6170]"}`}>
                  先选你喜欢的视觉风格与默认日报频道
                </p>
              </div>
            </div>

            {/* 1. 实时日夜双版本切换预览 */}
            <div className="space-y-1.5">
              <div className={`text-[10.5px] font-medium ${isDark ? "text-white/50" : "text-[#646B7A]"}`}>
                外观风格（点击立即预览）
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setTheme("dark")}
                  className={`rounded-[18px] p-3 text-left border transition tactile-press space-y-1 ${
                    theme === "dark"
                      ? "bg-[#191C26] border-white/40 text-white shadow-sm"
                      : isDark
                      ? "bg-white/[0.04] border-white/[0.08] text-white/60"
                      : "bg-[#F4F5F9] border-black/[0.06] text-[#525866]"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <Moon className="w-4 h-4" />
                    {theme === "dark" && <Check className="w-3.5 h-3.5" />}
                  </div>
                  <div className="text-[12.5px] font-bold">黑夜静谧</div>
                  <div className="text-[10px] opacity-65">低饱和哑光，克制护眼</div>
                </button>

                <button
                  type="button"
                  onClick={() => setTheme("light")}
                  className={`rounded-[18px] p-3 text-left border transition tactile-press space-y-1 ${
                    theme === "light"
                      ? "bg-gradient-to-br from-[#7CEFB7] via-[#DEF96E]/80 to-[#B89EFF]/70 border-black/15 text-[#090B10] shadow-sm"
                      : isDark
                      ? "bg-white/[0.04] border-white/[0.08] text-white/60 hover:text-white"
                      : "bg-[#F4F5F9] border-black/[0.06] text-[#525866]"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <Sun className="w-4 h-4" />
                    {theme === "light" && <Check className="w-3.5 h-3.5" />}
                  </div>
                  <div className="text-[12.5px] font-bold">白天鲜活</div>
                  <div className="text-[10px] opacity-75">清透瓷白，多巴胺高彩</div>
                </button>
              </div>
            </div>

            {/* 2. 默认全球日报频道 */}
            <div className="space-y-1.5">
              <div className={`text-[10.5px] font-medium ${isDark ? "text-white/50" : "text-[#646B7A]"}`}>
                初始全球知识频道
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                {STARTER_CHANNELS.map((c) => {
                  const active = pickedChannel === c.id;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => setPickedChannel(c.id)}
                      className={`py-2 px-2.5 rounded-[14px] text-[11px] font-semibold border transition tactile-press ${
                        active
                          ? isDark
                            ? "bg-[#E4E7EE] text-[#090B10] border-transparent"
                            : "bg-[#0E1016] text-white border-transparent"
                          : isDark
                          ? "bg-white/[0.04] border-white/[0.08] text-white/65 hover:text-white"
                          : "bg-[#F4F5F9] border-black/[0.06] text-[#525866] hover:text-[#0E1016]"
                      }`}
                    >
                      {c.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 底部按钮 */}
            <div className="space-y-2 pt-1">
              <button
                type="button"
                onClick={() => onEnterApp(true, pickedChannel)}
                className={`w-full py-2.5 rounded-full text-[13px] font-bold flex items-center justify-center gap-1.5 tactile-press ${
                  isDark
                    ? "bg-[#E8EBF2] text-[#08090C]"
                    : "bg-[#0E1016] text-white shadow-md"
                }`}
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>开启 4 步新手教学</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onEnterApp(false, pickedChannel)}
                className={`w-full py-1.5 rounded-full text-[11.5px] font-medium transition ${
                  isDark
                    ? "text-white/65 hover:text-white hover:bg-white/[0.06]"
                    : "text-[#374151] hover:text-[#0E1016] hover:bg-black/[0.04]"
                }`}
              >
                跳过教学，直接开始使用
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}

      {mode === "tour" && curStep && (
        <motion.div
          key="zhijie-tour"
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 20 }}
          transition={{ type: "spring", stiffness: 400, damping: 32 }}
          className="pointer-events-none absolute inset-x-0 bottom-[82px] z-50 px-4 flex justify-center"
        >
          <div
            className={`pointer-events-auto w-full max-w-[356px] rounded-[24px] p-4 border shadow-2xl space-y-3 backdrop-blur-2xl ${
              isDark
                ? "bg-[#141720]/[0.96] border-white/[0.16] text-[#EDF0F5]"
                : "bg-white/[0.97] border-black/[0.1] text-[#0E1016]"
            }`}
          >
            <div className="flex items-start gap-3">
              <div
                className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 border ${
                  isDark
                    ? "bg-white/[0.06] border-white/10"
                    : "bg-[#F4F5F9] border-black/[0.06]"
                }`}
              >
                <img
                  src={curStep.kanshanSrc}
                  alt="看山引导"
                  className="w-10 h-10 object-contain"
                />
              </div>

              <div className="flex-1 min-w-0 space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`font-mono text-[9.5px] font-semibold px-2 py-0.5 rounded-full ${
                      isDark
                        ? "bg-white/[0.08] text-white/75"
                        : "bg-[#0E1016] text-white"
                    }`}
                  >
                    {curStep.badge}
                  </span>
                  <button
                    type="button"
                    onClick={onFinishTour}
                    aria-label="跳过教学"
                    className={`w-6 h-6 rounded-full flex items-center justify-center transition ${
                      isDark
                        ? "text-white/45 hover:text-white hover:bg-white/10"
                        : "text-[#646B7A] hover:text-[#0E1016] hover:bg-black/[0.05]"
                    }`}
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
                <div className="text-[13.5px] font-bold leading-snug">{curStep.title}</div>
                <p
                  className={`text-[11px] leading-[1.58] ${
                    isDark ? "text-white/65" : "text-[#525866]"
                  }`}
                >
                  {curStep.body}
                </p>
              </div>
            </div>

            <div className="flex items-center justify-between gap-2 pt-1">
              <div className="flex items-center gap-1.5">
                {TOUR_STEPS.map((_, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => goStep(i)}
                    aria-label={`第 ${i + 1} 步`}
                    className={`h-1.5 rounded-full transition-all ${
                      i === stepIdx
                        ? isDark
                          ? "w-5 bg-[#E4E7EE]"
                          : "w-5 bg-[#0E1016]"
                        : isDark
                        ? "w-1.5 bg-white/20"
                        : "w-1.5 bg-black/15"
                    }`}
                  />
                ))}
              </div>

              <div className="flex items-center gap-1.5">
                {stepIdx > 0 && (
                  <button
                    type="button"
                    onClick={() => goStep(stepIdx - 1)}
                    className={`px-3 py-1.5 rounded-full text-[11px] font-medium transition tactile-press ${
                      isDark
                        ? "bg-white/[0.08] text-white/80 hover:bg-white/15"
                        : "bg-[#F1F3F7] text-[#0E1016]"
                    }`}
                  >
                    上一步
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    if (stepIdx < TOUR_STEPS.length - 1) {
                      goStep(stepIdx + 1);
                    } else {
                      onNavigateTab("briefing");
                      onSwitchGlobeMode("globe");
                      onFinishTour();
                    }
                  }}
                  className={`px-3.5 py-1.5 rounded-full text-[11px] font-bold transition tactile-press ${
                    isDark
                      ? "bg-[#E8EBF2] text-[#08090C]"
                      : "bg-[#0E1016] text-white"
                  }`}
                >
                  {stepIdx < TOUR_STEPS.length - 1 ? "下一步" : "完成，开始使用"}
                </button>
              </div>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
