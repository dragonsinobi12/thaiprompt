import type { Config } from "tailwindcss";
import animate from "tailwindcss-animate";

const c = (v: string) => `hsl(var(--${v}) / <alpha-value>)`;

const config: Config = {
  darkMode: ["class"],
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
    "./lib/**/*.{ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        border: c("border"),
        input: c("border"),
        ring: c("ring"),
        background: c("background"),
        foreground: c("foreground"),
        primary: { DEFAULT: c("primary"), foreground: c("primary-foreground") },
        secondary: { DEFAULT: c("secondary"), foreground: c("secondary-foreground") },
        muted: { DEFAULT: c("muted"), foreground: c("muted-foreground") },
        accent: { DEFAULT: c("accent"), foreground: c("accent-foreground") },
        destructive: { DEFAULT: c("destructive"), foreground: c("primary-foreground") },
        card: { DEFAULT: c("card"), foreground: c("foreground") },
        popover: { DEFAULT: c("popover"), foreground: c("foreground") },
        gold: c("gold"),
        type: { prompt: c("type-prompt"), ext: c("type-ext"), ai: c("type-ai") },
      },
      // เพิ่มค่า 12 ให้คลาสอย่าง bg-type-prompt/12 ถูกสร้างขึ้น (สเกลมาตรฐานของ Tailwind ไม่มี 12)
      opacity: {
        12: "0.12",
      },
      borderRadius: {
        lg: "var(--radius)",
        md: "calc(var(--radius) - 4px)",
        sm: "calc(var(--radius) - 8px)",
      },
      fontFamily: {
        sans: ["var(--font-anuphan)", "system-ui", "sans-serif"],
        display: ["var(--font-inter-tight)", "var(--font-anuphan)", "sans-serif"],
        mono: ["var(--font-plex-mono)", "ui-monospace", "monospace"],
      },
      keyframes: {
        "fade-up": {
          from: { opacity: "0", transform: "translateY(10px)" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
        flicker: {
          "0%,100%": { transform: "scale(1) rotate(0deg)", opacity: "1" },
          "30%": { transform: "scale(1.08) rotate(-4deg)", opacity: ".9" },
          "60%": { transform: "scale(.96) rotate(3deg)", opacity: "1" },
        },
        float: {
          "0%,100%": { transform: "translateY(0)" },
          "50%": { transform: "translateY(-8px)" },
        },
      },
      animation: {
        // backwards (ไม่ใช่ both): จบแอนิเมชันแล้วไม่ค้าง transform ไว้ — ถ้าค้าง Safari บน iPhone จะวาดบางส่วนของหน้าไม่ครบ
        // และ position: fixed ด้านในจะถูกขังในกรอบของหน้า
        "fade-up": "fade-up .45s ease-out backwards",
        float: "float 6s ease-in-out infinite",
        flicker: "flicker 1.6s ease-in-out infinite",
      },
    },
  },
  plugins: [animate],
};
export default config;