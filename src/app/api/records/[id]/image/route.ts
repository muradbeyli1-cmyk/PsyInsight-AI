import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { patients, records } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) return new Response("Unauthorized", { status: 401 });
  const id = Number((await params).id);
  if (!Number.isInteger(id)) return new Response("Not found", { status: 404 });
  const [row] = await db
    .select({ imageData: records.imageData })
    .from(records)
    .innerJoin(patients, eq(records.patientId, patients.id))
    .where(and(eq(records.id, id), eq(patients.psychologistId, user.id)))
    .limit(1);
  const m = row?.imageData?.match(/^data:(image\/[a-z]+);base64,(.+)$/);
  if (!m) return new Response("Not found", { status: 404 });
  return new Response(Buffer.from(m[2], "base64"), {
    headers: { "Content-Type": m[1], "Cache-Control": "private, max-age=3600" },
  });
}
