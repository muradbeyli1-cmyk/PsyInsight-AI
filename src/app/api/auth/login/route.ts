import { eq } from "drizzle-orm";
import { db } from "@/db";
import { psychologists } from "@/db/schema";
import { createSession, verifyPassword } from "@/lib/auth";

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const email = String(body?.email ?? "").trim().toLowerCase();
  const password = String(body?.password ?? "");
  const [user] = await db.select().from(psychologists).where(eq(psychologists.email, email)).limit(1);
  if (!user || !verifyPassword(password, user.passwordHash))
    return Response.json({ error: "E-poçt və ya parol yanlışdır." }, { status: 401 });
  await createSession(user.id);
  return Response.json({ ok: true });
}
