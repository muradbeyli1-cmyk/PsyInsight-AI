import { db } from "@/db";
import { patients } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";

const clean = (v: unknown, max: number) => {
  const s = String(v ?? "").trim().slice(0, max);
  return s || null;
};

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return Response.json({ error: "Giriş tələb olunur." }, { status: 401 });
  const body = await req.json().catch(() => null);
  const fullName = clean(body?.fullName, 160);
  if (!fullName) return Response.json({ error: "Pasiyentin adı vacibdir." }, { status: 400 });
  const birthDate = clean(body?.birthDate, 10);
  if (birthDate && Number.isNaN(new Date(birthDate).getTime()))
    return Response.json({ error: "Doğum tarixi düzgün deyil." }, { status: 400 });

  const [p] = await db
    .insert(patients)
    .values({
      psychologistId: user.id,
      fullName,
      birthDate,
      gender: clean(body?.gender, 20),
      school: clean(body?.school, 200),
      parentName: clean(body?.parentName, 160),
      parentContact: clean(body?.parentContact, 120),
      referralReason: clean(body?.referralReason, 2000),
    })
    .returning({ id: patients.id });
  return Response.json({ id: p.id });
}
