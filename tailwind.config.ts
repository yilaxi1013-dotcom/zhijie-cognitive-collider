import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      fontFamily: {
        // -apple-system 置首：iPhone / Mac 上直接用真正的 SF Pro，
        // 其余平台回落到 Inter（SF 的开源近似字形），中文走 PingFang SC。
        // 原先首位是 var(--font-sans) / var(--font-latin)，这两个变量
        // 全项目从未定义，导致 layout.tsx 加载的 Inter 实际未生效。
        sans: [
          "-apple-system",
          "BlinkMacSystemFont",
          "var(--font-inter)",
          '"Segoe UI"',
          '"MiSans"',
          '"PingFang SC"',
          '"Hiragino Sans GB"',
          "system-ui",
          "sans-serif",
        ],
        serif: ['"Songti SC"', '"STSong"', "Georgia", "serif"],
        mono: [
          "var(--font-mono)",
          '"SF Mono"',
          "ui-monospace",
          "monospace",
        ],
      },
      // 语义色映射到 globals.css 的 :root token，改一处全站生效。
      // 原有 paper/ivory/obsidian/ink/inkMuted/vermilion/champagne/alipay
      // 八个颜色为支付宝老项目遗留，全项目 0 引用，已移除。
      colors: {
        surface: "var(--surface)",
        elevated: "var(--surface-elevated)",
        label: "var(--label)",
        "label-2": "var(--label-secondary)",
        "label-3": "var(--label-tertiary)",
        separator: "var(--separator)",
        accent: "var(--accent)",
      },
      // 独立命名，避免覆盖项目在用的 rounded-md / rounded-xl / rounded-full
      borderRadius: {
        "ios-sm": "var(--r-sm)",
        "ios-md": "var(--r-md)",
        "ios-lg": "var(--r-lg)",
        "ios-xl": "var(--r-xl)",
      },
      fontSize: {
        caption: ["var(--t-caption)", { lineHeight: "1.45" }],
        footnote: ["var(--t-footnote)", { lineHeight: "1.5" }],
        body: ["var(--t-body)", { lineHeight: "1.55" }],
        headline: ["var(--t-headline)", { lineHeight: "1.4" }],
        title: ["var(--t-title)", { lineHeight: "1.25", letterSpacing: "-0.02em" }],
      },
      transitionTimingFunction: {
        apple: "var(--ease-apple)",
      },
    },
  },
  plugins: [],
};

export default config;
