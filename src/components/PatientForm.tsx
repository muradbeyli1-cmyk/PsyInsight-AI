"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { btnPrimary, inputCls, Label } from "./ui";

export default function PatientForm() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setLoading(true);
    const form = Object.fromEntries(new FormData(e.currentTarget));
    const res = await fetch("/api/patients", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    const json = await res.json();
    if (!res.ok) {
      setError(json.error || "Xəta baş verdi.");
      setLoading(false);
      return;
    }
    router.push(`/patients/${json.id}`);
    router.refresh();
  }

  return (
    <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
      <label className="block sm:col-span-2">
        <Label>Ad, soyad *</Label>
        <input name="fullName" required className={inputCls} />
      </label>
      <label className="block">
        <Label>Doğum tarixi</Label>
        <input name="birthDate" type="date" className={inputCls} />
      </label>
      <label className="block">
        <Label>Cins</Label>
        <select name="gender" className={inputCls} defaultValue="">
          <option value="">Seçilməyib</option>
          <option value="male">Oğlan</option>
          <option value="female">Qız</option>
          <option value="other">Digər</option>
        </select>
      </label>
      <label className="block">
        <Label>Məktəb / sinif</Label>
        <input name="school" className={inputCls} placeholder="Məs: 132 saylı məktəb, 3-cü sinif" />
      </label>
      <label className="block">
        <Label>Valideynin adı</Label>
        <input name="parentName" className={inputCls} />
      </label>
      <label className="block sm:col-span-2">
        <Label>Valideyn əlaqə məlumatı</Label>
        <input name="parentContact" className={inputCls} placeholder="Telefon və ya e-poçt" />
      </label>
      <label className="block sm:col-span-2">
        <Label>Müraciət səbəbi</Label>
        <textarea name="referralReason" rows={3} className={inputCls} />
      </label>
      {error && <p className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700 sm:col-span-2">{error}</p>}
      <div className="sm:col-span-2">
        <button className={btnPrimary} disabled={loading}>
          {loading ? "Yaradılır…" : "Profili yarat"}
        </button>
      </div>
    </form>
  );
}
