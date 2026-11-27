import type { Metadata } from "next";
import "./globals.css";
import { Prefs } from "@/lib/prefs";
import Shell from "@/components/Shell";
import { Store } from "@/lib/store";
import { asset } from "@/lib/asset";

export const metadata: Metadata = { title: "MEDNEX HOSPITAL", description: "Intelligent hospital management", icons: { icon: asset("/logo.webp") } };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ar" dir="rtl" suppressHydrationWarning>
      <head><link rel="preconnect" href="https://fonts.googleapis.com" /><link href="https://fonts.googleapis.com/css2?family=Cairo:wght@400;600;800&display=swap" rel="stylesheet" /></head>
      <body className="font-sans">
        <Prefs><Store><Shell>{children}</Shell></Store></Prefs>
      </body>
    </html>
  );
}
