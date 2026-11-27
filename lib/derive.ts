import { MODULES, Row, Bi, labFlag, newsScore } from "./modules";
import type { Db } from "./store";

export type TItem = { ts: string; pid: string; en: string; ar: string; slug: string };
export type Notif = { id: string; level: "critical" | "warn" | "info"; en: string; ar: string; href: string; pend?: { slug: string; q?: string; open?: string } };
const pn = (db: Db, id: string) => String(db.rows.patients.find((p) => p.id === id)?.name ?? id);

export function timeline(db: Db, pid?: string): TItem[] {
  const out: TItem[] = [];
  MODULES.forEach((m) => {
    if (!m.tl) return;
    (db.rows[m.slug] ?? []).forEach((r) => {
      const id = String(r.patient); if (pid && id !== pid) return;
      const f = m.flow?.find((x) => x[0] === r.status);
      const [en, ar] = m.tl!(r, (f ?? [String(r.status), String(r.status)]) as Bi);
      out.push({ ts: String(r.created ?? ""), pid: id, en, ar, slug: m.slug });
    });
  });
  db.events.forEach((e) => { if (!pid || e.pid === pid) out.push({ ...e, slug: "beds" }); });
  return out.sort((a, b) => b.ts.localeCompare(a.ts));
}

export function buildNotifs(db: Db): Notif[] {
  const n: Notif[] = [], R = db.rows, lim = new Date(Date.now() + 90 * 864e5).toISOString().slice(0, 10);
  R.emergency?.filter((e) => e.level === "1" && e.status !== "Discharged").forEach((e) => n.push({ id: "er:" + e.id, level: "critical", en: `Critical ER patient: ${e.patient}`, ar: `مريض حرج في الطوارئ: ${e.patient}`, href: "/emergency" }));
  R.laboratory?.filter((l) => l.result !== "" && l.result !== undefined && labFlag(String(l.test), +l.result) === "critical").forEach((l) => n.push({ id: "lab:" + l.id, level: "critical", en: `Critical lab result: ${l.test} — ${pn(db, String(l.patient))}`, ar: `نتيجة مخبرية حرجة: ${l.test} — ${pn(db, String(l.patient))}`, href: "/laboratory", pend: { slug: "laboratory", q: String(l.patient) } }));
  const last: Record<string, Row> = {}; R.nursing?.forEach((v) => { if (!last[String(v.patient)] || String(v.created) >= String(last[String(v.patient)].created)) last[String(v.patient)] = v; });
  Object.values(last).forEach((v) => { const s = newsScore(v); if (s >= 3) n.push({ id: `vit:${v.id}`, level: s >= 5 ? "critical" : "warn", en: `Vitals ${s >= 5 ? "deterioration" : "watch"}: ${pn(db, String(v.patient))} (score ${s})`, ar: `علامات حيوية ${s >= 5 ? "متدهورة" : "تحت المراقبة"}: ${pn(db, String(v.patient))} (${s})`, href: "/nursing" }); });
  R.pharmacy?.forEach((d) => { if (+d.stock < +d.min) n.push({ id: "ph:" + d.id, level: "warn", en: `Low drug stock: ${d.drug}`, ar: `مخزون دواء منخفض: ${d.drug}`, href: "/pharmacy" }); if (String(d.expiry) <= lim) n.push({ id: "exp:" + d.id, level: "warn", en: `Expiring soon: ${d.drug} (${d.expiry})`, ar: `ينتهي قريباً: ${d.drug} (${d.expiry})`, href: "/pharmacy" }); });
  R.inventory?.filter((i) => +i.stock < +i.min).forEach((i) => n.push({ id: "inv:" + i.id, level: "warn", en: `Low inventory: ${i.item}`, ar: `مخزون منخفض: ${i.item}`, href: "/inventory" }));
  R.billing?.filter((b) => +b.balance > 0).forEach((b) => n.push({ id: `bill:${b.id}:${b.balance}`, level: "info", en: `Outstanding ${Number(b.balance).toLocaleString("en-US")} IQD — ${pn(db, String(b.patient))}`, ar: `مبلغ مستحق ${Number(b.balance).toLocaleString("en-US")} د.ع — ${pn(db, String(b.patient))}`, href: "/billing" }));
  if (!R.beds?.some((b) => b.status === "available")) n.push({ id: "beds:full", level: "critical", en: "No free beds", ar: "لا توجد أسرة شاغرة", href: "/beds" });
  const o = { critical: 0, warn: 1, info: 2 }; return n.sort((a, b) => o[a.level] - o[b.level]);
}

export type SItem = { en: string; ar: string; sub: string; href: string; pend: { slug: string; q?: string; open?: string } };
export function search(db: Db, q: string): SItem[] {
  q = q.trim().toLowerCase(); if (q.length < 2) return [];
  const out: SItem[] = [], has = (...v: unknown[]) => v.join(" ").toLowerCase().includes(q);
  db.rows.patients.forEach((p) => has(p.name, p.id, p.allergy, p.condition, p.phone) && out.push({ en: String(p.name), ar: String(p.name), sub: `${p.id} · patient`, href: "/patients", pend: { slug: "patients", open: p.id } }));
  const add = (slug: string, label: (r: Row) => string, tag: Bi, hay: (r: Row) => unknown[]) => db.rows[slug]?.forEach((r) => has(...hay(r)) && out.push({ en: label(r), ar: label(r), sub: tag[0], href: "/" + slug, pend: { slug, q: label(r) } }));
  add("doctors", (r) => String(r.name), ["doctor", "طبيب"], (r) => [r.name, r.specialty]);
  add("pharmacy", (r) => String(r.drug), ["drug", "دواء"], (r) => [r.drug, r.category]);
  add("inventory", (r) => String(r.item), ["inventory", "مخزون"], (r) => [r.item, r.department]);
  (["laboratory", "radiology", "prescriptions", "billing", "operating-rooms"] as const).forEach((s) => db.rows[s]?.forEach((r) => { const nm = pn(db, String(r.patient)); if (has(nm, r.test, r.exam, r.medication, r.service, r.procedure)) out.push({ en: `${nm} — ${r.test ?? r.exam ?? r.medication ?? r.service ?? r.procedure}`, ar: `${nm} — ${r.test ?? r.exam ?? r.medication ?? r.service ?? r.procedure}`, sub: s, href: "/" + s, pend: { slug: s, q: nm } }); }));
  return out.slice(0, 8);
}
