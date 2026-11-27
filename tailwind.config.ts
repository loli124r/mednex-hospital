import type { Config } from "tailwindcss";
const c = (v: string) => `rgb(var(--${v}) / <alpha-value>)`;
export default {
  darkMode: "class",
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}", "./lib/**/*.{ts,tsx}"],
  theme: { extend: {
    colors: { bg: c("bg"), surface: c("surface"), card: c("card"), fg: c("fg"), mute: c("mute"), line: c("line"), a1: c("a1"), a2: c("a2") },
    boxShadow: { glow: "0 20px 50px -20px rgb(var(--a1) / .35)" },
    fontFamily: { sans: ["Cairo", "system-ui", "sans-serif"] },
  } },
  plugins: [],
} satisfies Config;
