import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: "PsyInsight AI — Psixoloji analiz və valideyn hesabat sistemi",
  description:
    "Psixoloqun işini dəstəkləyən süni intellekt əsaslı analiz və hesabat platforması. Heç bir nəticə avtomatik diaqnoz deyil.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="az">
      <body className="min-h-screen bg-slate-50 text-slate-900 antialiased">{children}</body>
    </html>
  );
}
