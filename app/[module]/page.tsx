"use client";
import { notFound } from "next/navigation";
import DataModule from "@/components/DataModule";
import { MODULES } from "@/lib/modules";

export default function ModulePage({ params }: { params: { module: string } }) {
  const m = MODULES.find((x) => x.slug === params.module);
  if (!m) return notFound();
  return <DataModule cfg={m} />;
}
