import type { ReactNode } from "react";

export type Row = { id: string } & Record<string, string | number>;
export type Bi = [string, string];
export type Field = { key: string; en: string; ar: string; type?: "text" | "number" | "select" | "date" | "patient"; admittedOnly?: boolean; options?: string[]; optional?: boolean; min?: number; max?: number; def?: string };
export type Mod = {
  slug: string; en: string; ar: string; fields: Field[]; extra?: { key: string; en: string; ar: string }[];
  seed: Row[]; flow?: Bi[]; cycle?: boolean; groupBy?: string; groups?: string[];
  derive?: (r: Row) => Row;
  tl?: (r: Row, s: Bi) => Bi;
  link?: (r: Row, next: string, all: Record<string, Row[]>) => { error?: Bi; set?: Record<string, Row[]> } | void;
  validate?: (r: Row, rows: Row[], ctx: { patient: (id: string) => Row | undefined }) => { error?: Bi; patch?: Partial<Row> } | void;
  guard?: (r: Row, next: string) => Bi | void;
  actions?: { en: string; ar: string; show?: (r: Row) => boolean; run: (r: Row) => Row | Bi | null }[];
  cell?: Record<string, (r: Row) => ReactNode>;
};

const R = (id: string, o: Record<string, string | number>): Row => ({ id, ...o });
const DRUGS = ["Paracetamol 500mg", "Amoxicillin 500mg", "Aspirin 100mg", "Warfarin 5mg", "Ibuprofen 400mg", "Metformin 850mg"];
const CLASS: Record<string, string[]> = { penicillin: ["amoxicillin"], nsaids: ["ibuprofen", "aspirin"] };
const IX: [string, string, string][] = [["Warfarin", "Aspirin", "Bleeding risk"], ["Warfarin", "Ibuprofen", "Bleeding risk"], ["Aspirin", "Ibuprofen", "Reduced antiplatelet effect"]];
const LAB: Record<string, [number, number, number, number, string]> = { Glucose: [70, 140, 40, 400, "mg/dL"], Hemoglobin: [12, 17.5, 7, 20, "g/dL"], WBC: [4, 11, 2, 30, "x10³/µL"], Creatinine: [0.6, 1.3, 0, 5, "mg/dL"], Potassium: [3.5, 5.1, 2.8, 6.2, "mmol/L"] };
export const labFlag = (test: string, v: number) => { const [lo, hi, cl, ch] = LAB[test]; return v < cl || v > ch ? "critical" : v < lo || v > hi ? "abnormal" : "normal"; };
export const newsScore = (r: Row) => news(r);
const news = (r: Row) => { const hr = +r.hr, sys = +r.sys, tmp = +r.temp, sp = +r.spo2; return (sp < 92 ? 3 : sp < 96 ? 1 : 0) + (sys < 100 ? 3 : sys > 180 ? 2 : 0) + (hr < 50 || hr > 130 ? 3 : hr > 110 ? 2 : hr > 90 ? 1 : 0) + (tmp >= 39 ? 2 : tmp >= 38 ? 1 : tmp < 35 ? 3 : 0); };
const red = (x: ReactNode) => <b className="text-red-500">{x}</b>;
const warn = (x: ReactNode) => <b className="text-amber-500">{x}</b>;
const ok = (x: ReactNode) => <b className="text-emerald-500">{x}</b>;
const num = (n: number) => n.toLocaleString("en-US");
const HOURS = ["08:00", "09:00", "10:00", "11:00", "12:00", "13:00", "14:00", "15:00"];

