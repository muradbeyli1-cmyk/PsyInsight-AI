import { aiEnabled, chatJson, SYSTEM_PROMPT } from "./llm";
import { localTextAnalysis } from "./text-analysis";
import type { ImageAnalysis, ImageStats, TestAnalysis, TestData, TextAnalysis } from "./types";
import { CATEGORY_LABELS } from "./utils";

/* ---------------- Test ---------------- */

export function analyzeTest(d: TestData): TestAnalysis {
  const percent = d.maxScore > 0 ? Math.round((d.score / d.maxScore) * 100) : 0;
  const level = percent >= 67 ? "yüksək" : percent >= 34 ? "orta" : "aşağı";
  const flagged =
    d.direction === "higher_better" ? percent < 40 : percent >= 67;
  const cat = CATEGORY_LABELS[d.category].toLowerCase();
  let interpretation: string;
  if (d.direction === "higher_better") {
    interpretation =
      level === "yüksək"
        ? `${cat} sahəsində nəticə yüksəkdir (${percent}%) — güclü tərəf kimi qiymətləndirilə bilər.`
        : level === "orta"
          ? `${cat} sahəsində nəticə orta səviyyədədir (${percent}%).`
          : `${cat} sahəsində nəticə aşağıdır (${percent}%) — əlavə diqqət və müşahidə tövsiyə olunur.`;
  } else {
    interpretation =
      level === "yüksək"
        ? `${cat} üzrə göstərici yüksəkdir (${percent}%) — bu sahə əlavə qiymətləndirmə tələb edə bilər.`
        : level === "orta"
          ? `${cat} üzrə göstərici orta səviyyədədir (${percent}%).`
          : `${cat} üzrə göstərici aşağıdır (${percent}%) — nəzərəçarpan narahatlıq göstəricisi yoxdur.`;
  }
  return { percent, level, flagged, interpretation };
}

/* ---------------- Mətn ---------------- */

type AiText = Partial<{
  tone: string;
  coherence: string;
  themes: string[];
  notablePhrases: string[];
  interviewFocus: string[];
  summary: string;
}>;

export async function analyzeText(text: string): Promise<TextAnalysis> {
  const local = localTextAnalysis(text);
  if (!aiEnabled()) return local;
  try {
    const ai = await chatJson<AiText>([
      { role: "system", content: SYSTEM_PROMPT },
      {
        role: "user",
        content:
          `Aşağıdakı uşaq/pasiyent mətnini analiz et. JSON qaytar: {"tone": "ümumi emosional ton (qısa)", "coherence": "fikirlərin ardıcıllığı barədə 1-2 cümlə", ` +
          `"themes": ["tez-tez təkrarlanan mövzular"], "notablePhrases": ["mətndən diqqət çəkən ifadələr (dəqiq sitat)"], ` +
          `"interviewFocus": ["müsahibədə diqqət yetirilməli mövzular"], "summary": "2-4 cümləlik xülasə"}.\n\nMƏTN:\n"""${text.slice(0, 6000)}"""`,
      },
    ]);
    return {
      ...local,
      source: "ai",
      tone: ai.tone || local.tone,
      coherence: ai.coherence || local.coherence,
      themes: Array.isArray(ai.themes) && ai.themes.length
        ? ai.themes.slice(0, 6).map((name, i) => ({ name: String(name), count: local.themes[i]?.count ?? 0 }))
        : local.themes,
      notablePhrases: Array.isArray(ai.notablePhrases) && ai.notablePhrases.length
        ? ai.notablePhrases.slice(0, 6).map(String)
        : local.notablePhrases,
      interviewFocus: Array.isArray(ai.interviewFocus) && ai.interviewFocus.length
        ? ai.interviewFocus.slice(0, 6).map(String)
        : local.interviewFocus,
      summary: ai.summary || local.summary,
    };
  } catch {
    return local;
  }
}

/* ---------------- Şəkil ---------------- */

const NO_VISION = "Avtomatik təyin edilmədi (vizual AI modeli qoşulmayıb). Psixoloq müşahidəsi ilə tamamlana bilər.";

function colorName(hex: string) {
  const r = parseInt(hex.slice(1, 3), 16) / 255;
  const g = parseInt(hex.slice(3, 5), 16) / 255;
  const b = parseInt(hex.slice(5, 7), 16) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  const d = max - min;
  if (l < 0.15) return "qara";
  if (l > 0.88) return "ağ";
  if (d < 0.1) return "boz";
  let h = 0;
  if (max === r) h = ((g - b) / d) % 6;
  else if (max === g) h = (b - r) / d + 2;
  else h = (r - g) / d + 4;
  h = (h * 60 + 360) % 360;
  if (h < 15 || h >= 345) return l > 0.65 ? "çəhrayı" : "qırmızı";
  if (h < 40) return l < 0.45 ? "qəhvəyi" : "narıncı";
  if (h < 70) return "sarı";
  if (h < 165) return "yaşıl";
  if (h < 200) return "firuzəyi";
  if (h < 255) return "mavi";
  if (h < 295) return "bənövşəyi";
  return "çəhrayı";
}

