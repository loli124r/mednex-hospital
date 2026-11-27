"use client";
import { createContext, useContext, useEffect, useMemo, useState, ReactNode } from "react";
import { MODULES, Row } from "./modules";
import { buildNotifs, Notif } from "./derive";

export type Ev = { pid: string; ts: string; en: string; ar: string };
export type Db = { rows: Record<string, Row[]>; events: Ev[]; read: string[] };
export type Pending = { slug: string; q?: string; open?: string } | null;
export const now = () => new Date().toISOString().slice(0, 16).replace("T", " ");

const PT: [string, string, number, string, string, string, string][] = [
  ["MX-1001", "Ahmed Ali", 45, "A+", "Penicillin", "Diabetes", "0770 111 2233"], ["MX-1002", "Fatima Hassan", 32, "O-", "None", "Asthma", "0780 222 3344"],
  ["MX-1003", "Omar Khalid", 67, "B+", "Aspirin", "Hypertension", "0750 333 4455"], ["MX-1004", "Zainab Kadhim", 8, "AB+", "None", "—", "0790 444 5566"],
  ["MX-1005", "Hassan Jabbar", 54, "O+", "None", "Heart failure", "0771 555 0101"], ["MX-1006", "Layla Samir", 29, "A-", "NSAIDs", "—", "0772 555 0102"],
  ["MX-1007", "Yusuf Nabil", 71, "B-", "None", "COPD", "0773 555 0103"], ["MX-1008", "Sara Jasim", 38, "O+", "None", "—", "0774 555 0104"],
];
const OCC: Record<string, string> = { "ICU-1": "MX-1005", "ICU-2": "MX-1003", "ICU-6": "MX-1007", "W-1": "MX-1002", "W-4": "MX-1006", "W-5": "MX-1008" };
const BED_IDS = [...Array.from({ length: 8 }, (_, i) => `ICU-${i + 1}`), ...Array.from({ length: 10 }, (_, i) => `W-${i + 1}`), ...Array.from({ length: 6 }, (_, i) => `ISO-${i + 1}`)];

function initial(): Db {
  const rows: Record<string, Row[]> = {
    patients: PT.map((p, i) => ({ id: p[0], name: p[1], age: p[2], blood: p[3], allergy: p[4], condition: p[5], phone: p[6], emergency: "Family contact " + p[6], created: `2026-11-0${i + 1} 10:00` })),
    beds: BED_IDS.map((id) => ({ id, ward: id.split("-")[0], status: OCC[id] ? "occupied" : ["ICU-4", "W-8"].includes(id) ? "reserved" : ["ISO-3"].includes(id) ? "maintenance" : "available", patient: OCC[id] ?? "" })),
  };
  MODULES.forEach((m) => { rows[m.slug] = m.seed.map((r, i) => ({ created: `2026-11-${String(18 + ((i * 2) % 9)).padStart(2, "0")} 09:${10 + i}`, ...(m.derive ? m.derive(r) : r) })); });
  return { rows, read: [], events: [
    { pid: "MX-1003", ts: "2026-11-25 08:05", en: "Admitted to ICU-2", ar: "أُدخل إلى ICU-2" }, { pid: "MX-1002", ts: "2026-11-24 14:20", en: "Admitted to W-1", ar: "أُدخلت إلى W-1" }, { pid: "MX-1005", ts: "2026-11-23 17:45", en: "Admitted to ICU-1", ar: "أُدخل إلى ICU-1" } ] };
}

type Ctx = { db: Db; rows: (s: string) => Row[]; update: (f: (d: Db) => Db) => void; setRows: (s: string, r: Row[]) => void; event: (pid: string, en: string, ar: string) => void; patient: (id: string) => Row | undefined; pname: (id: string) => string; admitted: () => string[]; notifs: Notif[]; unread: number; markRead: (ids: string[]) => void; pending: Pending; setPending: (p: Pending) => void; reset: () => void };
const C = createContext<Ctx>(null!);
export const useDb = () => useContext(C);

export function Store({ children }: { children: ReactNode }) {
  const [db, setDb] = useState<Db>(initial);
  const [ready, setReady] = useState(false);
  const [pending, setPending] = useState<Pending>(null);
  useEffect(() => { try { const s = localStorage.getItem("mx_db_v2"); if (s) { const p = JSON.parse(s) as Db; setDb((d) => ({ ...d, ...p, rows: { ...d.rows, ...p.rows } })); } } catch {} setReady(true); }, []);
  useEffect(() => { if (ready) try { localStorage.setItem("mx_db_v2", JSON.stringify(db)); } catch {} }, [db, ready]);
  const v = useMemo<Ctx>(() => {
    const patient = (id: string) => db.rows.patients.find((p) => p.id === id);
    const notifs = buildNotifs(db);
    return {
      db, rows: (s) => db.rows[s] ?? [], update: setDb,
      setRows: (s, r) => setDb((d) => ({ ...d, rows: { ...d.rows, [s]: r } })),
      event: (pid, en, ar) => setDb((d) => ({ ...d, events: [{ pid, ts: now(), en, ar }, ...d.events] })),
      patient, pname: (id) => (patient(id)?.name as string) ?? id,
      admitted: () => Array.from(new Set(db.rows.beds.filter((b) => b.status === "occupied" && b.patient).map((b) => String(b.patient)))),
      notifs, unread: notifs.filter((n) => !db.read.includes(n.id)).length,
      markRead: (ids) => setDb((d) => ({ ...d, read: Array.from(new Set([...d.read, ...ids])) })),
      pending, setPending, reset: () => { setDb(initial()); },
    };
  }, [db, pending]);
  return <C.Provider value={v}>{children}</C.Provider>;
}
