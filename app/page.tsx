"use client";
import { motion } from "framer-motion";
import { Users, BedDouble, Siren, Wallet, Activity, Stethoscope, PackageX, FlaskConical } from "lucide-react";
import Link from "next/link";
import TiltCard from "@/components/TiltCard";
import Counter from "@/components/Counter";
import { usePrefs } from "@/lib/prefs";
import { useDb } from "@/lib/store";
import { timeline } from "@/lib/derive";

const stagger = { hidden: {}, show: { transition: { staggerChildren: 0.08 } } };
const rise = { hidden: { opacity: 0, y: 24 }, show: { opacity: 1, y: 0, transition: { duration: 0.5 } } };

export default function Dashboard() {
  const { t } = usePrefs();
  const S = useDb();
  const R = S.db.rows, beds = R.beds;
  const occ = beds.filter((b) => b.status === "occupied").length, free = beds.filter((b) => b.status === "available").length;
  const pct = Math.round((occ / beds.length) * 100), C = 2 * Math.PI * 48;
  const sum = (rows: typeof beds, k: string) => rows.reduce((a, r) => a + +r[k], 0);
  const paid = sum(R.billing, "paid"), due = sum(R.billing, "balance");
  const low = R.pharmacy.filter((r) => +r.stock < +r.min).length + R.inventory.filter((r) => +r.stock < +r.min).length;
  const byService: Record<string, number> = {}; R.billing.forEach((b) => (byService[String(b.service)] = (byService[String(b.service)] ?? 0) + +b.paid));
  const svc = Object.entries(byService).sort((a, b) => b[1] - a[1]), maxS = Math.max(1, ...svc.map((x) => x[1]));
  const feed = timeline(S.db).slice(0, 7);
  const stat = (href: string, icon: React.ReactNode, n: number, en: string, ar: string) => (
    <motion.div variants={rise}><Link href={href}><TiltCard>
      <div className="flex items-center justify-between text-mute">{icon}<span className="text-xs">{t(en, ar)}</span></div>
      <div className="grad-text mt-3 text-3xl font-extrabold"><Counter to={n} /></div>
    </TiltCard></Link></motion.div>
  );
  return (
    <motion.div variants={stagger} initial="hidden" animate="show">
      <motion.h1 variants={rise} className="text-2xl font-extrabold">{t("Command Center", "مركز قيادة المستشفى")}</motion.h1>
      <motion.p variants={rise} className="mb-5 text-sm text-mute">{t("Live numbers from every module", "أرقام حية من كل الوحدات")}</motion.p>
      <div className="grid gap-4 lg:grid-cols-12">
        <motion.div variants={rise} className="lg:col-span-8"><TiltCard max={4}>
          <div className="mb-4 flex flex-wrap gap-8">
            <div><div className="grad-text text-4xl font-extrabold"><Counter to={R.patients.length} /></div><span className="text-xs text-mute">{t("Registered patients", "المرضى المسجلون")}</span></div>
            <div><div className="grad-text text-4xl font-extrabold"><Counter to={occ} /></div><span className="text-xs text-mute">{t("Admitted now", "منومون حالياً")}</span></div>
            <div><div className="grad-text text-4xl font-extrabold"><Counter to={Math.round(paid / 1000)} /></div><span className="text-xs text-mute">{t("Revenue (K IQD)", "الإيرادات (ألف د.ع)")}</span></div>
            <div><div className="text-4xl font-extrabold text-red-500"><Counter to={Math.round(due / 1000)} /></div><span className="text-xs text-mute">{t("Outstanding (K)", "المستحقات (ألف)")}</span></div>
          </div>
          <b className="text-sm">{t("Revenue by service", "الإيرادات حسب الخدمة")}</b>
          <div className="mt-2 space-y-2">{svc.map(([k, v], i) => (
            <div key={k} className="flex items-center gap-3 text-xs"><span className="w-24 shrink-0">{k}</span>
              <div className="h-3 flex-1 overflow-hidden rounded-full bg-surface"><motion.div className="grad-bg h-full rounded-full" initial={{ width: 0 }} animate={{ width: `${(v / maxS) * 100}%` }} transition={{ duration: 1.1, delay: 0.2 + i * 0.1 }} /></div>
              <span className="w-20 text-end">{v.toLocaleString("en-US")}</span></div>))}
            {!svc.length && <p className="text-sm text-mute">{t("No payments yet", "لا توجد دفعات بعد")}</p>}
          </div>
        </TiltCard></motion.div>
        <motion.div variants={rise} className="lg:col-span-4"><TiltCard>
          <b>{t("Bed occupancy", "إشغال الأسرة")}</b>
          <svg viewBox="0 0 120 120" className="mx-auto my-3 w-40 -rotate-90">
            <circle cx="60" cy="60" r="48" fill="none" stroke="rgb(var(--surface))" strokeWidth="14" />
            <motion.circle cx="60" cy="60" r="48" fill="none" stroke="rgb(var(--a2))" strokeWidth="14" strokeLinecap="round" strokeDasharray={C} initial={{ strokeDashoffset: C }} animate={{ strokeDashoffset: C * (1 - pct / 100) }} transition={{ duration: 1.5, ease: "easeOut" }} />
          </svg>
          <div className="text-center text-3xl font-extrabold"><Counter to={pct} suffix="%" /></div>
        </TiltCard></motion.div>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5 lg:col-span-12">
          {stat("/emergency", <Siren className="h-5 w-5 text-red-500" />, R.emergency.filter((e) => e.status !== "Discharged").length, "Active ER cases", "حالات الطوارئ النشطة")}
          {stat("/beds", <BedDouble className="h-5 w-5" />, free, "Free beds", "أسرة شاغرة")}
          {stat("/doctors", <Stethoscope className="h-5 w-5" />, R.doctors.filter((d) => d.status !== "Off duty").length, "Active doctors", "أطباء نشطون")}
          {stat("/laboratory", <FlaskConical className="h-5 w-5" />, R.laboratory.filter((l) => l.status !== "Resulted").length + R.radiology.filter((l) => l.status !== "Reported").length, "Pending lab & imaging", "تحاليل وأشعة معلقة")}
          {stat("/pharmacy", <PackageX className="h-5 w-5 text-amber-500" />, low, "Stock alerts", "تنبيهات المخزون")}
        </div>
        <motion.div variants={rise} className="lg:col-span-12"><TiltCard max={3}>
          <div className="mb-3 flex items-center gap-2 font-bold"><Activity className="h-5 w-5 text-a2" />{t("Live activity", "النشاط المباشر")}</div>
          {feed.map((f, i) => (
            <motion.div key={i} initial={{ opacity: 0, x: -16 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.4 + i * 0.08 }} className="flex items-center gap-3 border-b border-line py-2 text-sm last:border-0">
              <span className="h-2 w-2 shrink-0 rounded-full grad-bg" /><span className="flex-1"><b>{S.pname(f.pid)}</b> — {t(f.en, f.ar)}</span><span className="text-xs text-mute">{f.ts}</span>
            </motion.div>
          ))}
        </TiltCard></motion.div>
      </div>
    </motion.div>
  );
}
