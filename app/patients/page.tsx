"use client";
import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Plus, X, Trash2, BedDouble } from "lucide-react";
import { usePrefs } from "@/lib/prefs";
import { useDb } from "@/lib/store";
import { timeline } from "@/lib/derive";
import type { Row } from "@/lib/modules";

const inp = "w-full rounded-xl border border-line bg-surface px-3 py-2.5 text-sm outline-none focus:border-a1 focus:ring-4 focus:ring-a1/10";
const COLOR: Record<string, string> = { laboratory: "bg-purple-500", radiology: "bg-sky-500", prescriptions: "bg-emerald-500", billing: "bg-amber-500", nursing: "bg-pink-500", "operating-rooms": "bg-red-500", beds: "bg-a2" };
const empty = { name: "", age: "", blood: "A+", allergy: "None", condition: "", phone: "", emergency: "" };

export default function Patients() {
  const { t } = usePrefs();
  const S = useDb();
  const list = S.rows("patients");
  const [q, setQ] = useState("");
  const [modal, setModal] = useState(false);
  const [open, setOpen] = useState<string | null>(null);
  const [f, setF] = useState(empty);
  const [err, setErr] = useState("");
  const [msg, setMsg] = useState("");
  useEffect(() => { if (S.pending?.slug === "patients") { if (S.pending.open) setOpen(S.pending.open); if (S.pending.q) setQ(S.pending.q); S.setPending(null); } }, [S.pending]); // eslint-disable-line react-hooks/exhaustive-deps
  const shown = useMemo(() => list.filter((p) => Object.values(p).join(" ").toLowerCase().includes(q.toLowerCase())), [list, q]);
  const bedOf = (id: string) => S.rows("beds").find((b) => b.patient === id && b.status === "occupied");
  const pat = list.find((p) => p.id === open);

  function save() {
    const age = Number(f.age);
    if (f.name.trim().length < 3 || !(age >= 0 && f.age !== "" && age < 120)) return setErr(t("Enter a valid name and age", "أدخل اسماً وعمراً صحيحين"));
    const n = Math.max(1000, ...list.map((p) => parseInt(String(p.id).slice(3)) || 0)) + 1;
    const row: Row = { id: `MX-${n}`, name: f.name.trim(), age, blood: f.blood, allergy: f.allergy.trim() || "None", condition: f.condition || "—", phone: f.phone, emergency: f.emergency, created: new Date().toISOString().slice(0, 16).replace("T", " ") };
    S.setRows("patients", [row, ...list]); S.event(row.id, "Registered", "تم التسجيل"); setF(empty); setErr(""); setModal(false);
  }
  function remove(p: Row) {
    const linked = ["laboratory", "radiology", "prescriptions", "billing", "operating-rooms", "nursing"].some((s) => S.rows(s).some((r) => r.patient === p.id)) || bedOf(String(p.id));
    if (linked) { setMsg(t("Cannot delete: patient has linked records or is admitted", "لا يمكن الحذف: للمريض سجلات مرتبطة أو هو منوَّم")); setTimeout(() => setMsg(""), 3000); return; }
    S.setRows("patients", list.filter((x) => x.id !== p.id)); setOpen(null);
  }
  const due = (id: string) => S.rows("billing").filter((b) => b.patient === id).reduce((a, b) => a + +b.balance, 0);

  return (
    <div>
      <h1 className="text-2xl font-extrabold">{t("Patient Management", "إدارة المرضى")}</h1>
      <p className="mb-2 text-sm text-mute">{t("Patients registered here appear in every module", "المرضى المسجلون هنا يظهرون في كل الوحدات")}</p>
      <div className="my-4 flex gap-3">
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("Filter...", "تصفية...")} className={inp} />
        <button onClick={() => setModal(true)} className="grad-bg flex shrink-0 items-center gap-2 rounded-xl px-4 text-sm font-bold text-white shadow-glow transition hover:-translate-y-0.5"><Plus className="h-4 w-4" />{t("Register", "تسجيل")}</button>
      </div>
      <div className="space-y-3">
        <AnimatePresence initial={false}>
          {shown.map((p) => (
            <motion.button key={String(p.id)} layout initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.9 }} whileHover={{ x: 6 }} onClick={() => setOpen(String(p.id))} className="flex w-full flex-wrap items-center gap-4 rounded-2xl border border-line bg-card p-4 text-start shadow-glow">
              <div className="grad-bg grid h-11 w-11 place-items-center rounded-full font-bold text-white">{String(p.name)[0]}</div>
              <div className="min-w-32 flex-1"><div className="font-bold">{String(p.name)}</div><div className="text-xs text-mute">{String(p.id)}</div></div>
              <span className="text-sm">{String(p.age)} {t("yrs", "سنة")}</span>
              <span className="rounded-full bg-surface px-3 py-1 text-xs font-bold text-a2">{String(p.blood)}</span>
              {String(p.allergy) !== "None" && <span className="rounded-full bg-red-500/10 px-3 py-1 text-xs font-bold text-red-500">⚠ {String(p.allergy)}</span>}
              {bedOf(String(p.id)) && <span className="flex items-center gap-1 text-xs text-emerald-500"><BedDouble className="h-4 w-4" />{String(bedOf(String(p.id))!.id)}</span>}
            </motion.button>
          ))}
        </AnimatePresence>
        {!shown.length && <p className="py-10 text-center text-mute">{t("No patients found", "لا يوجد مرضى")}</p>}
      </div>
      <AnimatePresence>{msg && <motion.div initial={{ y: 60, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 60, opacity: 0 }} className="fixed bottom-6 start-1/2 z-50 -translate-x-1/2 rounded-2xl border border-a1 bg-card px-5 py-3 text-sm font-bold shadow-glow">{msg}</motion.div>}</AnimatePresence>

      <AnimatePresence>
        {pat && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-black/50 p-4" onClick={() => setOpen(null)}>
            <motion.div initial={{ y: 40, scale: 0.96 }} animate={{ y: 0, scale: 1 }} exit={{ y: 40 }} onClick={(e) => e.stopPropagation()} className="w-full max-w-lg rounded-3xl border border-line bg-card p-6">
              <div className="flex justify-between"><div><h2 className="text-xl font-extrabold">{String(pat.name)}</h2><div className="text-xs text-mute">{String(pat.id)} · {String(pat.age)} {t("yrs", "سنة")} · {String(pat.blood)}</div></div><button onClick={() => setOpen(null)} aria-label="close"><X className="h-5 w-5" /></button></div>
              <div className="my-4 grid grid-cols-2 gap-3 text-sm">
                <div><div className="text-[11px] text-mute">{t("Allergies", "الحساسية")}</div><b className={String(pat.allergy) === "None" ? "" : "text-red-500"}>{String(pat.allergy)}</b></div>
                <div><div className="text-[11px] text-mute">{t("Chronic", "أمراض مزمنة")}</div>{String(pat.condition)}</div>
                <div><div className="text-[11px] text-mute">{t("Phone", "الهاتف")}</div>{String(pat.phone) || "—"}</div>
                <div><div className="text-[11px] text-mute">{t("Emergency contact", "جهة الطوارئ")}</div>{String(pat.emergency) || "—"}</div>
                <div><div className="text-[11px] text-mute">{t("Admission", "الإدخال")}</div>{bedOf(String(pat.id)) ? <b className="text-emerald-500">{String(bedOf(String(pat.id))!.id)}</b> : t("Not admitted", "غير منوَّم")}</div>
                <div><div className="text-[11px] text-mute">{t("Outstanding balance", "المبلغ المستحق")}</div><b className={due(String(pat.id)) ? "text-red-500" : "text-emerald-500"}>{due(String(pat.id)).toLocaleString("en-US")} IQD</b></div>
              </div>
              <b>{t("Medical timeline", "الجدول الزمني الطبي")}</b>
              <div className="mt-2 max-h-64 space-y-3 overflow-y-auto border-s-2 border-a1/40 ps-4">
                {timeline(S.db, String(pat.id)).map((e, i) => (
                  <motion.div key={i} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.04 }} className="relative text-sm">
                    <span className={`absolute -start-[22px] top-1.5 h-2.5 w-2.5 rounded-full ${COLOR[e.slug] ?? "bg-a1"}`} />
                    <div className="text-[11px] text-mute">{e.ts}</div>{t(e.en, e.ar)}
                  </motion.div>
                ))}
              </div>
              <button onClick={() => remove(pat)} className="mt-5 flex items-center gap-2 text-sm text-red-500"><Trash2 className="h-4 w-4" />{t("Delete patient", "حذف المريض")}</button>
            </motion.div>
          </motion.div>
        )}
        {modal && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-black/50 p-4" onClick={() => setModal(false)}>
            <motion.div initial={{ y: 40, scale: 0.95 }} animate={{ y: 0, scale: 1 }} exit={{ y: 40 }} onClick={(e) => e.stopPropagation()} className="w-full max-w-md space-y-3 rounded-3xl border border-line bg-card p-6">
              <div className="flex justify-between"><b>{t("Register patient", "تسجيل مريض")}</b><button onClick={() => setModal(false)} aria-label="close"><X className="h-5 w-5" /></button></div>
              <input className={inp} placeholder={t("Full name", "الاسم الكامل")} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
              <input className={inp} type="number" placeholder={t("Age", "العمر")} value={f.age} onChange={(e) => setF({ ...f, age: e.target.value })} />
              <select className={inp} value={f.blood} onChange={(e) => setF({ ...f, blood: e.target.value })}>{["A+", "A-", "B+", "B-", "O+", "O-", "AB+", "AB-"].map((b) => <option key={b}>{b}</option>)}</select>
              <input className={inp} placeholder={t("Allergies (e.g. Penicillin, NSAIDs, Aspirin)", "الحساسية (مثل Penicillin أو NSAIDs أو Aspirin)")} value={f.allergy} onChange={(e) => setF({ ...f, allergy: e.target.value })} />
              <input className={inp} placeholder={t("Chronic conditions", "أمراض مزمنة")} value={f.condition} onChange={(e) => setF({ ...f, condition: e.target.value })} />
              <input className={inp} placeholder={t("Phone", "الهاتف")} value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} />
              <input className={inp} placeholder={t("Emergency contact", "جهة اتصال للطوارئ")} value={f.emergency} onChange={(e) => setF({ ...f, emergency: e.target.value })} />
              {err && <p className="text-sm font-bold text-red-500">{err}</p>}
              <button onClick={save} className="grad-bg w-full rounded-xl py-2.5 font-bold text-white">{t("Save", "حفظ")}</button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
