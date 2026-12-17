import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { records, reports } from "@/db/schema";
import { getCurrentUser, getOwnedPatient } from "@/lib/auth";
import { generateReports } from "@/lib/reports";

export const maxDuration = 120;

export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) return Response.json({ error: "Giriş tələb olunur." }, { status: 401 });
  const patient = await getOwnedPatient(Number((await params).id), user.id);
  if (!patient) return Response.json({ error: "Pasiyent tapılmadı." }, { status: 404 });

  const rows = await db
    .select({
      type: records.type,
      title: records.title,
      content: records.content,
      data: records.data,
      analysis: records.analysis,
    })
    .from(records)
    .where(eq(records.patientId, patient.id))
    .orderBy(asc(records.createdAt));

  if (rows.length === 0)
    return Response.json({ error: "Hesabat üçün əvvəlcə profilə məlumat əlavə edin." }, { status: 400 });

  const result = await generateReports(patient, rows);
  const [row] = await db
    .insert(reports)
    .values({
      patientId: patient.id,
      specialist: result.specialist,
      parent: result.parent,
      source: result.source,
      recordCount: rows.length,
    })
    .returning({ id: reports.id });
  return Response.json({ id: row.id, source: result.source });
}
