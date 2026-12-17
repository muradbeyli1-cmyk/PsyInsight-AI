"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import type { ParentReport, SpecialistReport } from "@/lib/types";
import { DISCLAIMER, formatDateTime } from "@/lib/utils";
import { btnGhost, btnPrimary, Card } from "./ui";

type Report = {
  id: number;
  specialist: SpecialistReport;
  parent: ParentReport;
  source: string;
  recordCount: number;
  createdAt: string;
};

function Section({ title, items, text }: { title: string; items?: string[]; text?: string }) {
  if ((!items || items.length === 0) && !text) return null;
  return (
    <section className="break-inside-avoid">
      <h3 className="mb-1.5 border-b border-slate-200 pb-1 text-sm font-semibold uppercase tracking-wide text-teal-800">{title}</h3>
      {text && <p className="text-sm leading-relaxed text-slate-800">{text}</p>}
      {items && items.length > 0 && (
        <ul className="ml-5 list-disc space-y-1.5 text-sm leading-relaxed text-slate-800">
          {items.map((x, i) => (
            <li key={i}>{x}</li>
          ))}
        </ul>
      )}
    </section>
  );
}

export default function ReportsView({
  patientId,
  patientName,
  report,
  history,
  aiOn,
}: {
  patientId: number;
  patientName: string;
  report: Report | null;
  history: { id: number; createdAt: string; source: string }[];
  aiOn: boolean;
}) {
  const router = useRouter();
  const [tab, setTab] = useState<"specialist" | "parent">("specialist");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function generate() {
    setBusy(true);
    setError("");
    try {
      const res = await fetch(`/api/patients/${patientId}/reports`, { method: "POST" });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Xəta baş verdi.");
      router.push(`/patients/${patientId}/reports`);
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Xəta baş verdi.");
    } finally {
      setBusy(false);
    }
  }

  const s = report?.specialist;
  const p = report?.parent;

  return (
    <div className="space-y-5">
      <Card className="print:hidden">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-semibold">Hesabatların hazırlanması</h2>
            <p className="text-sm text-slate-600">
              Bütün məlumatlar (test, yazı, şəkil, müşahidə, müsahibə) birlikdə analiz edilərək iki hesabat yaradılır.
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Rejim: {aiOn ? "Xarici AI modeli (uğursuz olarsa daxili mühərrik)" : "Daxili analiz mühərriki (AI açarı təyin olunmayıb)"}
            </p>
          </div>
          <button className={btnPrimary} onClick={generate} disabled={busy}>
            {busy ? "Hazırlanır…" : report ? "Hesabatları yenidən hazırla" : "Hesabatları hazırla"}
          </button>
        </div>
        {error && <p className="mt-3 rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">{error}</p>}
      </Card>

      {!report || !s || !p ? (
        <Card>
          <p className="py-10 text-center text-sm text-slate-500">Hələ hesabat hazırlanmayıb.</p>
        </Card>
      ) : (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
            <div className="inline-flex rounded-lg border border-slate-300 bg-white p-1">
              {(
                [
                  ["specialist", "🧑‍⚕️ Psixoloq hesabatı"],
                  ["parent", "👪 Valideyn hesabatı"],
                ] as const
              ).map(([k, label]) => (
                <button
                  key={k}
                  onClick={() => setTab(k)}
                  className={`rounded-md px-3 py-1.5 text-sm ${tab === k ? "bg-teal-700 text-white" : "text-slate-700 hover:bg-slate-100"}`}
                >
                  {label}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-3 text-xs text-slate-500">
              <span>
                {formatDateTime(report.createdAt)} · {report.recordCount} məlumat · {report.source === "ai" ? "AI ilə" : "daxili mühərriklə"}
              </span>
              <button className={btnGhost} onClick={() => window.print()}>
                🖨️ Çap et / PDF
              </button>
            </div>
          </div>

          <article className="space-y-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8 print:border-0 print:p-0 print:shadow-none">
            <header className="border-b-2 border-teal-700 pb-3">
              <p className="text-xs uppercase tracking-widest text-slate-500">PsyInsight AI</p>
              <h2 className="text-xl font-semibold">
                {tab === "specialist" ? "Psixoloq üçün analitik hesabat" : "Valideyn üçün hesabat"}
              </h2>
              <p className="text-sm text-slate-600">
                Pasiyent: <strong>{patientName}</strong> · Tarix: {formatDateTime(report.createdAt)}
              </p>
              {tab === "specialist" && <p className="mt-1 text-xs text-rose-700">Yalnız mütəxəssisin istifadəsi üçündür.</p>}
            </header>

            {tab === "specialist" ? (
              <>
                <Section title="Ümumi müşahidələrin xülasəsi" text={s.summary} />
                <Section title="Test nəticələrinin qısa təhlili" items={s.tests} />
                <Section title="Yazı analizinin nəticələri" items={s.text} />
                <Section title="Şəkil analizindən müşahidələr" items={s.images} />
                <Section title="Psixoloqun müşahidə və müsahibə qeydləri" items={s.observations} />
                <Section title="Məlumatların birgə qiymətləndirilməsi" items={s.integrated} />
                <Section title="Əlavə qiymətləndirilməsi tövsiyə olunan sahələr" items={s.furtherAreas} />
                <Section title="Növbəti görüş üçün mümkün istiqamətlər" items={s.nextSession} />
              </>
            ) : (
              <>
                <p className="text-sm leading-relaxed text-slate-800">{p.intro}</p>
                <Section title="Güclü tərəflər" items={p.strengths} />
                <Section title="İnkişaf etdirilməsi tövsiyə olunan bacarıqlar" items={p.skillsToDevelop} />
                <Section title="Diqqət və davranışla bağlı ümumi müşahidələr" text={p.attentionBehavior} />
                <Section title="Ev şəraitində sadə tövsiyələr" items={p.homeTips} />
                <Section title="Məktəbdə və gündəlik həyatda faydalı yanaşmalar" items={p.schoolTips} />
                <p className="text-sm leading-relaxed text-slate-700">{p.closing}</p>
              </>
            )}

            <footer className="border-t border-slate-200 pt-3 text-xs text-slate-500">{DISCLAIMER}</footer>
          </article>

          {history.length > 1 && (
            <Card className="print:hidden">
              <h3 className="mb-2 text-sm font-semibold">Əvvəlki hesabatlar</h3>
              <ul className="flex flex-wrap gap-2">
                {history.map((h) => (
                  <li key={h.id}>
                    <button
                      className={`rounded-full border px-3 py-1 text-xs ${h.id === report.id ? "border-teal-700 bg-teal-50 text-teal-800" : "border-slate-300 hover:bg-slate-100"}`}
                      onClick={() => router.push(`/patients/${patientId}/reports?r=${h.id}`)}
                    >
                      {formatDateTime(h.createdAt)}
                    </button>
                  </li>
                ))}
              </ul>
            </Card>
          )}
        </>
      )}
    </div>
  );
}
