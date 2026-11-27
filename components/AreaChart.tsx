"use client";
import { motion } from "framer-motion";
export default function AreaChart({ data }: { data: number[] }) {
  const w = 400, h = 140, max = Math.max(...data) * 1.1;
  const pts = data.map((v, i) => [10 + (i * (w - 20)) / (data.length - 1), h - 10 - (v / max) * (h - 20)]);
  const line = pts.map((p, i) => `${i ? "L" : "M"}${p[0]} ${p[1]}`).join(" ");
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="w-full">
      <defs>
        <linearGradient id="ln" x1="0" x2="1"><stop offset="0" stopColor="rgb(var(--a1))" /><stop offset="1" stopColor="rgb(var(--a2))" /></linearGradient>
        <linearGradient id="fl" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="rgb(var(--a2))" stopOpacity=".35" /><stop offset="1" stopColor="rgb(var(--a2))" stopOpacity="0" /></linearGradient>
      </defs>
      <motion.path d={`${line} L${w - 10} ${h} L10 ${h} Z`} fill="url(#fl)" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.8, duration: 0.8 }} />
      <motion.path d={line} fill="none" stroke="url(#ln)" strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray={1} initial={{ strokeDashoffset: 1 }} animate={{ strokeDashoffset: 0 }} transition={{ duration: 1.6, ease: "easeInOut" }} />
      {pts.map((p, i) => <motion.circle key={i} cx={p[0]} cy={p[1]} r={4.5} fill="rgb(var(--a2))" initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 0.3 + i * 0.15 }} />)}
    </svg>
  );
}
