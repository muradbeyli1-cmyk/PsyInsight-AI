import { eq } from "drizzle-orm";
import { db } from "@/db";
import { patients } from "@/db/schema";
import { getCurrentUser, getOwnedPatient } from "@/lib/auth";

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) return Response.json({ error: "Giriş tələb olunur." }, { status: 401 });
  const patient = await getOwnedPatient(Number((await params).id), user.id);
  if (!patient) return Response.json({ error: "Tapılmadı." }, { status: 404 });
  await db.delete(patients).where(eq(patients.id, patient.id));
  return Response.json({ ok: true });
}