export function localImageAnalysis(stats: ImageStats | null, note: string): ImageAnalysis {
  const features: string[] = [];
  const notes: string[] = [
    "Bu müşahidələr yalnız şəklin texniki-vizual xüsusiyyətlərini təsvir edir; şəkildən psixoloji nəticə çıxarılmır.",
    "Şəklin mövzusu və məzmunu haqqında uşağın öz izahını almaq müsahibə üçün faydalı ola bilər.",
  ];
  let description = "Şəkil yüklənib. Texniki xüsusiyyətlər təhlil edilə bilmədi.";
  let palette: ImageStats["palette"] = [];

  if (stats) {
    palette = stats.palette;
    const names = [...new Set(stats.palette.map((p) => colorName(p.hex)))].slice(0, 4);
    const bright =
      stats.brightness < 0.35 ? "tünd tonlar üstünlük təşkil edir" : stats.brightness > 0.72 ? "açıq və işıqlı tonlar üstünlük təşkil edir" : "orta parlaqlıq səviyyəsi";
    const sat =
      stats.saturation < 0.15 ? "rənglər demək olar ki, yoxdur (qara-ağ / boz tonlu)" : stats.saturation > 0.45 ? "rənglər canlı və doymuşdur" : "rənglər mülayim doymuşluqdadır";
    const cov =
      stats.coverage < 0.12
        ? "kağızın yalnız kiçik hissəsi istifadə olunub"
        : stats.coverage > 0.6
          ? "səhifənin böyük hissəsi doldurulub"
          : "səhifənin orta hissəsi istifadə olunub";
    const v = stats.center.y < 0.4 ? "yuxarı" : stats.center.y > 0.6 ? "aşağı" : "orta";
    const h = stats.center.x < 0.4 ? "sol" : stats.center.x > 0.6 ? "sağ" : "mərkəz";
    const position = v === "orta" && h === "mərkəz" ? "mərkəzdə" : `${v === "orta" ? "" : v + " "}${h === "mərkəz" ? "hissədə" : h + " tərəfdə"}`.trim();
    const detail =
      stats.edgeDensity > 0.18 ? "xətlər və detallar çoxdur" : stats.edgeDensity < 0.05 ? "şəkil sadədir, detallar azdır" : "detalların miqdarı ortadır";

    features.push(`Parlaqlıq: ${bright}.`);
    features.push(`Rəng doymuşluğu: ${sat}.`);
    features.push(`Əsas rənglər: ${names.join(", ") || "müəyyən edilmədi"}.`);
    features.push(`Doldurulma: ${cov}.`);
    features.push(`Kompozisiya: əsas vizual məzmun səhifənin ${position} cəmlənib.`);
    features.push(`Detallılıq: ${detail}.`);
    if (stats.darkRatio > 0.35) notes.push("Şəkildə tünd sahələrin payı yüksəkdir; uşağın bu rəng seçimi haqqında soruşmaq olar.");
    if (stats.coverage < 0.12) notes.push("Çəkilişdə səhifənin az hissəsinin istifadə olunması müşahidə edilib; bunu digər müşahidələrlə birgə nəzərdən keçirmək olar.");
    description = `Şəkildə ${bright}; ${sat}. Əsas rənglər: ${names.join(", ")}. Məzmun ${position} cəmlənib, ${detail}.`;
  }
  if (note.trim()) notes.push(`Psixoloqun qeydi: ${note.trim()}`);

  return {
    source: "local",
    description,
    face: NO_VISION,
    gaze: NO_VISION,
    posture: NO_VISION,
    environment: NO_VISION,
    visualFeatures: features,
    palette,
    notes,
  };
}

type AiImage = Partial<{
  description: string;
  face: string;
  gaze: string;
  posture: string;
  environment: string;
  visualFeatures: string[];
  notes: string[];
}>;

export async function analyzeImage(
  dataUrl: string,
  stats: ImageStats | null,
  note: string,
): Promise<ImageAnalysis> {
  const local = localImageAnalysis(stats, note);
  if (!aiEnabled()) return local;
  try {
    const ai = await chatJson<AiImage>([
      { role: "system", content: SYSTEM_PROMPT },
      {
        role: "user",
        content: [
          {
            type: "text",
            text:
              `Bu şəkli (uşağın çəkdiyi rəsm və ya yüklənmiş foto ola bilər) yalnız görünən xüsusiyyətlərinə görə təsvir et. Diaqnoz qoyma. ` +
              `JSON qaytar: {"description": "ümumi təsvir", "face": "üz ifadəsinin ümumi xarakteri (görünmürsə null)", "gaze": "baxış istiqaməti (görünmürsə null)", ` +
              `"posture": "bədən duruşu (görünmürsə null)", "environment": "mühitin ümumi təsviri", "visualFeatures": ["diqqəti cəlb edən vizual xüsusiyyətlər"], ` +
              `"notes": ["psixoloqun diqqət yetirə biləcəyi məqamlar, ehtiyatlı dillə"]}.` +
              (note ? ` Psixoloqun qeydi: ${note}` : ""),
          },
          { type: "image_url", image_url: { url: dataUrl } },
        ],
      },
    ]);
    return {
      ...local,
      source: "ai",
      description: ai.description || local.description,
      face: ai.face ?? null,
      gaze: ai.gaze ?? null,
      posture: ai.posture ?? null,
      environment: ai.environment ?? null,
      visualFeatures: Array.isArray(ai.visualFeatures) && ai.visualFeatures.length
        ? [...ai.visualFeatures.map(String), ...local.visualFeatures.slice(0, 3)]
        : local.visualFeatures,
      notes: [
        ...(Array.isArray(ai.notes) ? ai.notes.map(String) : []),
        local.notes[0],
        ...(note.trim() ? [`Psixoloqun qeydi: ${note.trim()}`] : []),
      ],
    };
  } catch {
    return local;
  }
}
