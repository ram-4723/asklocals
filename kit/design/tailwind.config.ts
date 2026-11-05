import type { Config } from "tailwindcss";
const v = (n: string) => `rgb(var(--color-${n}) / <alpha-value>)`;
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  darkMode: "class",
  theme: {
    container: { center: true, padding: "1rem", screens: { "2xl": "1200px" } },
    extend: {
      colors: {
        bg: v("bg"), surface: v("surface"), "surface-2": v("surface-2"),
        fg: v("text"), muted: v("muted"), border: v("border"),
        primary: { DEFAULT: v("primary"), hover: v("primary-hover"), soft: v("primary-soft") },
        accent: v("accent"), sun: v("sun"), success: v("success"), warning: v("warning"), danger: v("danger"),
      },
      fontFamily: { sans: ["var(--font-sans)"], display: ["var(--font-display)"] },
      borderRadius: { sm: "var(--radius-sm)", md: "var(--radius-md)", lg: "var(--radius-lg)", xl: "var(--radius-xl)" },
      boxShadow: { sm: "var(--shadow-sm)", md: "var(--shadow-md)", lg: "var(--shadow-lg)" },
      transitionTimingFunction: { out: "var(--ease-out)", in: "var(--ease-in)" },
      transitionDuration: { fast: "150ms", base: "240ms", slow: "400ms" },
      keyframes: { "pin-pulse": { "0%": { transform: "scale(.6)", opacity: ".7" }, "100%": { transform: "scale(2.4)", opacity: "0" } } },
      animation: { "pin-pulse": "pin-pulse 2s var(--ease-out) infinite" },
    },
  },
  plugins: [],
} satisfies Config;
