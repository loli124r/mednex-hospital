"use client";
import { notFound } from "next/navigation";
import DataModule from "./DataModule";
import { MODULES } from "@/lib/modules";

export default function ModuleClient({ slug }: { slug: string }) {
  const m = MODULES.find((x) => x.slug === slug);
  if (!m) return notFound();
  return <DataModule cfg={m} />;
}
