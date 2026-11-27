"use client";
import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { X } from "lucide-react";
import { useRouter } from "next/navigation";
import { usePrefs } from "@/lib/prefs";
import { useDb } from "@/lib/store";

const STYLE: Record<string, string> = { available: "border-emerald-500 text-emerald-500", occupied: "border-red-500 text-red-500 bg-red-500/10", reserved: "border-amber-500 text-amber-500", maintenance: "border-mute text-mute opacity-70" };
const LABEL: Record<string, [string, string]> = { available: ["Available", "متاح"], occupied: ["Occupied", "مشغول"], reserved: ["Reserved", "محجوز"], maintenance: ["Maintenance", "صيانة"] };
const WARDS: [string, string, string][] = [["ICU", "Intensive Care", "العناية المركزة"], ["W", "General Ward", "الردهة العامة"], ["ISO", "Isolation", "العزل"]];

export default function Beds() {
  const { t } = usePrefs();
  const S = useDb();
  const router = useRouter();
  const beds = S.rows("beds");
  const [sel, setSel] = useState<string | null>(null);
  const [pid, setPid] = useState("");
  const bed = beds.find((b) => b.id === sel);
  const free = S.db.rows.patients.filter((p) => !S.admitted().includes(p.id));
  const setBed = (id: string, status: string, patient = "") => S.update((d) => ({ ...d, rows: { ...d.rows, beds: d.rows.beds.map((b) => (b.id === id ? { ...b, status, patient } : b)) } }));
  const close = () => setSel(null);
  const admit = () => { const p = pid || String(free[0]?.id); if (!bed || !p) return; setBed(bed.id, "occupied", p); S.event(p, `Admitted to ${bed.id}`, `أُدخل إلى ${bed.id}`); close(); };
  const discharge = () => { if (!bed) return; S.event(String(bed.patient), `Discharged from ${bed.id}`, `خرج من ${bed.id}`); setBed(bed.id, "available"); close(); };
  const count = (s: string) => beds.filter((b) => b.status === s).length;
  const btn = "w-full rounded-xl border border-line bg-surface py-2 text-sm font-bold";
  return (
    <div>
      <h1 className="text-2xl font-extrabold">{t("Beds & Admissions", "الأسرة والإدخال")}</h1>
      <p className="mb-4 text-sm text-mute">{t("Admit or discharge patients — the bed map updates everywhere", "أدخل المرضى أو أخرجهم — وتتحدث الخريطة في كل النظام")}</p>
      <div className="mb-4 flex flex-wrap gap-4 text-sm">{Object.keys(STYLE).map((s) => <span key={s} className={STYLE[s].split(" ")[1]}>● {t(...LABEL[s])} {count(s)}</span>)}</div>
      {WARDS.map(([w, en, ar]) => (
        <div key={w} className="mb-5"><div className="mb-2 font-bold">{t(en, ar)}</div>
          <div className="grid grid-cols-[repeat(auto-fill,minmax(104px,1fr))] gap-3">
            {beds.filter((b) => b.ward === w).map((b, i) => (
              <motion.button key={b.id} onClick={() => { setSel(b.id); setPid(""); }} initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: i * 0.02 }} whileHover={{ scale: 1.08, rotate: -2 }} whileTap={{ scale: 0.93 }} className={`rounded-2xl border-2 p-3 text-xs font-bold ${STYLE[String(b.status)]}`}>
                {b.id}<br /><span className="block truncate font-normal">{b.patient ? S.pname(String(b.patient)) : t(...LABEL[String(b.status)])}</span>
              </motion.button>
            ))}
          </div>
        </div>
      ))}
      <AnimatePresence>
        {bed && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-50 grid place-items-center bg-black/50 p-4" onClick={close}>
            <motion.div initial={{ y: 40 }} animate={{ y: 0 }} exit={{ y: 40 }} onClick={(e) => e.stopPropagation()} className="w-full max-w-sm space-y-3 rounded-3xl border border-line bg-card p-6">
              <div className="flex justify-between"><b>{bed.id}</b><button onClick={close} aria-label="close"><X className="h-5 w-5" /></button></div>
              {bed.status === "occupied" ? (<>
                <button className="font-bold text-a2 underline" onClick={() => { S.setPending({ slug: "patients", open: String(bed.patient) }); router.push("/patients"); }}>{S.pname(String(bed.patient))} ({String(bed.patient)})</button>
                <button className={`${btn} grad-bg border-0 text-white`} onClick={discharge}>{t("Discharge patient", "إخراج المريض")}</button>
              </>) : (<>
                {free.length ? <select className="w-full rounded-xl border border-line bg-surface px-3 py-2.5 text-sm" value={pid || String(free[0].id)} onChange={(e) => setPid(e.target.value)}>{free.map((p) => <option key={String(p.id)} value={String(p.id)}>{String(p.name)} ({String(p.id)})</option>)}</select> : <p className="text-sm text-mute">{t("All registered patients are admitted", "كل المرضى المسجلين منومون")}</p>}
                {bed.status === "available" && free.length > 0 && <button className={`${btn} grad-bg border-0 text-white`} onClick={admit}>{t("Admit patient", "إدخال مريض")}</button>}
                {bed.status === "reserved" && free.length > 0 && <button className={`${btn} grad-bg border-0 text-white`} onClick={admit}>{t("Admit to reserved bed", "إدخال إلى سرير محجوز")}</button>}
              </>)}
              {bed.status !== "occupied" && <>
                <button className={btn} onClick={() => { setBed(bed.id, "reserved"); close(); }}>{t("Reserve", "حجز")}</button>
                <button className={btn} onClick={() => { setBed(bed.id, "maintenance"); close(); }}>{t("Maintenance", "صيانة")}</button>
                <button className={btn} onClick={() => { setBed(bed.id, "available"); close(); }}>{t("Mark available", "متاح")}</button>
              </>}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
