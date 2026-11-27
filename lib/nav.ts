import { LayoutDashboard, Users, Stethoscope, BedDouble, ScanLine, Pill, Receipt, Siren, Boxes, FlaskConical, ClipboardPlus, HeartPulse, Scissors, Settings, LucideIcon } from "lucide-react";
export type NavItem = { href: string; icon: LucideIcon; en: string; ar: string };
export const NAV: NavItem[] = [
  { href: "/", icon: LayoutDashboard, en: "Overview", ar: "الرئيسية" },
  { href: "/patients", icon: Users, en: "Patients", ar: "المرضى" },
  { href: "/doctors", icon: Stethoscope, en: "Doctors & Staff", ar: "الأطباء والكادر" },
  { href: "/beds", icon: BedDouble, en: "Beds & Admissions", ar: "الأسرة والإدخال" },
  { href: "/radiology", icon: ScanLine, en: "Radiology", ar: "الأشعة" },
  { href: "/laboratory", icon: FlaskConical, en: "Laboratory", ar: "المختبر" },
  { href: "/prescriptions", icon: ClipboardPlus, en: "E-Prescriptions", ar: "الوصفات الإلكترونية" },
  { href: "/nursing", icon: HeartPulse, en: "Nursing & Vitals", ar: "التمريض" },
  { href: "/operating-rooms", icon: Scissors, en: "Operating Rooms", ar: "غرف العمليات" },
  { href: "/pharmacy", icon: Pill, en: "Pharmacy", ar: "الصيدلية" },
  { href: "/billing", icon: Receipt, en: "Billing", ar: "الحسابات" },
  { href: "/emergency", icon: Siren, en: "Emergency", ar: "الطوارئ" },
  { href: "/inventory", icon: Boxes, en: "Inventory", ar: "المخزون" },
  { href: "/settings", icon: Settings, en: "Settings", ar: "الإعدادات" },
];
