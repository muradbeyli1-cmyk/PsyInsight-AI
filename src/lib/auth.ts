import { randomBytes, scryptSync, timingSafeEqual } from "crypto";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { and, eq, gt } from "drizzle-orm";
import { db } from "@/db";
import { patients, psychologists, sessions } from "@/db/schema";

const COOKIE = "psy_session";
const WEEK = 60 * 60 * 24 * 7;

export function hashPassword(password: string) {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

export function verifyPassword(password: string, stored: string) {
  const [salt, hash] = stored.split(":");
  if (!salt || !hash) return false;
  const check = scryptSync(password, salt, 64);
  const expected = Buffer.from(hash, "hex");
  return expected.length === check.length && timingSafeEqual(expected, check);
}

export async function createSession(psychologistId: number) {
  const token = randomBytes(32).toString("hex");
  await db.insert(sessions).values({
    token,
    psychologistId,
    expiresAt: new Date(Date.now() + WEEK * 1000),
  });
  (await cookies()).set(COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: WEEK,
  });
}

export async function destroySession() {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (token) await db.delete(sessions).where(eq(sessions.token, token));
  jar.delete(COOKIE);
}

export const getCurrentUser = cache(async () => {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  const rows = await db
    .select({
      id: psychologists.id,
      fullName: psychologists.fullName,
      email: psychologists.email,
    })
    .from(sessions)
    .innerJoin(psychologists, eq(sessions.psychologistId, psychologists.id))
    .where(and(eq(sessions.token, token), gt(sessions.expiresAt, new Date())))
    .limit(1);
  return rows[0] ?? null;
});

export async function requireUser() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}

export async function getOwnedPatient(patientId: number, userId: number) {
  if (!Number.isInteger(patientId)) return null;
  const rows = await db
    .select()
    .from(patients)
    .where(and(eq(patients.id, patientId), eq(patients.psychologistId, userId)))
    .limit(1);
  return rows[0] ?? null;
}
