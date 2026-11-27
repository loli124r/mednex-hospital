"use client";
import { animate, useInView } from "framer-motion";
import { useEffect, useRef } from "react";
export default function Counter({ to, suffix = "" }: { to: number; suffix?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const seen = useInView(ref, { once: true });
  useEffect(() => {
    if (!seen) return;
    const c = animate(0, to, { duration: 1.4, ease: "easeOut", onUpdate: (n) => { if (ref.current) ref.current.textContent = Math.round(n).toLocaleString("en-US") + suffix; } });
    return () => c.stop();
  }, [seen, to, suffix]);
  return <span ref={ref}>0{suffix}</span>;
}
