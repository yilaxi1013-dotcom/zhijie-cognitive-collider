import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: [
          "var(--font-sans)",
          "var(--font-latin)",
          '"MiSans"',
          '"PingFang SC"',
          '"Hiragino Sans GB"',
          "system-ui",
          "sans-serif",
        ],
        serif: [
          "var(--font-serif)",
          '"Songti SC"',
          '"STSong"',
          "Georgia",
          "serif",
        ],
        mono: [
          "var(--font-mono)",
          '"SF Mono"',
          "ui-monospace",
          "monospace",
        ],
      },
      colors: {
        paper: "#F3F1EB",
        ivory: "#FDFCF9",
        obsidian: "#111214",
        ink: "#121315",
        inkMuted: "#6F6D66",
        vermilion: "#E8481C",
        champagne: "#E6B86A",
        alipay: "#1677FF",
      },
    },
  },
  plugins: [],
};

export default config;
