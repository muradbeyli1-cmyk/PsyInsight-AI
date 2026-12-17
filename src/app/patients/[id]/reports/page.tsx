import Link from "next/link";
import { notFound } from "next/navigation";
import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { reports } from "@/db/schema";
import Header from "@/components/Header";
import ReportsView from "@/components/ReportsView";
import { Disclaimer } from "@/components/ui";
import { getOwnedPatient, requireUser } from "@/lib/auth";
import { aiEnabled } from "@/lib/llm";
import type { ParentReport, SpecialistReport } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function ReportsPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ r?: string }>;
}) {
  const user = await requireUser();
  const patient = await getOwnedPatient(Number((await params).id), user.id);
  if (!patient) notFound();
  const { r } = await searchParams;

  const all = await db
    .select()
    .from(reports)
    .where(eq(reports.patientId, patient.id))
    .orderBy(desc(reports.createdAt))
    .limit(20);
  const selected = r ? all.find((x) => x.id === Number(r)) : undefined;
  const current = selected ?? all[0] ?? null;

  return (
    <>
      <Header name={user.fullName} />
      <main className="mx-auto max-w-4xl space-y-5 px-4 py-8 print:max-w-none print:p-0">
        <Link href={`/patients/${patient.id}`} className="text-sm text-teal-700 hover:underline print:hidden">
          ← {patient.fullName} profili
        </Link>
        <h1 className="text-2xl font-semibold tracking-tight print:hidden">Hesabatlar</h1>
        <ReportsView
          patientId={patient.id}
          patientName={patient.fullName}
          aiOn={aiEnabled()}
          report={
            current
              ? {
                  id: current.id,
                  specialist: current.specialist as SpecialistReport,
                  parent: current.parent as ParentReport,
                  source: current.source,
                  recordCount: current.recordCount,
                  createdAt: current.createdAt.toISOString(),
                }
              : null
          }
          history={all.map((x) => ({ id: x.id, createdAt: x.createdAt.toISOString(), source: x.source }))}
        />
        <div className="print:hidden">
          <Disclaimer />
        </div>
      </main>
    </>
  );
}
