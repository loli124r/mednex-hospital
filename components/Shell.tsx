"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { Menu, Bell, Search, Sun, Moon, Languages, PanelLeftClose } from "lucide-react";
import { useState } from "react";
import { NAV } from "@/lib/nav";
import { usePrefs } from "@/lib/prefs";
import { useDb } from "@/lib/store";
import { asset } from "@/lib/asset";
import { search } from "@/lib/derive";

export default function Shell({ children }: { children: React.ReactNode }) {
  const { t, lang, theme, toggleLang, toggleTheme } = usePrefs();
  const path = usePathname();
  const router = useRouter();
  const S = useDb();
  const [q, setQ] = useState("");
  const [focus, setFocus] = useState(false);
  const [bell, setBell] = useState(false);
  const hits = search(S.db, q);
  const go = (href: string, pend?: { slug: string; q?: string; open?: string }) => { S.setPending(pend ?? null); router.push(href); setQ(""); setBell(false); };
  const lvl = { critical: "text-red-500", warn: "text-amber-500", info: "text-a2" };
  const [open, setOpen] = useState(true);
  const [drawer, setDrawer] = useState(false);
  const rtl = lang === "ar";
  const iconBtn = "grid h-10 w-10 place-items-center rounded-xl border border-line bg-surface transition hover:-translate-y-0.5 hover:shadow-glow";

  return (
    <div className="flex h-dvh overflow-hidden">
      {drawer && <div className="fixed inset-0 z-30 bg-black/50 md:hidden" onClick={() => setDrawer(false)} />}
      <motion.aside
        animate={{ width: open ? 264 : 80 }} transition={{ type: "spring", stiffness: 260, damping: 30 }}
        className={`fixed inset-y-0 start-0 z-40 flex flex-col border-e border-line bg-card md:static ${drawer ? "" : rtl ? "translate-x-full md:translate-x-0" : "-translate-x-full md:translate-x-0"}`}
      >
        <div className="p-3">
          <div className="grid place-items-center rounded-2xl bg-white p-2">
            <img src={asset("/logo.webp")} alt="MEDNEX HOSPITAL" className={open ? "w-44" : "w-12 object-cover object-top h-12"} />
          </div>
        </div>
        <nav className="flex-1 space-y-1 overflow-y-auto px-3 pb-3">
          {NAV.map((n) => {
            const active = n.href === "/" ? path === "/" : path.startsWith(n.href);
            return (
              <Link key={n.href} href={n.href} onClick={() => setDrawer(false)} className={`relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition-colors ${active ? "text-white" : "text-mute hover:bg-surface hover:text-fg"}`}>
                {active && <motion.div layoutId="nav-active" className="grad-bg absolute inset-0 rounded-xl shadow-glow" transition={{ type: "spring", stiffness: 380, damping: 32 }} />}
                <n.icon className="relative h-5 w-5 shrink-0" />
                <AnimatePresence>{open && <motion.span initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="relative whitespace-nowrap">{t(n.en, n.ar)}</motion.span>}</AnimatePresence>
              </Link>
            );
          })}
        </nav>
        <button onClick={() => setOpen(!open)} className="m-3 hidden items-center justify-center gap-2 rounded-xl border border-line py-2 text-mute hover:text-fg md:flex">
          <PanelLeftClose className={`h-5 w-5 transition ${open ? "" : "rotate-180"} ${rtl ? "scale-x-[-1]" : ""}`} />
        </button>
      </motion.aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="relative z-20 flex items-center gap-3 border-b border-line bg-bg/80 px-4 py-3 backdrop-blur-xl">
          <button className={`${iconBtn} md:hidden`} onClick={() => setDrawer(true)} aria-label="menu"><Menu className="h-5 w-5" /></button>
          <label className="relative max-w-md flex-1">
            <Search className="absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-mute" />
            <input value={q} onChange={(e) => setQ(e.target.value)} onFocus={() => setFocus(true)} onBlur={() => setTimeout(() => setFocus(false), 180)} placeholder={t("Search patients, doctors, drugs...", "ابحث عن مريض، طبيب، دواء...")} className="w-full rounded-xl border border-line bg-surface py-2.5 ps-10 pe-3 text-sm outline-none transition focus:border-a1 focus:ring-4 focus:ring-a1/10" />
          {focus && q.trim().length >= 2 && (
              <div className="absolute inset-x-0 top-12 z-30 max-h-80 overflow-y-auto rounded-2xl border border-line bg-card p-1 shadow-glow">
                {hits.length ? hits.map((h, i) => <button key={i} type="button" onMouseDown={() => go(h.href, h.pend)} className="block w-full rounded-xl px-3 py-2 text-start text-sm hover:bg-surface"><b>{t(h.en, h.ar)}</b><span className="block text-xs text-mute">{h.sub}</span></button>) : <div className="p-3 text-sm text-mute">{t("No results", "لا نتائج")}</div>}
              </div>
            )}
          </label>
          <span className="flex-1" />
          <button className={`${iconBtn} relative`} aria-label="notifications" onClick={() => setBell(!bell)}><Bell className="h-5 w-5" />{S.unread > 0 && <span className="absolute -end-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white">{S.unread}</span>}</button>
          <AnimatePresence>
            {bell && (
              <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} className="absolute end-4 top-full z-30 mt-2 max-h-[70vh] w-80 overflow-y-auto rounded-2xl border border-line bg-card p-2 shadow-glow">
                <div className="flex items-center justify-between px-2 py-1"><b>{t("Notifications", "الإشعارات")}</b><button className="text-xs text-a2" onClick={() => S.markRead(S.notifs.map((n) => n.id))}>{t("Mark all read", "تحديد الكل كمقروء")}</button></div>
                {S.notifs.length ? S.notifs.map((n) => (
                  <button key={n.id} onClick={() => { S.markRead([n.id]); go(n.href, n.pend); }} className={`block w-full rounded-xl px-3 py-2 text-start text-sm hover:bg-surface ${S.db.read.includes(n.id) ? "opacity-50" : ""}`}>
                    <span className={lvl[n.level]}>●</span> {t(n.en, n.ar)}
                  </button>
                )) : <p className="p-3 text-sm text-mute">{t("All clear", "لا توجد إشعارات")}</p>}
              </motion.div>
            )}
          </AnimatePresence>
          <button className={iconBtn} onClick={toggleLang} aria-label="language"><Languages className="h-5 w-5" /></button>
          <button className={iconBtn} onClick={toggleTheme} aria-label="theme">
            <AnimatePresence mode="wait" initial={false}>
              <motion.span key={theme} initial={{ rotate: -90, opacity: 0 }} animate={{ rotate: 0, opacity: 1 }} exit={{ rotate: 90, opacity: 0 }} transition={{ duration: 0.2 }}>
                {theme === "dark" ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
              </motion.span>
            </AnimatePresence>
          </button>
        </header>
        <main className="flex-1 overflow-y-auto p-4 md:p-6">{children}</main>
      </div>
    </div>
  );
}
