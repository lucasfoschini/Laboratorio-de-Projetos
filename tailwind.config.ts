import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        // Papéis do design system (valores em app/globals.css, claro e escuro).
        paper:   "rgb(var(--paper) / <alpha-value>)",
        surface: "rgb(var(--surface) / <alpha-value>)",
        sunken:  "rgb(var(--sunken) / <alpha-value>)",
        ink:     "rgb(var(--ink) / <alpha-value>)",
        muted:   "rgb(var(--muted) / <alpha-value>)",
        faint:   "rgb(var(--faint) / <alpha-value>)",
        line: {
          DEFAULT: "rgb(var(--line) / <alpha-value>)",
          strong:  "rgb(var(--line-strong) / <alpha-value>)",
        },
        signal: {
          DEFAULT: "rgb(var(--signal) / <alpha-value>)",
          text:    "rgb(var(--signal-text) / <alpha-value>)",
          soft:    "rgb(var(--signal-soft) / <alpha-value>)",
        },
        "on-signal": "#0B0D06", // texto sobre o fósforo, igual nos dois temas (15:1)
        ok:   { DEFAULT: "rgb(var(--ok) / <alpha-value>)",   soft: "rgb(var(--ok-soft) / <alpha-value>)" },
        warn: { DEFAULT: "rgb(var(--warn) / <alpha-value>)", soft: "rgb(var(--warn-soft) / <alpha-value>)" },
        bad:  { DEFAULT: "rgb(var(--bad) / <alpha-value>)",  soft: "rgb(var(--bad-soft) / <alpha-value>)" },
      },
      fontFamily: {
        display: ["var(--font-display)", "system-ui", "sans-serif"],
        body:    ["var(--font-display)", "system-ui", "sans-serif"],
        serif:   ["var(--font-serif)", "Georgia", "serif"],
        mono:    ["var(--font-mono)", "ui-monospace", "monospace"],
      },
      boxShadow: {
        "card-md": "0 8px 24px -8px rgb(0 0 0 / .25), 0 0 0 1px rgb(var(--line))",
        "card-lg": "0 24px 64px -16px rgb(0 0 0 / .45), 0 0 0 1px rgb(var(--line))",
        glow:      "0 0 0 1px rgb(var(--glow) / .35), 0 8px 32px -8px rgb(var(--glow) / .45)",
        sheet:  "0 1px 0 0 rgb(var(--line))",
      },
      borderRadius: {
        DEFAULT: "0.5rem",
        lg: "0.75rem",
        "2xl": "1rem",
        "3xl": "1.5rem",
      },
      animation: {
        "fade-up":   "fadeUp 0.45s ease both",
        "fade-in":   "fadeIn 0.3s ease both",
        "slide-in":  "slideIn 0.3s ease both",
        "pulse-dot": "pulse-dot 2.4s ease-in-out infinite",
      },
      keyframes: {
        fadeUp:  { from: { opacity: "0", transform: "translateY(16px)" }, to: { opacity: "1", transform: "translateY(0)" } },
        fadeIn:  { from: { opacity: "0" }, to: { opacity: "1" } },
        slideIn: { from: { opacity: "0", transform: "translateX(-12px)" }, to: { opacity: "1", transform: "translateX(0)" } },
      },
    },
  },
  plugins: [],
};

export default config;
