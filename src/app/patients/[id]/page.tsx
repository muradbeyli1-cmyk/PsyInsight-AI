import Link from "next/link";
import { notFound } from "next/navigation";
import { desc, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { records, reports } from "@/db/schema";
import AddRecord from "@/components/AddRecord";
import DeleteButton from "@/components/DeleteButton";
import Header from "@/components/Header";
import RecordCard from "@/components/RecordCard";
import { btnPrimary, Card, Disclaimer } from "@/components/ui";
import { getOwnedPatient, requireUser } from "@/lib/auth";
import { calcAge, formatDate, GENDER_LABELS } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function PatientPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const patient = await getOwnedPatient(Number((await params).id), user.id);
  if (!patient) notFound();

  const rows = await db
    .select({
      id: records.id,
      type: records.type,
      title: records.title,
      content: records.content,
      data: records.data,
      analysis: records.analysis,
      hasImage: sql<boolean>`${records.imageData} is not null`,
      createdAt: records.createdAt,
    })
    .from(records)
    .where(eq(records.patientId, patient.id))
    .orderBy(desc(records.createdAt));
  const [{ count: reportCount }] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(reports)
    .where(eq(reports.patientId, patient.id));

  const age = calcAge(patient.birthDate);
  const counts = (t: string) => rows.filter((r) => r.type === t).length;
  const info: [string, string | null][] = [
    ["Yaş", age !== null ? `${age} (${patient.birthDate && formatDate(patient.birthDate)})` : null],
    ["Cins", patient.gender ? GENDER_LABELS[patient.gender] : null],
    ["Məktəb / sinif", patient.school],
    ["Valideyn", patient.parentName],
    ["Əlaqə", patient.parentContact],
  ];

  return (
    <>
      <Header name={user.fullName} />
      <main className="mx-auto max-w-6xl space-y-6 px-4 py-8">
        <Link href="/" className="text-sm text-teal-700 hover:underline">
          ← Pasiyentlər
        </Link>

        <Card>
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex items-center gap-4">
              <span className="grid h-14 w-14 place-items-center rounded-full bg-teal-100 text-xl font-semibold text-teal-800">
                {patient.fullName.charAt(0).toUpperCase()}
              </span>
              <div>
                <h1 className="text-2xl font-semibold tracking-tight">{patient.fullName}</h1>
                <p className="text-sm text-slate-500">Profil yaradılıb: {formatDate(patient.createdAt)}</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Link href={`/patients/${patient.id}/reports`} className={btnPrimary}>
                📄 Hesabatlar {reportCount > 0 ? `(${reportCount})` : ""}
              </Link>
              <DeleteButton
                url={`/api/patients/${patient.id}`}
                confirmText="Pasiyent profili və bütün məlumatları həmişəlik silinsin?"
                redirectTo="/"
                label="Profili sil"
              />
            </div>
          </div>
          <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-3 lg:grid-cols-5">
            {info
              .filter(([, v]) => v)
              .map(([k, v]) => (
                <div key={k}>
                  <dt className="text-xs text-slate-500">{k}</dt>
                  <dd className="font-medium">{v}</dd>
                </div>
              ))}
          </dl>
          {patient.referralReason && (
            <p className="mt-3 rounded-lg bg-slate-50 px-3 py-2 text-sm text-slate-700">
              <span className="font-medium">Müraciət səbəbi:</span> {patient.referralReason}
            </p>
          )}
          <div className="mt-4 flex flex-wrap gap-2 text-xs text-slate-600">
            {[
              ["Test", counts("test")],
              ["Mətn", counts("text")],
              ["Şəkil", counts("image")],
              ["Müşahidə", counts("observation")],
              ["Müsahibə", counts("interview")],
            ].map(([k, v]) => (
              <span key={k as string} className="rounded-full bg-slate-100 px-3 py-1">
                {k}: <strong>{v}</strong>
              </span>
            ))}
          </div>
        </Card>

        <div className="grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
          <div className="space-y-4">
            <AddRecord patientId={patient.id} />
            <Disclaimer />
          </div>
          <div className="space-y-4">
            <h2 className="font-semibold">Toplanmış məlumatlar və analizlər</h2>
            {rows.length === 0 ? (
              <Card>
                <p className="py-8 text-center text-sm text-slate-500">
                  Hələ məlumat əlavə edilməyib. Soldakı formadan test, mətn, şəkil, müşahidə və ya müsahibə əlavə edin.
                </p>
              </Card>
            ) : (
              rows.map((r) => <RecordCard key={r.id} r={r} />)
            )}
          </div>
        </div>
      </main>
    </>
  );
}
