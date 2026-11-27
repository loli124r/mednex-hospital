"use client";
import { motion, useMotionValue, useSpring, useTransform } from "framer-motion";
import { ReactNode, PointerEvent } from "react";

/** 3D tilt card: follows the pointer with spring physics, plus a moving light glare. */
export default function TiltCard({ children, className = "", max = 9 }: { children: ReactNode; className?: string; max?: number }) {
  const x = useMotionValue(0.5), y = useMotionValue(0.5);
  const spring = { stiffness: 220, damping: 22 };
  const rx = useSpring(useTransform(y, [0, 1], [max, -max]), spring);
  const ry = useSpring(useTransform(x, [0, 1], [-max, max]), spring);
  const glare = useTransform([x, y], ([a, b]: number[]) => `radial-gradient(420px circle at ${a * 100}% ${b * 100}%, rgb(var(--a2) / .18), transparent 60%)`);
  const move = (e: PointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    x.set((e.clientX - r.left) / r.width); y.set((e.clientY - r.top) / r.height);
  };
  return (
    <div style={{ perspective: 1100 }} className={className}>
      <motion.div
        onPointerMove={move} onPointerLeave={() => { x.set(0.5); y.set(0.5); }}
        style={{ rotateX: rx, rotateY: ry, transformStyle: "preserve-3d" }}
        whileHover={{ scale: 1.02 }} transition={{ type: "spring", stiffness: 260, damping: 24 }}
        className="relative h-full overflow-hidden rounded-3xl border border-line bg-card p-5 shadow-glow"
      >
        <motion.div className="pointer-events-none absolute inset-0" style={{ background: glare }} />
        <div className="relative h-full" style={{ transform: "translateZ(28px)" }}>{children}</div>
      </motion.div>
    </div>
  );
}
