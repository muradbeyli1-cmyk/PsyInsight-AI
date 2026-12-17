import type { ImageAnalysis, TestAnalysis, TestData, TextAnalysis } from "@/lib/types";
import { CATEGORY_LABELS, formatDateTime, RECORD_LABELS } from "@/lib/utils";
import type { RecordType } from "@/lib/types";
import DeleteButton from "./DeleteButton";
import { Badge } from "./ui";

export type RecordRow = {
  id: number;
  type: string;
  title: string;
  content: string;
  data: unknown;
  analysis: unknown;
  hasImage: boolean;
  createdAt: Date;
};

const ICONS: Record<RecordType, string> = { test: "📋", text: "✍️", image: "🖼️", observation: "👁️", interview: "💬" };

function Bullets({ items }: { items: string[] }) {
  if (!items.length) return null;
  return (
    <ul className="ml-4 list-disc space-y-0.5 text-sm text-slate-700">
      {items.map((x, i) => (
        <li key={i}>{x}</li>
      ))}
    </ul>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg bg-slate-50 px-3 py-2">
      <p className="text-[11px] uppercase tracking-wide text-slate-500">{label}</p>
      <p className="text-sm font-medium text-slate-800">{value}</p>
    </div>
  );
}

function TestView({ d, a }: { d: TestData; a: TestAnalysis }) {
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        <Badge tone="indigo">{CATEGORY_LABELS[d.category]}</Badge>
        <span className="text-sm font-semibold">
          {d.score} / {d.maxScore} ({a.percent}%)
        </span>
        {a.flagged ? <Badge tone="amber">Diqqət tələb edir</Badge> : <Badge tone="teal">Nəzərəçarpan problem yoxdur</Badge>}
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-slate-100">
        <div className={`h-full ${a.flagged ? "bg-amber-500" : "bg-teal-600"}`} style={{ width: `${Math.min(100, a.percent)}%` }} />
      </div>
      <p className="text-sm text-slate-700">{a.interpretation}</p>
    </div>
  );
}

function TextView({ a }: { a: TextAnalysis }) {
  const emo = a.emotions;
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <Badge tone={a.source === "ai" ? "indigo" : "slate"}>{a.source === "ai" ? "AI analizi" : "Daxili analiz"}</Badge>
        {a.limited && <Badge tone="amber">Qısa mətn — məhdud etibarlılıq</Badge>}
      </div>
      <p className="text-sm text-slate-700">{a.summary}</p>
      <div className="grid gap-2 sm:grid-cols-3">
        <Metric label="Emosional ton" value={a.tone} />
        <Metric label="Söz müxtəlifliyi" value={`${Math.round(a.lexicalDiversity * 100)}% · ${a.lexicalLevel}`} />
        <Metric label="Ardıcıllıq" value={`${a.coherenceScore}/100`} />
      </div>
      <p className="text-sm text-slate-600">{a.coherence}</p>
      <div className="grid gap-2 text-xs sm:grid-cols-4">
        {[
          ["Müsbət", emo.positive, "bg-teal-500"],
          ["Kədər", emo.sadness, "bg-indigo-500"],
          ["Qorxu/narahatlıq", emo.fear, "bg-amber-500"],
          ["Qəzəb", emo.anger, "bg-rose-500"],
        ].map(([k, v, c]) => (
          <div key={k as string}>
            <div className="mb-1 flex justify-between text-slate-600">
              <span>{k}</span>
              <span>{v}/100 söz</span>
            </div>
            <div className="h-1.5 overflow-hidden rounded-full bg-slate-100">
              <div className={`h-full ${c}`} style={{ width: `${Math.min(100, (v as number) * 8)}%` }} />
            </div>
          </div>
        ))}
      </div>
      {a.themes.length > 0 && (
        <div>
          <p className="mb-1 text-xs font-medium text-slate-500">Tez-tez təkrarlanan mövzular</p>
          <div className="flex flex-wrap gap-1.5">
            {a.themes.map((t) => (
              <Badge key={t.name} tone="teal">
                {t.name}
                {t.count ? ` · ${t.count}` : ""}
              </Badge>
            ))}
          </div>
        </div>
      )}
      {a.repeatedWords.length > 0 && (
        <p className="text-xs text-slate-600">
          Təkrarlanan sözlər: {a.repeatedWords.map((w) => `${w.word} (${w.count})`).join(", ")}
        </p>
      )}
      {a.notablePhrases.length > 0 && (
        <div>
          <p className="mb-1 text-xs font-medium text-slate-500">Diqqət çəkən ifadələr</p>
          <ul className="space-y-1">
            {a.notablePhrases.map((p, i) => (
              <li key={i} className="border-l-2 border-amber-400 bg-amber-50/60 px-3 py-1 text-sm italic text-slate-700">
                “{p}”
              </li>
            ))}
          </ul>
        </div>
      )}
      <div>
        <p className="mb-1 text-xs font-medium text-slate-500">Müsahibədə diqqət yetirilə biləcək mövzular</p>
        <Bullets items={a.interviewFocus} />
      </div>
    </div>
  );
}

