import Link from "next/link";
import { desc, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { patients, records, reports } from "@/db/schema";
import Header from "@/components/Header";
import { btnPrimary, Card, Disclaimer } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { aiEnabled } from "@/lib/llm";
import { calcAge, formatDate } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const user = await requireUser();
  const list = await db
    .select({
      id: patients.id,
      fullName: patients.fullName,
      birthDate: patients.birthDate,
      school: patients.school,
      createdAt: patients.createdAt,
      recordCount: sql<number>`(select count(*)::int from ${records} where ${records.patientId} = ${patients.id})`,
      reportCount: sql<number>`(select count(*)::int from ${reports} where ${reports.patientId} = ${patients.id})`,
    })
    .from(patients)
    .where(eq(patients.psychologistId, user.id))
    .orderBy(desc(patients.createdAt));

  const totalRecords = list.reduce((a, p) => a + p.recordCount, 0);
  const totalReports = list.reduce((a, p) => a + p.reportCount, 0);
  const ai = aiEnabled();

  return (
    <>
      <Header name={user.fullName} />
      <main className="mx-auto max-w-6xl space-y-6 px-4 py-8">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">Salam, {user.fullName.split(" ")[0]}</h1>
            <p className="text-sm text-slate-600">Pasiyent profilləriniz və hesabatlarınız burada toplanır.</p>
          </div>
          <Link href="/patients/new" className={btnPrimary}>
            + Yeni pasiyent
          </Link>
        </div>

        <div className="grid gap-4 sm:grid-cols-4">
          {[
            ["Pasiyentlər", list.length],
            ["Əlavə olunmuş məlumat", totalRecords],
            ["Hazırlanmış hesabat", totalReports],
          ].map(([k, v]) => (
            <Card key={k as string}>
              <p className="text-xs uppercase tracking-wide text-slate-500">{k}</p>
              <p className="mt-1 text-3xl font-semibold text-teal-800">{v}</p>
            </Card>
          ))}
          <Card>
            <p className="text-xs uppercase tracking-wide text-slate-500">AI rejimi</p>
            <p className="mt-2 text-sm font-medium text-slate-800">{ai ? "Xarici AI modeli aktivdir" : "Daxili analiz mühərriki"}</p>
            {!ai && <p className="mt-1 text-xs text-slate-500">Vizual/dil modeli üçün OPENAI_API_KEY təyin edin.</p>}
          </Card>
        </div>

        <Card className="p-0">
          <div className="border-b border-slate-200 px-5 py-3">
            <h2 className="font-semibold">Pasiyentlər</h2>
          </div>
          {list.length === 0 ? (
            <div className="px-5 py-12 text-center">
              <p className="text-slate-600">Hələ heç bir pasiyent profili yoxdur.</p>
              <Link href="/patients/new" className={`${btnPrimary} mt-4`}>
                İlk profili yarat
              </Link>
            </div>
          ) : (
            <ul className="divide-y divide-slate-100">
              {list.map((p) => {
                const age = calcAge(p.birthDate);
                return (
                  <li key={p.id}>
                    <Link href={`/patients/${p.id}`} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 transition hover:bg-slate-50">
                      <div className="flex items-center gap-3">
                        <span className="grid h-10 w-10 place-items-center rounded-full bg-teal-100 font-semibold text-teal-800">
                          {p.fullName.charAt(0).toUpperCase()}
                        </span>
                        <div>
                          <p className="font-medium">{p.fullName}</p>
                          <p className="text-xs text-slate-500">
                            {age !== null ? `${age} yaş` : "Yaş qeyd olunmayıb"}
                            {p.school ? ` · ${p.school}` : ""} · Yaradılıb: {formatDate(p.createdAt)}
                          </p>
                        </div>
                      </div>
                      <div className="flex gap-4 text-xs text-slate-600">
                        <span>{p.recordCount} məlumat</span>
                        <span>{p.reportCount} hesabat</span>
                      </div>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>
        <Disclaimer />
      </main>
    </>
  );
}
