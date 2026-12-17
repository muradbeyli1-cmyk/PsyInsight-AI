"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { processImage } from "@/lib/image-client";
import type { RecordType } from "@/lib/types";
import { CATEGORY_LABELS, RECORD_LABELS } from "@/lib/utils";
import { btnPrimary, Card, inputCls, Label } from "./ui";

const TABS: RecordType[] = ["test", "text", "image", "observation", "interview"];
const ICONS: Record<RecordType, string> = { test: "📋", text: "✍️", image: "🖼️", observation: "👁️", interview: "💬" };

export default function AddRecord({ patientId }: { patientId: number }) {
  const router = useRouter();
  const [tab, setTab] = useState<RecordType>("test");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [ok, setOk] = useState("");
  const [preview, setPreview] = useState<string | null>(null);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setOk("");
    setLoading(true);
    const formEl = e.currentTarget;
    const fd = new FormData(formEl);
    const payload: Record<string, unknown> = { type: tab };
    for (const [k, v] of fd.entries()) if (typeof v === "string") payload[k] = v;

    try {
      if (tab === "image") {
        const file = fd.get("file");
        if (!(file instanceof File) || file.size === 0) throw new Error("Şəkil faylını seçin.");
        const { dataUrl, stats } = await processImage(file);
        payload.imageData = dataUrl;
        payload.imageStats = stats;
      }
      const res = await fetch(`/api/patients/${patientId}/records`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Xəta baş verdi.");
      formEl.reset();
      setPreview(null);
      setOk(tab === "text" || tab === "image" ? "Əlavə olundu və analiz edildi." : "Məlumat əlavə olundu.");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Xəta baş verdi.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Card>
      <h2 className="mb-3 font-semibold">Profilə məlumat əlavə et</h2>
      <div className="mb-4 flex flex-wrap gap-2">
        {TABS.map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => {
              setTab(t);
              setError("");
              setOk("");
              setPreview(null);
            }}
            className={`rounded-full border px-3 py-1.5 text-sm transition ${tab === t ? "border-teal-700 bg-teal-700 text-white" : "border-slate-300 bg-white text-slate-700 hover:bg-slate-100"}`}
          >
            {ICONS[t]} {RECORD_LABELS[t]}
          </button>
        ))}
      </div>

      <form key={tab} onSubmit={submit} className="space-y-3">
        <label className="block">
          <Label>{tab === "test" ? "Testin adı *" : "Başlıq *"}</Label>
          <input
            name="title"
            required
            className={inputCls}
            placeholder={
              tab === "test" ? "Məs: Diqqət testi (Toulouse-Pieron)" : tab === "text" ? "Məs: “Mənim ailəm” inşası" : tab === "image" ? "Məs: “Ailəm” rəsmi" : tab === "observation" ? "Məs: Sinifdə müşahidə" : "Məs: İlk müsahibə"
            }
          />
        </label>

        {tab === "test" && (
          <>
            <div className="grid gap-3 sm:grid-cols-4">
              <label className="block sm:col-span-2">
                <Label>Sahə</Label>
                <select name="category" className={inputCls} defaultValue="attention">
                  {Object.entries(CATEGORY_LABELS).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block">
                <Label>Bal *</Label>
                <input name="score" type="number" step="any" min={0} required className={inputCls} />
              </label>
              <label className="block">
                <Label>Maksimum bal *</Label>
                <input name="maxScore" type="number" step="any" min={1} required className={inputCls} />
              </label>
            </div>
            <label className="block">
              <Label>Balın mənası</Label>
              <select name="direction" className={inputCls} defaultValue="higher_better">
                <option value="higher_better">Yüksək bal yaxşı nəticədir (məs: diqqət, IQ)</option>
                <option value="higher_concern">Yüksək bal narahatlıq göstəricisidir (məs: həyəcan şkalası)</option>
              </select>
            </label>
            <label className="block">
              <Label>Əlavə qeyd</Label>
              <textarea name="content" rows={2} className={inputCls} />
            </label>
          </>
        )}

        {tab === "text" && (
          <label className="block">
            <Label>Uşağın / pasiyentin yazdığı mətn *</Label>
            <textarea name="content" rows={8} required minLength={10} className={inputCls} placeholder="Mətni olduğu kimi, düzəliş etmədən daxil edin…" />
          </label>
        )}

        {tab === "image" && (
          <>
            <label className="block">
              <Label>Şəkil faylı (JPG, PNG, WEBP) *</Label>
              <input
                name="file"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                required
                className={`${inputCls} file:mr-3 file:rounded-md file:border-0 file:bg-teal-50 file:px-3 file:py-1 file:text-teal-800`}
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  setPreview(f ? URL.createObjectURL(f) : null);
                }}
              />
            </label>
            {preview && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={preview} alt="Önizləmə" className="max-h-56 rounded-lg border border-slate-200" />
            )}
            <label className="block">
              <Label>Psixoloqun şəkil haqqında qeydi (istəyə bağlı)</Label>
              <textarea name="content" rows={2} className={inputCls} placeholder="Uşağın şəkil haqqında izahı, çəkiliş şəraiti və s." />
            </label>
          </>
        )}

        {(tab === "observation" || tab === "interview") && (
          <label className="block">
            <Label>{tab === "observation" ? "Müşahidə qeydi *" : "Müsahibə zamanı toplanan məlumat *"}</Label>
            <textarea
              name="content"
              rows={6}
              required
              className={inputCls}
              placeholder={tab === "observation" ? "Davranış, diqqət, ünsiyyət, əhval-ruhiyyə və s. müşahidələr…" : "Uşaqla/valideynlə söhbətdən əsas məqamlar…"}
            />
          </label>
        )}

        {error && <p className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">{error}</p>}
        {ok && <p className="rounded-lg bg-teal-50 px-3 py-2 text-sm text-teal-800">{ok}</p>}
        <button className={btnPrimary} disabled={loading}>
          {loading ? (tab === "text" || tab === "image" ? "Analiz olunur…" : "Əlavə olunur…") : "Əlavə et"}
        </button>
      </form>
    </Card>
  );
}
