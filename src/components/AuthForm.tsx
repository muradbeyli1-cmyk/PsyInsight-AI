"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { btnPrimary, inputCls, Label } from "./ui";

export default function AuthForm({ mode }: { mode: "login" | "register" }) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const isLogin = mode === "login";

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setLoading(true);
    const form = Object.fromEntries(new FormData(e.currentTarget));
    try {
      const res = await fetch(`/api/auth/${mode}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Xəta baş verdi.");
      router.push("/");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Xəta baş verdi.");
      setLoading(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      {!isLogin && (
        <label className="block">
          <Label>Ad və soyad</Label>
          <input name="fullName" required className={inputCls} placeholder="Məs: Aygün Məmmədova" />
        </label>
      )}
      <label className="block">
        <Label>E-poçt</Label>
        <input name="email" type="email" required className={inputCls} placeholder="psixoloq@example.com" />
      </label>
      <label className="block">
        <Label>Parol</Label>
        <input name="password" type="password" required minLength={6} className={inputCls} placeholder="••••••" />
      </label>
      {error && <p className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">{error}</p>}
      <button className={`${btnPrimary} w-full`} disabled={loading}>
        {loading ? "Gözləyin…" : isLogin ? "Daxil ol" : "Qeydiyyatdan keç"}
      </button>
      <p className="text-center text-sm text-slate-600">
        {isLogin ? (
          <>
            Hesabınız yoxdur?{" "}
            <Link href="/register" className="font-medium text-teal-700 hover:underline">
              Qeydiyyat
            </Link>
          </>
        ) : (
          <>
            Artıq hesabınız var?{" "}
            <Link href="/login" className="font-medium text-teal-700 hover:underline">
              Daxil olun
            </Link>
          </>
        )}
      </p>
    </form>
  );
}