function ImageView({ id, a, note }: { id: number; a: ImageAnalysis; note: string }) {
  const rows: [string, string | null][] = [
    ["Üz ifadəsi", a.face],
    ["Baxış istiqaməti", a.gaze],
    ["Bədən duruşu", a.posture],
    ["Mühit", a.environment],
  ];
  return (
    <div className="grid gap-4 md:grid-cols-[220px_1fr]">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={`/api/records/${id}/image`} alt="Yüklənmiş şəkil" className="max-h-60 w-full rounded-lg border border-slate-200 object-contain bg-slate-50" />
      <div className="space-y-3">
        <Badge tone={a.source === "ai" ? "indigo" : "slate"}>{a.source === "ai" ? "AI vizual analizi" : "Daxili vizual analiz"}</Badge>
        <p className="text-sm text-slate-700">{a.description}</p>
        {a.palette.length > 0 && (
          <div className="flex h-5 overflow-hidden rounded-md border border-slate-200">
            {a.palette.map((p, i) => (
              <div key={i} style={{ background: p.hex, flexGrow: Math.max(0.05, p.share) }} title={`${p.hex} · ${Math.round(p.share * 100)}%`} />
            ))}
          </div>
        )}
        <div className="grid gap-2 sm:grid-cols-2">
          {rows.map(([k, v]) => (
            <div key={k} className="rounded-lg bg-slate-50 px-3 py-2">
              <p className="text-[11px] uppercase tracking-wide text-slate-500">{k}</p>
              <p className="text-sm text-slate-700">{v ?? "Şəkildə görünmür"}</p>
            </div>
          ))}
        </div>
        <div>
          <p className="mb-1 text-xs font-medium text-slate-500">Vizual xüsusiyyətlər</p>
          <Bullets items={a.visualFeatures} />
        </div>
        <div>
          <p className="mb-1 text-xs font-medium text-slate-500">Psixoloqun diqqət yetirə biləcəyi məqamlar</p>
          <Bullets items={a.notes} />
        </div>
        {note && <p className="text-xs text-slate-500">Qeyd: {note}</p>}
      </div>
    </div>
  );
}

export default function RecordCard({ r }: { r: RecordRow }) {
  const type = r.type as RecordType;
  return (
    <article className="rounded-xl border border-slate-200 bg-white p-4">
      <div className="mb-3 flex items-start justify-between gap-3">
        <div>
          <p className="text-xs text-slate-500">
            {ICONS[type]} {RECORD_LABELS[type]} · {formatDateTime(r.createdAt)}
          </p>
          <h3 className="font-semibold text-slate-900">{r.title}</h3>
        </div>
        <DeleteButton url={`/api/records/${r.id}`} confirmText="Bu qeyd silinsin?" />
      </div>
      {type === "test" && r.data && r.analysis ? (
        <>
          <TestView d={r.data as TestData} a={r.analysis as TestAnalysis} />
          {r.content && <p className="mt-2 text-sm text-slate-600">Qeyd: {r.content}</p>}
        </>
      ) : type === "text" && r.analysis ? (
        <>
          <details className="mb-3 rounded-lg bg-slate-50 px-3 py-2 text-sm">
            <summary className="cursor-pointer text-slate-600">Orijinal mətn</summary>
            <p className="mt-2 whitespace-pre-wrap text-slate-800">{r.content}</p>
          </details>
          <TextView a={r.analysis as TextAnalysis} />
        </>
      ) : type === "image" && r.analysis ? (
        <ImageView id={r.id} a={r.analysis as ImageAnalysis} note={r.content} />
      ) : (
        <p className="whitespace-pre-wrap text-sm text-slate-700">{r.content}</p>
      )}
    </article>
  );
}
