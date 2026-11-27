import ModuleClient from "@/components/ModuleClient";
import { MODULES } from "@/lib/modules";

export const dynamicParams = false;
export function generateStaticParams() { return MODULES.map((m) => ({ module: m.slug })); }

export default function ModulePage({ params }: { params: { module: string } }) {
  return <ModuleClient slug={params.module} />;
}
