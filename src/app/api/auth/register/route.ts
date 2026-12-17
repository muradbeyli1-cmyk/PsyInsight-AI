import { eq } from "drizzle-orm";
import { db } from "@/db";
import { psychologists } from "@/db/schema";
import { createSession, hashPassword } from "@/lib/auth";

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const fullName = String(body?.fullName ?? "").trim();
  const email = String(body?.email ?? "").trim().toLowerCase();
  const password = String(body?.password ?? "");
  if (fullName.length < 3) return Response.json({ error: "Ad və soyadı daxil edin." }, { status: 400 });
  if (!/^\S+@\S+\.\S+$/.test(email)) return Response.json({ error: "E-poçt ünvanı düzgün deyil." }, { status: 400 });
  if (password.length < 6) return Response.json({ error: "Parol ən azı 6 simvol olmalıdır." }, { status: 400 });

  const existing = await db.select({ id: psychologists.id }).from(psychologists).where(eq(psychologists.email, email)).limit(1);
  if (existing.length) return Response.json({ error: "Bu e-poçt artıq qeydiyyatdan keçib." }, { status: 409 });

  const [user] = await db
    .insert(psychologists)
    .values({ fullName, email, passwordHash: hashPassword(password) })
    .returning({ id: psychologists.id });
  await createSession(user.id);
  return Response.json({ ok: true });
}
