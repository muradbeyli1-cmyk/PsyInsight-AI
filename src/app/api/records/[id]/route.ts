import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { patients, records } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) return Response.json({ error: "Giriş tələb olunur." }, { status: 401 });
  const id = Number((await params).id);
  if (!Number.isInteger(id)) return Response.json({ error: "Tapılmadı." }, { status: 404 });
  const [row] = await db
    .select({ id: records.id })
    .from(records)
    .innerJoin(patients, eq(records.patientId, patients.id))
    .where(and(eq(records.id, id), eq(patients.psychologistId, user.id)))
    .limit(1);
  if (!row) return Response.json({ error: "Tapılmadı." }, { status: 404 });
  await db.delete(records).where(eq(records.id, id));
  return Response.json({ ok: true });
}
