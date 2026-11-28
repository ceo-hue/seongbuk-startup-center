import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      // 디자인 토큰 (app/styles/tokens.css) — 라이트/다크 전환이 자동으로 따라온다.
      colors: {
        bg: "var(--bg)",
        surface: "var(--surface)",
        ink: "var(--ink)",
        muted: "var(--muted)",
        line: "var(--line)",
        accent: "var(--accent)",
        "accent-ink": "var(--accent-ink)",
        sand: "var(--sand)",
        "inverse-bg": "var(--inverse-bg)",
        "inverse-ink": "var(--inverse-ink)",
        "ink-tint": "var(--ink-tint)",
        "accent-tint": "var(--accent-tint)",
        ok: "var(--ok)",
        warn: "var(--warn)",
        danger: "var(--danger)",
        info: "var(--info)",
        "ok-bg": "var(--ok-bg)",
        "warn-bg": "var(--warn-bg)",
        "danger-bg": "var(--danger-bg)",
        "info-bg": "var(--info-bg)",
      },
      fontFamily: {
        display: "var(--f-display)",
        body: "var(--f-body)",
        mono: "var(--f-mono)",
      },
      borderRadius: {
        card: "var(--radius)",
      },
    },
  },
  plugins: [],
};
export default config;
