"use client";
import { createContext, useContext, useEffect, useState, ReactNode } from "react";
type Lang = "ar" | "en"; type Theme = "light" | "dark";
type Ctx = { lang: Lang; theme: Theme; toggleLang: () => void; toggleTheme: () => void; t: (en: string, ar: string) => string };
const C = createContext<Ctx>(null!);
export const usePrefs = () => useContext(C);
export function Prefs({ children }: { children: ReactNode }) {
  const [lang, setLang] = useState<Lang>("ar");
  const [theme, setTheme] = useState<Theme>("light");
  useEffect(() => {
    const l = localStorage.getItem("mx_l") as Lang | null, t = localStorage.getItem("mx_t") as Theme | null;
    if (l) setLang(l);
    setTheme(t ?? (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"));
  }, []);
  useEffect(() => {
    const d = document.documentElement;
    d.classList.toggle("dark", theme === "dark"); d.lang = lang; d.dir = lang === "ar" ? "rtl" : "ltr";
    localStorage.setItem("mx_l", lang); localStorage.setItem("mx_t", theme);
  }, [lang, theme]);
  const v: Ctx = { lang, theme, toggleLang: () => setLang(lang === "ar" ? "en" : "ar"), toggleTheme: () => setTheme(theme === "dark" ? "light" : "dark"), t: (en, ar) => (lang === "ar" ? ar : en) };
  return <C.Provider value={v}>{children}</C.Provider>;
}
