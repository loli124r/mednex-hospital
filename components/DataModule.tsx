"use client";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Plus, X, Trash2, Pencil, ChevronsRight } from "lucide-react";
import TiltCard from "./TiltCard";
import { usePrefs } from "@/lib/prefs";
import { useDb, now } from "@/lib/store";
import type { Mod, Row, Bi } from "@/lib/modules";

const inp = "w-full rounded-xl border border-line bg-surface px-3 py-2.5 text-sm outline-none focus:border-a1 focus:ring-4 focus:ring-a1/10";
const btn = "rounded-lg border border-line bg-surface px-2.5 py-1 text-xs font-bold transition hover:-translate-y-0.5 hover:shadow-glow";

export default function DataModule({ cfg }: { cfg: Mod }) {
  const { t } = usePrefs();
  const S = useDb();
  const rows = S.rows(cfg.slug);
  const d = (r: Row) => (cfg.derive ? cfg.derive(r) : r);
  const setRows = (r: Row[]) => S.setRows(cfg.slug, r);
  const [q, setQ] = useState("");
  const [form, setForm] = useState<Row | null>(null);
  const [err, setErr] = useState("");
  const [msg, setMsg] = useState("");
  const pkeys = cfg.fields.filter((f) => f.type === "patient").map((f) => f.key);

  useEffect(() => { if (S.pending?.slug === cfg.slug) { setQ(S.pending.q ?? ""); S.setPending(null); } }, [S.pending]); // eslint-disable-line react-hooks/exhaustive-deps

  const tb = (b: Bi) => t(b[0], b[1]);
  const flash = (m: string) => { setMsg(m); setTimeout(() => setMsg(""), 2800); };
  const editing = !!form && rows.some((r) => r.id === form.id);
  const hay = (r: Row) => Object.entries(r).map(([k, v]) => (pkeys.includes(k) ? `${v} ${S.pname(String(v))}` : v)).join(" ").toLowerCase();
  const shown = rows.filter((r) => hay(r).includes(q.toLowerCase()));
  const cols = [...cfg.fields.map((f) => ({ key: f.key, en: f.en, ar: f.ar })), ...(cfg.extra ?? [])];
  const stLabel = (v: string) => { const f = cfg.flow?.find((x) => x[0] === v); return f ? tb(f) : v; };
  const show = (r: Row, k: string) => (pkeys.includes(k) ? `${S.pname(String(r[k]))} (${r[k]})` : r[k] === "" || r[k] === undefined ? "—" : String(r[k]));
  const patientOpts = (admittedOnly?: boolean) => S.db.rows.patients.filter((p) => !admittedOnly || S.admitted().includes(p.id)).map((p) => ({ v: p.id, l: `${p.name} (${p.id})` }));

  function openNew() {
    const f: Row = { id: cfg.slug + "-" + Date.now(), created: now() };
    for (const x of cfg.fields) {
      if (x.type === "patient") { const o = patientOpts(x.admittedOnly); if (!o.length) return flash(x.admittedOnly ? t("No admitted patients — admit a patient from Beds first", "لا يوجد مرضى منومون — أدخل مريضاً من صفحة الأسرة أولاً") : t("Register a patient first", "سجّل مريضاً أولاً")); f[x.key] = o[0].v; }
      else f[x.key] = x.def ?? (x.type === "select" ? x.options![0] : "");
    }
    if (cfg.flow) f.status = cfg.flow[0][0];
    setErr(""); setForm(f);
  }
  function save() {
    if (!form) return;
    const r: Row = { ...form };
    for (const f of cfg.fields) {
      const v = r[f.key];
      if (f.type === "number") {
        if (v === "" || v === undefined) { if (f.optional) { r[f.key] = ""; continue; } return setErr(t(`${f.en} is required`, `${f.ar} مطلوب`)); }
        const n = Number(v);
        if (!isFinite(n) || (f.min !== undefined && n < f.min) || (f.max !== undefined && n > f.max)) return setErr(t(`${f.en}: value out of range`, `${f.ar}: قيمة غير صحيحة`));
        r[f.key] = n;
      } else if (!f.optional && String(v ?? "").trim() === "") return setErr(t(`${f.en} is required`, `${f.ar} مطلوب`));
    }
    const res = cfg.validate?.(r, rows, { patient: S.patient });
    if (res?.error) return setErr(tb(res.error));
    const out = d({ ...r, ...(res?.patch ?? {}) } as Row);
    setRows(editing ? rows.map((x) => (x.id === out.id ? out : x)) : [out, ...rows]);
    setForm(null); flash(t("Saved ✓", "تم الحفظ ✓"));
  }
  function advance(r: Row) {
    const fl = cfg.flow!, i = fl.findIndex((f) => f[0] === r.status), next = fl[i + 1] ?? (cfg.cycle ? fl[0] : undefined);
    if (!next) return;
    const g = cfg.guard?.(r, next[0]); if (g) return flash(tb(g));
    const lk = cfg.link?.(r, next[0], S.db.rows); if (lk?.error) return flash(tb(lk.error));
    S.update((dd) => ({ ...dd, rows: { ...dd.rows, ...(lk?.set ?? {}), [cfg.slug]: dd.rows[cfg.slug].map((x) => (x.id === r.id ? d({ ...x, status: next[0] }) : x)) } }));
  }
  function act(a: NonNullable<Mod["actions"]>[number], r: Row) {
    const out = a.run(r); if (!out) return;
    if (Array.isArray(out)) return flash(tb(out));
    setRows(rows.map((x) => (x.id === r.id ? d(out) : x)));
  }
  const canAdvance = (r: Row) => cfg.flow && (cfg.cycle || r.status !== cfg.flow[cfg.flow.length - 1][0]);
  const dot = (r: Row) => { const i = cfg.flow!.findIndex((f) => f[0] === r.status), last = i === cfg.flow!.length - 1; return last && !cfg.cycle ? "text-emerald-500" : i === 0 ? "text-mute" : "text-amber-500"; };
  const title = (r: Row) => (pkeys.includes(cfg.fields[0].key) ? S.pname(String(r[cfg.fields[0].key])) : String(r[cfg.fields[0].key]));

  const card = (r: Row) => (
    <motion.div key={r.id} layout initial={{ opacity: 0, scale: 0.94 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.9 }}>
      <TiltCard max={5}>
        <div className="flex items-start justify-between gap-2">
          <div className="font-extrabold">{title(r)}{pkeys.includes(cfg.fields[0].key) && <span className="block text-[11px] font-normal text-mute">{String(r[cfg.fields[0].key])}</span>}</div>
          {cfg.flow && <span className={`rounded-full bg-surface px-3 py-1 text-xs font-bold ${dot(r)}`}>{stLabel(String(r.status))}</span>}
        </div>
        <div className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
          {cols.slice(1).map((c) => (
            <div key={c.key} className={c.key === "warning" || c.key === "result" ? "col-span-2" : ""}>
              <div className="text-[11px] text-mute">{t(c.en, c.ar)}</div>
              <div>{cfg.cell?.[c.key]?.(r) ?? show(r, c.key)}</div>
            </div>
          ))}
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          {canAdvance(r) && <button className={`${btn} grad-bg border-0 text-white`} onClick={() => advance(r)}><ChevronsRight className="inline h-3.5 w-3.5 rtl:rotate-180" /> {t("Next status", "الحالة التالية")}</button>}
          {cfg.actions?.filter((a) => !a.show || a.show(r)).map((a) => <button key={a.en} className={btn} onClick={() => act(a, r)}>{t(a.en, a.ar)}</button>)}
          <button className={btn} onClick={() => { setErr(""); setForm({ ...r }); }} aria-label="edit"><Pencil className="h-3.5 w-3.5" /></button>
          <button className={`${btn} text-red-500`} onClick={() => { setRows(rows.filter((x) => x.id !== r.id)); flash(t("Deleted", "تم الحذف")); }} aria-label="delete"><Trash2 className="h-3.5 w-3.5" /></button>
        </div>
      </TiltCard>
    </motion.div>
  );

  return (
    <div>
      <h1 className="text-2xl font-extrabold">{t(cfg.en, cfg.ar)}</h1>
      <div className="my-4 flex gap-3">
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("Search...", "بحث...")} className={inp} />
        <button onClick={openNew} className="grad-bg flex shrink-0 items-center gap-2 rounded-xl px-4 text-sm font-bold text-white shadow-glow transition hover:-translate-y-0.5"><Plus className="h-4 w-4" />{t("Add", "إضافة")}</button>
      </div>
      {cfg.groupBy ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {cfg.groups!.map((g) => (
            <div key={g} className="space-y-3">
              <div className={`font-extrabold ${g === "1" ? "text-red-500" : g === "2" ? "text-amber-500" : "text-mute"}`}>{t("Level", "المستوى")} {g}</div>
              <AnimatePresence>{shown.filter((r) => String(r[cfg.groupBy!]) === g).map(card)}</AnimatePresence>
            </div>
          ))}
        </div>
      ) : <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3"><AnimatePresence>{shown.map(card)}</AnimatePresence></div>}
      {!shown.length && <p className="py-12 text-center text-mute">{t("No records found", "لا توجد سجلات")}</p>}

      <AnimatePresence>{msg && <motion.div initial={{ y: 60, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 60, opacity: 0 }} className="fixed bottom-6 start-1/2 z-50 -translate-x-1/2 rounded-2xl border border-a1 bg-card px-5 py-3 text-sm font-bold shadow-glow">{msg}</motion.div>}</AnimatePresence>
      <AnimatePresence>
        {form && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-black/50 p-4" onClick={() => setForm(null)}>
            <motion.div initial={{ y: 40, scale: 0.95 }} animate={{ y: 0, scale: 1 }} exit={{ y: 40, scale: 0.95 }} onClick={(e) => e.stopPropagation()} className="w-full max-w-md space-y-3 rounded-3xl border border-line bg-card p-6">
              <div className="flex justify-between"><b>{editing ? t("Edit", "تعديل") : t("Add", "إضافة")} — {t(cfg.en, cfg.ar)}</b><button onClick={() => setForm(null)} aria-label="close"><X className="h-5 w-5" /></button></div>
              {cfg.fields.map((f) => (
                <label key={f.key} className="block text-xs text-mute">{t(f.en, f.ar)}{f.optional ? ` (${t("optional", "اختياري")})` : ""}
                  {f.type === "patient" ? (
                    <select className={`${inp} mt-1 text-fg`} value={String(form[f.key])} onChange={(e) => setForm({ ...form, [f.key]: e.target.value })}>{patientOpts(f.admittedOnly).map((o) => <option key={o.v} value={o.v}>{o.l}</option>)}</select>
                  ) : f.type === "select" ? (
                    <select className={`${inp} mt-1 text-fg`} value={String(form[f.key])} onChange={(e) => setForm({ ...form, [f.key]: e.target.value })}>{f.options!.map((o) => <option key={o}>{o}</option>)}</select>
                  ) : (
                    <input className={`${inp} mt-1 text-fg`} type={f.type === "number" ? "number" : f.type === "date" ? "date" : "text"} step="any" value={String(form[f.key] ?? "")} onChange={(e) => setForm({ ...form, [f.key]: e.target.value })} />
                  )}
                </label>
              ))}
              {err && <p className="text-sm font-bold text-red-500">{err}</p>}
              <button onClick={save} className="grad-bg w-full rounded-xl py-2.5 font-bold text-white">{t("Save", "حفظ")}</button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