export const MODULES: Mod[] = [
  { slug: "doctors", en: "Doctors & Staff", ar: "الأطباء والكادر", cycle: true,
    flow: [["Available", "متاح"], ["On call", "مناوب"], ["Off duty", "خارج الدوام"]],
    fields: [{ key: "name", en: "Name", ar: "الاسم" }, { key: "specialty", en: "Specialty", ar: "الاختصاص", type: "select", options: ["Cardiology", "Radiology", "Pediatrics", "Emergency", "Surgery", "Internal Medicine"] }, { key: "experience", en: "Experience (yrs)", ar: "الخبرة (سنة)", type: "number", min: 0, max: 60 }, { key: "shift", en: "Shift", ar: "الوردية", type: "select", options: ["Morning", "Evening", "Night"] }],
    seed: [R("d1", { name: "Dr. Sara Almaliki", specialty: "Cardiology", experience: 12, shift: "Morning", status: "Available" }), R("d2", { name: "Dr. Haider Aljubouri", specialty: "Radiology", experience: 9, shift: "Morning", status: "On call" }), R("d3", { name: "Dr. Noor Alshammari", specialty: "Pediatrics", experience: 7, shift: "Evening", status: "Off duty" }), R("d4", { name: "Dr. Karar Alsaedi", specialty: "Emergency", experience: 15, shift: "Night", status: "Available" })] },
  { slug: "radiology", en: "Radiology", ar: "الأشعة",
    flow: [["Requested", "مطلوب"], ["In progress", "قيد التنفيذ"], ["Reported", "تم التقرير"]],
    fields: [{ key: "patient", en: "Patient", ar: "المريض", type: "patient" }, { key: "exam", en: "Exam", ar: "الفحص", type: "select", options: ["X-ray", "CT", "MRI", "Ultrasound"] }, { key: "radiologist", en: "Radiologist", ar: "أخصائي الأشعة", type: "select", options: ["Dr. Haider", "Dr. Sara"] }],
    tl: (r, s) => [`${r.exam} — ${s[0]}`, `${r.exam} — ${s[1]}`],
    seed: [R("r1", { patient: "MX-1001", exam: "X-ray", radiologist: "Dr. Haider", status: "Requested" }), R("r2", { patient: "MX-1003", exam: "CT", radiologist: "Dr. Haider", status: "In progress" })] },
  { slug: "laboratory", en: "Laboratory", ar: "المختبر",
    flow: [["Ordered", "مطلوب"], ["Collected", "تم السحب"], ["Resulted", "صدرت النتيجة"]],
    fields: [{ key: "patient", en: "Patient", ar: "المريض", type: "patient" }, { key: "test", en: "Test", ar: "التحليل", type: "select", options: Object.keys(LAB) }, { key: "result", en: "Result", ar: "النتيجة", type: "number", optional: true, min: 0 }],
    guard: (r, next) => (next === "Resulted" && (r.result === "" || r.result === undefined) ? ["Edit the order and enter a result first", "عدّل الطلب وأدخل النتيجة أولاً"] : undefined),
    cell: { result: (r) => { if (r.result === "" || r.result === undefined) return "—"; const [lo, hi, cl, ch, u] = LAB[r.test as string]; const v = +r.result; const f = v < cl || v > ch ? red("CRITICAL") : v < lo || v > hi ? warn("Abnormal") : ok("Normal"); return <span>{v} {u} · {f} <small className="text-mute">({lo}–{hi})</small></span>; } },
    tl: (r, s) => [`Lab ${r.test}: ${r.result === "" ? s[0] : r.result}`, `تحليل ${r.test}: ${r.result === "" ? s[1] : r.result}`],
    seed: [R("l1", { patient: "MX-1001", test: "Glucose", result: 182, status: "Resulted" }), R("l2", { patient: "MX-1002", test: "Hemoglobin", result: "", status: "Collected" }), R("l3", { patient: "MX-1003", test: "Potassium", result: "", status: "Ordered" })] },
  { slug: "prescriptions", en: "E-Prescriptions", ar: "الوصفات الإلكترونية",
    flow: [["Draft", "مسودة"], ["Signed", "موقّعة"], ["Dispensed", "مصروفة"]],
    fields: [{ key: "patient", en: "Patient", ar: "المريض", type: "patient" }, { key: "medication", en: "Medication", ar: "الدواء", type: "select", options: DRUGS }, { key: "dosage", en: "Dosage", ar: "الجرعة" }],
    extra: [{ key: "warning", en: "Safety", ar: "السلامة" }],
    cell: { warning: (r) => (r.warning ? red("⚠ " + r.warning) : ok("✓ OK")) },
    validate: (r, rows, ctx) => {
      const med = String(r.medication), base = med.split(" ")[0], pt = ctx.patient(String(r.patient)), al = String(pt?.allergy ?? "").trim().toLowerCase();
      if (al && al !== "none" && (med.toLowerCase().includes(al) || (CLASS[al] ?? []).some((x) => med.toLowerCase().startsWith(x)))) return { error: [`Blocked: patient is allergic to ${pt?.allergy}`, `ممنوع: المريض لديه حساسية من ${pt?.allergy}`] };
      const mine = rows.filter((x) => x.id !== r.id && x.patient === r.patient);
      if (mine.some((x) => String(x.medication).split(" ")[0] === base)) return { error: ["Duplicate prescription for this patient", "وصفة مكررة لهذا المريض"] };
      const hit = mine.map((x) => IX.find((i) => (i[0] === String(x.medication).split(" ")[0] && i[1] === base) || (i[1] === String(x.medication).split(" ")[0] && i[0] === base))).find(Boolean);
      return { patch: { warning: hit ? `${hit[0]} + ${hit[1]}: ${hit[2]}` : "" } };
    },
    tl: (r, s) => [`Prescription: ${r.medication} (${s[0]})`, `وصفة: ${r.medication} (${s[1]})`],
    link: (r, next, all) => {
      if (next !== "Dispensed") return;
      const ph = all.pharmacy.find((x) => x.drug === r.medication);
      if (!ph) return;
      if (+ph.stock < 10) return { error: ["Pharmacy stock too low to dispense", "مخزون الصيدلية غير كافٍ للصرف"] };
      return { set: { pharmacy: all.pharmacy.map((x) => (x.id === ph.id ? { ...x, stock: +x.stock - 10 } : x)) } };
    },
    seed: [R("p1", { patient: "MX-1001", medication: "Metformin 850mg", dosage: "1 tab twice daily", warning: "", status: "Signed" }), R("p2", { patient: "MX-1003", medication: "Warfarin 5mg", dosage: "1 tab daily", warning: "", status: "Dispensed" })] },
  { slug: "nursing", en: "Nursing & Vitals", ar: "التمريض والعلامات الحيوية",
    fields: [{ key: "patient", en: "Patient", ar: "المريض", type: "patient", admittedOnly: true }, { key: "hr", en: "Heart rate", ar: "النبض", type: "number", min: 20, max: 250 }, { key: "sys", en: "Systolic", ar: "الانقباضي", type: "number", min: 50, max: 260 }, { key: "dia", en: "Diastolic", ar: "الانبساطي", type: "number", min: 30, max: 160 }, { key: "temp", en: "Temp °C", ar: "الحرارة", type: "number", min: 30, max: 43 }, { key: "spo2", en: "SpO₂ %", ar: "الأكسجين", type: "number", min: 50, max: 100 }],
    extra: [{ key: "time", en: "Time", ar: "الوقت" }, { key: "score", en: "Early-warning score", ar: "مؤشر الإنذار" }],
    derive: (r) => ({ ...r, time: r.time || new Date().toTimeString().slice(0, 5), score: news(r) }),
    cell: { score: (r) => { const s = +r.score; return s >= 5 ? red(`${s} — CRITICAL`) : s >= 3 ? warn(`${s} — Watch`) : ok(s); } },
    tl: (r) => [`Vitals: HR ${r.hr}, BP ${r.sys}/${r.dia}, SpO₂ ${r.spo2} (score ${r.score})`, `علامات حيوية: نبض ${r.hr}، ضغط ${r.sys}/${r.dia}، أكسجين ${r.spo2} (مؤشر ${r.score})`],
    seed: [R("n1", { patient: "MX-1002", hr: 80, sys: 120, dia: 78, temp: 36.9, spo2: 98 }), R("n2", { patient: "MX-1003", hr: 112, sys: 164, dia: 98, temp: 38.2, spo2: 92 })] },
  { slug: "operating-rooms", en: "Operating Rooms", ar: "غرف العمليات",
    flow: [["Scheduled", "مجدولة"], ["In progress", "جارية"], ["Completed", "منتهية"]],
    fields: [{ key: "patient", en: "Patient", ar: "المريض", type: "patient" }, { key: "procedure", en: "Procedure", ar: "الإجراء" }, { key: "room", en: "Room", ar: "الغرفة", type: "select", options: ["OR-1", "OR-2", "OR-3"] }, { key: "hour", en: "Time", ar: "الوقت", type: "select", options: HOURS }, { key: "surgeon", en: "Surgeon", ar: "الجرّاح", type: "select", options: ["Dr. Sara", "Dr. Karar", "Dr. Haider"] }],
    validate: (r, rows) => {
      const c = rows.find((x) => x.id !== r.id && x.status !== "Completed" && x.hour === r.hour && (x.room === r.room || x.surgeon === r.surgeon));
      if (c) return { error: [c.room === r.room ? "Room already booked at this hour" : "Surgeon has another case at this hour", c.room === r.room ? "الغرفة محجوزة في هذه الساعة" : "للجرّاح عملية أخرى في هذه الساعة"] };
    },
    tl: (r, s) => [`Surgery: ${r.procedure} ${r.hour} (${s[0]})`, `عملية: ${r.procedure} ${r.hour} (${s[1]})`],
    seed: [R("o1", { patient: "MX-1003", procedure: "Appendectomy", room: "OR-1", hour: "09:00", surgeon: "Dr. Karar", status: "Scheduled" }), R("o2", { patient: "MX-1001", procedure: "Coronary angioplasty", room: "OR-2", hour: "11:00", surgeon: "Dr. Sara", status: "Scheduled" })] },
  { slug: "pharmacy", en: "Pharmacy", ar: "الصيدلية",
    fields: [{ key: "drug", en: "Drug", ar: "الدواء" }, { key: "category", en: "Category", ar: "الفئة" }, { key: "stock", en: "Stock", ar: "المخزون", type: "number", min: 0 }, { key: "min", en: "Minimum", ar: "الحد الأدنى", type: "number", min: 0 }, { key: "expiry", en: "Expiry", ar: "الانتهاء", type: "date" }],
    cell: { stock: (r) => (+r.stock < +r.min ? red(`${r.stock} ⚠ low`) : ok(r.stock)), expiry: (r) => (String(r.expiry) < "2027-02-01" ? warn(r.expiry) : r.expiry) },
    actions: [{ en: "Dispense 10", ar: "صرف 10", show: (r) => +r.stock >= 10, run: (r) => ({ ...r, stock: +r.stock - 10 }) }, { en: "Restock +100", ar: "تعبئة +100", run: (r) => ({ ...r, stock: +r.stock + 100 }) }],
    seed: [R("m1", { drug: "Paracetamol 500mg", category: "Analgesic", stock: 420, min: 100, expiry: "2027-06-30" }), R("m2", { drug: "Amoxicillin 500mg", category: "Antibiotic", stock: 60, min: 80, expiry: "2026-12-31" }), R("m3", { drug: "Warfarin 5mg", category: "Anticoagulant", stock: 45, min: 50, expiry: "2027-01-31" }), R("m4", { drug: "Metformin 850mg", category: "Antidiabetic", stock: 380, min: 120, expiry: "2028-01-31" })] },
  { slug: "billing", en: "Accounting & Billing", ar: "الحسابات والفواتير",
    fields: [{ key: "patient", en: "Patient", ar: "المريض", type: "patient" }, { key: "service", en: "Service", ar: "الخدمة", type: "select", options: ["Consultation", "Radiology", "Laboratory", "Medication", "Surgery", "Admission"] }, { key: "total", en: "Total (IQD)", ar: "الإجمالي", type: "number", min: 1 }, { key: "paid", en: "Paid (IQD)", ar: "المدفوع", type: "number", min: 0, def: "0" }],
    extra: [{ key: "balance", en: "Balance", ar: "المتبقي" }],
    derive: (r) => ({ ...r, balance: +r.total - +r.paid }),
    validate: (r) => (+r.paid > +r.total ? { error: ["Paid amount exceeds total", "المدفوع أكبر من الإجمالي"] } : undefined),
    cell: { total: (r) => num(+r.total), paid: (r) => num(+r.paid), balance: (r) => (+r.balance > 0 ? red(num(+r.balance)) : ok("Paid ✓")) },
    actions: [{ en: "Pay in full", ar: "تسديد كامل", show: (r) => +r.balance > 0, run: (r) => ({ ...r, paid: r.total }) }, { en: "Refund", ar: "استرداد", show: (r) => +r.paid > 0, run: (r) => ({ ...r, paid: 0 }) }, { en: "Print", ar: "طباعة", run: () => { window.print(); return null; } }],
    tl: (r) => [`Invoice ${r.service}: ${Number(r.total).toLocaleString("en-US")} IQD, balance ${Number(r.balance).toLocaleString("en-US")}`, `فاتورة ${r.service}: ${Number(r.total).toLocaleString("en-US")} د.ع، المتبقي ${Number(r.balance).toLocaleString("en-US")}`],
    seed: [R("b1", { patient: "MX-1001", service: "Consultation", total: 185000, paid: 185000 }), R("b2", { patient: "MX-1002", service: "Radiology", total: 92000, paid: 40000 }), R("b3", { patient: "MX-1003", service: "Surgery", total: 640000, paid: 0 })] },
  { slug: "emergency", en: "Emergency", ar: "الطوارئ", groupBy: "level", groups: ["1", "2", "3", "4"],
    flow: [["Waiting", "بالانتظار"], ["In treatment", "قيد العلاج"], ["Discharged", "خرج"]],
    fields: [{ key: "patient", en: "Patient", ar: "المريض" }, { key: "complaint", en: "Complaint", ar: "الشكوى" }, { key: "level", en: "Triage level (1 = critical)", ar: "مستوى الفرز (1 حرج)", type: "select", options: ["1", "2", "3", "4"], def: "3" }, { key: "arrival", en: "Arrival", ar: "الوصول", type: "select", options: ["Ambulance", "Walk-in"] }],
    cell: { level: (r) => (r.level === "1" ? red("1 — Critical") : r.level === "2" ? warn("2 — Urgent") : r.level) },
    seed: [R("e1", { patient: "Unknown male", complaint: "Trauma — RTA", level: "1", arrival: "Ambulance", status: "In treatment" }), R("e2", { patient: "Hussein A.", complaint: "Chest pain", level: "2", arrival: "Walk-in", status: "Waiting" }), R("e3", { patient: "Mariam S.", complaint: "Fractured wrist", level: "3", arrival: "Walk-in", status: "Waiting" }), R("e4", { patient: "Ali T.", complaint: "Mild fever", level: "4", arrival: "Walk-in", status: "Waiting" })] },
  { slug: "inventory", en: "Inventory & Procurement", ar: "المخزون والمشتريات",
    fields: [{ key: "item", en: "Item", ar: "الصنف" }, { key: "department", en: "Department", ar: "القسم" }, { key: "stock", en: "Stock", ar: "الكمية", type: "number", min: 0 }, { key: "min", en: "Minimum", ar: "الحد الأدنى", type: "number", min: 0 }],
    cell: { stock: (r) => (+r.stock < +r.min ? red(`${r.stock} ⚠ low`) : ok(r.stock)) },
    actions: [{ en: "Create PO (+2× min)", ar: "طلب شراء", show: (r) => +r.stock < +r.min, run: (r) => ({ ...r, stock: +r.stock + 2 * +r.min }) }],
    seed: [R("i1", { item: "Gloves (box)", department: "Surgery", stock: 35, min: 50 }), R("i2", { item: "Syringes 5ml", department: "Ward", stock: 900, min: 300 }), R("i3", { item: "IV Cannula", department: "ER", stock: 120, min: 150 }), R("i4", { item: "ECG electrodes", department: "Cardiology", stock: 480, min: 200 })] },
  { slug: "settings", en: "Settings & Users", ar: "الإعدادات والمستخدمون", cycle: true,
    flow: [["Active", "نشط"], ["Suspended", "موقوف"]],
    fields: [{ key: "name", en: "User", ar: "المستخدم" }, { key: "role", en: "Role", ar: "الدور", type: "select", options: ["System Administrator", "Hospital Manager", "Doctor", "Nurse", "Pharmacist", "Radiologist", "Accountant", "Receptionist", "Inventory Manager"] }],
    seed: [R("u1", { name: "Admin", role: "System Administrator", status: "Active" }), R("u2", { name: "Dr. Sara", role: "Doctor", status: "Active" }), R("u3", { name: "Nurse Huda", role: "Nurse", status: "Active" })] },
];
