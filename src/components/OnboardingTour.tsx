"use client";

import React, { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import confetti from "canvas-confetti";
import { ArrowRight, Check, Moon, Sparkles, Sun, X } from "lucide-react";
import { useAppTheme } from "./ThemeContext";
import type { LuxeTabId } from "./LuxeDock";

// 升级 key 版本号，确保新用户与更新后首次进入软件时自动展示彩色刘看山新手指导
export const TUTORIAL_STORAGE_KEY = "zhijie_tutorial_done_v2";

interface TourStep {
  stepTag: string;
  title: string;
  body: string;
  tip: string;
  kanshanSrc: string;
  tab: LuxeTabId;
  globeMode?: "globe" | "filter";
  gradient: string;
  badgeBg: string;
  dotColor: string;
  ringColor: string;
}

const TOUR_STEPS: TourStep[] = [
  {
    stepTag: "✈️ 01 / 04 · 3D 实景全球日报",
    title: "点哪个城市，看山带你飞过去！",
    body: "地球自动随昼夜切换「白天蓝星 / 黑夜夜景」双版！戳「杭州」「旧金山」「巴黎」立刻飞往事件发布地，还能一键展开复制「📮 知界日报」。",
    tip: "💡 小彩蛋：按住 3D 地球可以 360° 自由拖动旋转哦～",
    kanshanSrc: "/images/kanshan-hero.png",
    tab: "briefing",
    globeMode: "globe",
    gradient: "from-[#38BDF8] via-[#3B82F6] to-[#6366F1]",
    badgeBg: "bg-[#EFF6FF] text-[#1D4ED8] border-[#BFDBFE]",
    dotColor: "#3B82F6",
    ringColor: "rgba(59, 130, 246, 0.35)",
  },
  {
    stepTag: "🧹 02 / 04 · 热榜去水 & 彩色叠层卡",
    title: "吃瓜水文全拦掉，只留硬核干货！",
    body: "拨一下像素 LED 开关就能查看斜纹去水统计；下面 4 张叠层卡轻轻一点弹簧展开，知乎头条秒辩、国内外穿搭/英语博主榜一步直达！",
    tip: "⚡ 试试戳一下亮绿色「热榜头条秒辩」卡直进圆桌",
    kanshanSrc: "/images/kanshan-front.png",
    tab: "briefing",
    globeMode: "filter",
    gradient: "from-[#84CC16] via-[#22C58B] to-[#10B981]",
    badgeBg: "bg-[#ECFDF5] text-[#047857] border-[#A7F3D0]",
    dotColor: "#10B981",
    ringColor: "rgba(16, 185, 129, 0.35)",
  },
  {
    stepTag: "🗓️ 03 / 04 · 探索与 28 天波点日程",
    title: "把计划变成好玩的彩色点阵日历！",
    body: "在「探索」拖好投入强度生成国内外方案（后台自动保存不丢进度），在「计划」点彩色小圆点就能查看里程碑、10 秒打卡复盘！",
    tip: "🔥 已为你预置「7 日认知升级冲刺」可立即体验打卡",
    kanshanSrc: "/images/kanshan-side.png",
    tab: "campaigns",
    gradient: "from-[#FB923C] via-[#F97316] to-[#F43F5E]",
    badgeBg: "bg-[#FFF7ED] text-[#C2410C] border-[#FED7AA]",
    dotColor: "#F97316",
    ringColor: "rgba(249, 115, 22, 0.35)",
  },
  {
    stepTag: "🦊 04 / 04 · 随时召唤刘看山",
    title: "我就在右上角，随时等你来聊！",
    body: "点顶栏我的小头像随时呼唤「看山 AI 参谋」，点 ☀️/🌙 一键切换白天蓝星与黑夜静谧版；在「我的」戳我还能 360° 翻转三视图哦！",
    tip: "🎁 点下面按钮，放一波彩色礼花正式开启知界之旅～",
    kanshanSrc: "/images/kanshan-back.png",
    tab: "passport",
    gradient: "from-[#A855F7] via-[#EC4899] to-[#F43F5E]",
    badgeBg: "bg-[#FAF5FF] text-[#7E22CE] border-[#E9D5FF]",
    dotColor: "#A855F7",
    ringColor: "rgba(168, 85, 247, 0.35)",
  },
];

const STARTER_CHANNELS = [
  { id: "opc", emoji: "🧩", label: "AI · OPC 日报", chipTint: "from-[#3B82F6] to-[#6366F1]" },
  { id: "zhihu", emoji: "🔥", label: "知乎干货热榜", chipTint: "from-[#F97316] to-[#F43F5E]" },
  { id: "growth", emoji: "🚀", label: "成长与双语", chipTint: "from-[#22C58B] to-[#10B981]" },
  { id: "all", emoji: "🌍", label: "全部全球情报", chipTint: "from-[#A855F7] to-[#EC4899]" },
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

  const handleGraduate = () => {
    try {
      confetti({
        particleCount: 55,
        spread: 68,
        origin: { y: 0.72 },
        colors: ["#38BDF8", "#22C58B", "#DEF96E", "#FF864E", "#B89EFF", "#FB7185"],
      });
    } catch {
      // ignore confetti failure in headless environments
    }
    onFinishTour();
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
          className="absolute inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-md"
        >
          <motion.div
            initial={{ opacity: 0, y: 26, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 18, scale: 0.95 }}
            transition={{ type: "spring", stiffness: 390, damping: 28 }}
            className={`relative w-full max-w-[348px] rounded-[30px] overflow-hidden border shadow-2xl ${
              isDark
                ? "bg-[#12141E]/95 border-white/15 text-[#EDF0F5]"
                : "bg-white border-black/[0.08] text-[#0E1016]"
            }`}
          >
            {/* 顶部彩色趣味刘看山迎宾舞台 */}
            <div className="relative px-5 pt-5 pb-4 overflow-hidden bg-gradient-to-br from-[#38BDF8] via-[#6366F1] to-[#EC4899] text-white">
              {/* 漂浮彩色糖果光晕 */}
              <div className="pointer-events-none absolute -top-8 -left-6 w-28 h-28 rounded-full bg-[#DEF96E]/45 blur-2xl" />
              <div className="pointer-events-none absolute -bottom-10 -right-6 w-32 h-32 rounded-full bg-[#FF864E]/50 blur-2xl" />

              {/* 趣味悬浮小星星贴纸 */}
              <motion.span
                animate={{ y: [0, -4, 0], rotate: [-8, 8, -8] }}
                transition={{ duration: 2.8, repeat: Infinity, ease: "easeInOut" }}
                className="pointer-events-none absolute top-4 left-5 text-[14px] select-none"
              >
                ✨
              </motion.span>
              <motion.span
                animate={{ y: [0, 4, 0], rotate: [8, -8, 8] }}
                transition={{ duration: 3.1, repeat: Infinity, ease: "easeInOut" }}
                className="pointer-events-none absolute top-5 right-6 text-[14px] select-none"
              >
                🌍
              </motion.span>

              <div className="relative z-10 flex flex-col items-center text-center space-y-2">
                <div className="relative">
                  <motion.div
                    animate={{ y: [0, -6, 0], rotate: [-2.5, 2.5, -2.5] }}
                    transition={{ duration: 3.0, repeat: Infinity, ease: "easeInOut" }}
                    className="w-24 h-24 rounded-full bg-white/25 backdrop-blur-md border-2 border-white/60 shadow-[0_12px_28px_-6px_rgba(15,23,42,0.35)] flex items-center justify-center"
                  >
                    <img
                      src="/images/kanshan-hero.png"
                      alt="刘看山向导"
                      className="w-20 h-20 object-contain drop-shadow-[0_10px_14px_rgba(0,0,0,0.28)]"
                    />
                  </motion.div>
                  <span className="absolute -bottom-1 -right-2 px-2 py-0.5 rounded-full bg-[#DEF96E] text-[#0E1016] text-[9.5px] font-bold shadow-md border border-white">
                    🦊 领航员
                  </span>
                </div>

                {/* 刘看山趣味对话气泡 */}
                <div className="px-3 py-1.5 rounded-2xl bg-white/20 backdrop-blur-md border border-white/35 text-[11px] font-medium leading-snug text-white shadow-sm">
                  嗨！我是北极狐刘看山～ 30 秒带你玩转「知界」✨
                </div>

                <h2 className="text-[19px] font-bold tracking-[-0.02em] text-white">
                  欢迎来到知界
                </h2>
              </div>
            </div>

            <div className="p-4 space-y-3.5">
              {/* 实时双主题预览切换 */}
              <div className="space-y-1.5">
                <div
                  className={`text-[10.5px] font-semibold flex items-center justify-between ${
                    isDark ? "text-white/65" : "text-[#4B5563]"
                  }`}
                >
                  <span>① 挑一个喜欢的昼夜氛围（地球同步变身）</span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setTheme("light")}
                    className={`rounded-[16px] p-2.5 text-left border transition tactile-press ${
                      theme === "light"
                        ? "bg-gradient-to-br from-[#FFFBEB] via-[#F0FDF4] to-[#EFF6FF] border-[#3B82F6] ring-2 ring-[#3B82F6]/25 shadow-sm"
                        : isDark
                        ? "bg-white/[0.04] border-white/10 hover:bg-white/[0.08]"
                        : "bg-[#F8FAFC] border-black/[0.08]"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="w-6 h-6 rounded-full bg-gradient-to-br from-[#FBBF24] to-[#F97316] text-white flex items-center justify-center shadow-sm">
                        <Sun className="w-3.5 h-3.5" />
                      </span>
                      {theme === "light" && (
                        <span className="w-4 h-4 rounded-full bg-[#3B82F6] text-white flex items-center justify-center">
                          <Check className="w-2.5 h-2.5 stroke-[3]" />
                        </span>
                      )}
                    </div>
                    <div
                      className={`mt-1.5 text-[12px] font-bold ${
                        theme === "light"
                          ? "text-[#0E1016]"
                          : isDark
                          ? "text-white/90"
                          : "text-[#0E1016]"
                      }`}
                    >
                      白天鲜活版
                    </div>
                    <div
                      className={`text-[9.5px] ${
                        theme === "light"
                          ? "text-[#2563EB]"
                          : isDark
                          ? "text-white/50"
                          : "text-[#6B7280]"
                      }`}
                    >
                      蓝白实景地球 · 鲜活多巴胺
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setTheme("dark")}
                    className={`rounded-[16px] p-2.5 text-left border transition tactile-press ${
                      theme === "dark"
                        ? "bg-white/10 border-white/35 ring-2 ring-white/15"
                        : "bg-[#F8FAFC] border-black/[0.08] hover:bg-[#F1F5F9]"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="w-6 h-6 rounded-full bg-[#1E2433] text-[#CBD5E1] border border-white/15 flex items-center justify-center">
                        <Moon className="w-3.5 h-3.5" />
                      </span>
                      {theme === "dark" && (
                        <span className="w-4 h-4 rounded-full bg-[#E5E8EF] text-[#090B10] flex items-center justify-center">
                          <Check className="w-2.5 h-2.5 stroke-[3]" />
                        </span>
                      )}
                    </div>
                    <div
                      className={`mt-1.5 text-[12px] font-bold ${
                        isDark ? "text-white" : "text-[#0E1016]"
                      }`}
                    >
                      黑夜静谧版
                    </div>
                    <div className={`text-[9.5px] ${isDark ? "text-white/55" : "text-[#6B7280]"}`}>
                      夜景地球 · 护眼低饱和
                    </div>
                  </button>
                </div>
              </div>

              {/* 初始全球日报频道选择 */}
              <div className="space-y-1.5">
                <div
                  className={`text-[10.5px] font-semibold ${
                    isDark ? "text-white/65" : "text-[#4B5563]"
                  }`}
                >
                  ② 定制你的首屏全球日报频道
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  {STARTER_CHANNELS.map((c) => {
                    const active = pickedChannel === c.id;
                    return (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => setPickedChannel(c.id)}
                        className={`py-2 px-2.5 rounded-[14px] text-[11px] font-semibold border inline-flex items-center justify-center gap-1 transition tactile-press ${
                          active
                            ? `bg-gradient-to-r ${c.chipTint} text-white border-transparent shadow-md`
                            : isDark
                            ? "bg-white/[0.05] border-white/10 text-white/75 hover:text-white"
                            : "bg-[#F4F6FA] border-black/[0.06] text-[#374151] hover:bg-[#EBF0F7]"
                        }`}
                      >
                        <span>{c.emoji}</span>
                        <span>{c.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 底部行动按钮 */}
              <div className="space-y-1.5 pt-0.5">
                <button
                  type="button"
                  onClick={() => onEnterApp(true, pickedChannel)}
                  className="w-full py-2.5 rounded-full bg-gradient-to-r from-[#2563EB] via-[#7C3AED] to-[#EC4899] text-white text-[13px] font-bold flex items-center justify-center gap-1.5 shadow-[0_12px_24px_-8px_rgba(124,58,237,0.6)] tactile-press"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>跟着刘看山 30 秒玩转知界</span>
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
            </div>
          </motion.div>
        </motion.div>
      )}

      {mode === "tour" && curStep && (
        <motion.div
          key="zhijie-tour"
          initial={{ opacity: 0, y: 26 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 26 }}
          transition={{ type: "spring", stiffness: 390, damping: 30 }}
          className="absolute inset-x-3 bottom-[88px] z-50 pointer-events-auto"
        >
          <div
            style={{ boxShadow: `0 22px 48px -12px ${curStep.ringColor}` }}
            className={`relative rounded-[28px] overflow-hidden border ${
              isDark
                ? "bg-[#141722]/95 border-white/15 text-[#EDF0F5]"
                : "bg-white/95 border-black/[0.08] text-[#0E1016]"
            } backdrop-blur-xl`}
          >
            {/* 顶部每步专属多彩渐变流光条 */}
            <div className={`h-2 w-full bg-gradient-to-r ${curStep.gradient}`} />

            <div className="p-4 space-y-3">
              {/* 顶部步骤彩标 + 关闭 */}
              <div className="flex items-center justify-between gap-2">
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
                    isDark
                      ? "bg-white/10 text-white border-white/15"
                      : curStep.badgeBg
                  }`}
                >
                  {curStep.stepTag}
                </span>

                <button
                  type="button"
                  onClick={onFinishTour}
                  className={`w-6 h-6 rounded-full flex items-center justify-center transition ${
                    isDark
                      ? "bg-white/10 text-white/75 hover:text-white"
                      : "bg-black/[0.06] text-[#4B5563] hover:text-[#0E1016]"
                  }`}
                  aria-label="退出新手教学"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* 彩色弹跳刘看山 + 趣味对话内容 */}
              <div className="flex items-start gap-3">
                <motion.div
                  key={curStep.kanshanSrc}
                  initial={{ scale: 0.78, rotate: -10, opacity: 0 }}
                  animate={{ scale: 1, rotate: 0, opacity: 1 }}
                  transition={{ type: "spring", stiffness: 420, damping: 20 }}
                  className={`w-[68px] h-[68px] rounded-[20px] shrink-0 bg-gradient-to-br ${curStep.gradient} p-1.5 flex items-center justify-center shadow-md`}
                >
                  <motion.img
                    animate={{ y: [0, -4, 0], rotate: [-2, 2, -2] }}
                    transition={{ duration: 2.4, repeat: Infinity, ease: "easeInOut" }}
                    src={curStep.kanshanSrc}
                    alt="刘看山指导"
                    className="w-full h-full object-contain drop-shadow-[0_6px_10px_rgba(0,0,0,0.28)]"
                  />
                </motion.div>

                <div className="min-w-0 flex-1 space-y-1.5">
                  <h3
                    className={`text-[14.5px] font-bold leading-snug ${
                      isDark ? "text-white" : "text-[#0E1016]"
                    }`}
                  >
                    {curStep.title}
                  </h3>
                  <p
                    className={`text-[11.5px] leading-[1.6] ${
                      isDark ? "text-white/75" : "text-[#4B5563]"
                    }`}
                  >
                    {curStep.body}
                  </p>
                </div>
              </div>

              {/* 彩色小彩蛋提示条 */}
              <div
                className={`rounded-xl px-3 py-1.5 text-[10.5px] font-medium border ${
                  isDark
                    ? "bg-white/[0.05] border-white/10 text-white/80"
                    : "bg-[#F8FAFC] border-black/[0.06] text-[#374151]"
                }`}
              >
                {curStep.tip}
              </div>

              {/* 彩色进度胶囊 + 上一步 / 下一步 */}
              <div className="flex items-center justify-between pt-0.5">
                <div className="flex items-center gap-1.5">
                  {TOUR_STEPS.map((st, i) => (
                    <button
                      key={st.stepTag}
                      type="button"
                      onClick={() => goStep(i)}
                      aria-label={`跳至第 ${i + 1} 步`}
                      style={{
                        backgroundColor:
                          i === stepIdx
                            ? st.dotColor
                            : isDark
                            ? "rgba(255,255,255,0.22)"
                            : "rgba(15,23,42,0.16)",
                      }}
                      className={`h-2 rounded-full transition-all ${
                        i === stepIdx ? "w-6" : "w-2"
                      }`}
                    />
                  ))}
                </div>

                <div className="flex items-center gap-1.5">
                  {stepIdx > 0 && (
                    <button
                      type="button"
                      onClick={() => goStep(stepIdx - 1)}
                      className={`px-3 py-1.5 rounded-full text-[11px] font-semibold transition tactile-press ${
                        isDark
                          ? "bg-white/10 text-white/80 hover:text-white"
                          : "bg-[#F1F5F9] text-[#374151] hover:bg-[#E2E8F0]"
                      }`}
                    >
                      上一步
                    </button>
                  )}
                  {stepIdx < TOUR_STEPS.length - 1 ? (
                    <button
                      type="button"
                      onClick={() => goStep(stepIdx + 1)}
                      className={`px-4 py-1.5 rounded-full bg-gradient-to-r ${curStep.gradient} text-white text-[11.5px] font-bold inline-flex items-center gap-1 shadow-md tactile-press`}
                    >
                      <span>下一步</span>
                      <ArrowRight className="w-3 h-3" />
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={handleGraduate}
                      className={`px-4 py-1.5 rounded-full bg-gradient-to-r ${curStep.gradient} text-white text-[11.5px] font-bold inline-flex items-center gap-1 shadow-md tactile-press`}
                    >
                      <span>🎊 毕业开玩！</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
