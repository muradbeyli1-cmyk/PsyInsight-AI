import type { TextAnalysis } from "./types";

// Azərbaycan dili üçün sadə kök (stem) əsaslı lüğətlər
const LEX = {
  positive: [
    "xoşbəxt", "sevin", "gül", "xoş", "əla", "yaxşı", "sev", "maraqlı", "dost", "oyun",
    "bayram", "mehriban", "gözəl", "şən", "əylən", "uğur", "fəxr", "təşəkkür", "razı",
    "rahat", "sakit", "hədiyyə", "qucaq", "öp", "kömək", "bacar", "qalib",
  ],
  sadness: [
    "kədər", "ağla", "qəm", "darıx", "tək", "yalqız", "kimsəsiz", "pis", "ağrı", "küs",
    "incim", "məyus", "bezdi", "ölüm", "öldü", "itir", "qara", "əzab", "göz yaş", "yazıq",
    "peşman", "utan", "günah", "dəyərsiz", "lazım deyil", "istəmir", "heç kim",
  ],
  fear: [
    "qorx", "həyəcan", "narahat", "təşviş", "vahimə", "kabus", "qaranlıq", "dəhşət",
    "əsir", "tir-tir", "ürək döy", "çaş", "təhlükə", "gizlən", "qaç",
  ],
  anger: [
    "hirs", "qəzəb", "əsəbi", "vur", "döy", "nifrət", "bağır", "dava", "qışqır",
    "söy", "sındır", "partlat", "acıq", "zəhləm",
  ],
};

const THEMES: Record<string, string[]> = {
  "Ailə münasibətləri": ["ana", "ata", "qardaş", "bacı", "nənə", "baba", "ailə", "ev", "valideyn", "əmi", "dayı", "xala", "bibi"],
  "Məktəb və təhsil": ["məktəb", "müəllim", "dərs", "sinif", "imtahan", "qiymət", "ev tapşırığı", "tapşırıq", "kitab", "yazı"],
  "Dostluq və həmyaşıdlar": ["dost", "yoldaş", "oyna", "oyun", "sinif yoldaş", "həmyaşıd", "qonşu"],
  "Tənhalıq və təcrid": ["tək", "yalqız", "kimsəsiz", "heç kim", "uzaq"],
  "Qorxu və təhlükə": ["qorx", "kabus", "qaranlıq", "təhlükə", "dəhşət", "canavar", "gizlən"],
  "Qəzəb və münaqişə": ["hirs", "qəzəb", "dava", "vur", "döy", "bağır", "qışqır", "nifrət"],
  "Bədən və sağlamlıq": ["ağrı", "xəstə", "baş", "qarın", "həkim", "yuxu", "yemək", "yorğun"],
  "Arzu və gələcək": ["arzu", "böyü", "gələcək", "olmaq istəyir", "istəyirəm", "planı"],
  "Təbiət və heyvanlar": ["it", "pişik", "quş", "ağac", "gül", "çiçək", "dəniz", "günəş", "heyvan"],
};

const CONNECTORS = [
  "çünki", "ona görə", "buna görə", "sonra", "amma", "lakin", "belə ki", "əgər", "nəticədə",
  "beləliklə", "həmçinin", "əvvəl", "daha sonra", "nəhayət", "ancaq", "yəni", "halbuki", "zaman",
];

const STOP = new Set([
  "üçün", "kimi", "daha", "olan", "olur", "idi", "isə", "belə", "həm", "necə", "hər", "sonra",
  "çünki", "mənim", "onun", "bizim", "sizin", "olub", "oldu", "edir", "etdi", "bilər", "deyil",
  "var", "yox", "sən", "mən", "biz", "onlar", "amma", "lakin", "yenə", "artıq", "çox", "bütün",
  "həmin", "olaraq", "zaman", "ilə", "ondan", "bundan", "burada", "orada", "gün", "etmək",
]);

function matchesStem(word: string, stem: string) {
  if (stem.includes(" ")) return false;
  return word.startsWith(stem) && word.length <= stem.length + 5;
}

function countLex(words: string[], stems: string[]) {
  let n = 0;
  for (const w of words) if (stems.some((s) => matchesStem(w, s))) n++;
  return n;
}

function containsPhrase(lower: string, stem: string) {
  return lower.includes(stem);
}

export function tokenize(text: string) {
  return text
    .toLocaleLowerCase("az")
    .split(/[^\p{L}]+/u)
    .filter(Boolean);
}

export function splitSentences(text: string) {
  return text
    .split(/(?<=[.!?…])\s+|\n+/u)
    .map((s) => s.trim())
    .filter((s) => s.length > 1);
}

function lexicalLevelOf(ttr: number, words: number) {
  if (words < 30) return "qiymətləndirmək üçün mətn qısadır";
  if (ttr >= 0.7) return "zəngin (yüksək müxtəliflik)";
  if (ttr >= 0.5) return "orta müxtəliflik";
  return "məhdud (çoxlu təkrar)";
}

export function localTextAnalysis(text: string): TextAnalysis {
  const lower = text.toLocaleLowerCase("az");
  const words = tokenize(text);
  const sentences = splitSentences(text);
  const wordCount = words.length;
  const unique = new Set(words);
  const ttr = wordCount ? unique.size / wordCount : 0;

  const pos = countLex(words, LEX.positive);
  const sad = countLex(words, LEX.sadness);
  const fear = countLex(words, LEX.fear);
  const anger = countLex(words, LEX.anger);
  const neg = sad + fear + anger;
  const per100 = (n: number) => (wordCount ? Math.round((n / wordCount) * 1000) / 10 : 0);

  const toneScore = pos + neg === 0 ? 0 : (pos - neg) / (pos + neg);
  let tone = "neytral";
  if (pos + neg === 0) tone = "neytral (emosional söz az işlənib)";
  else if (pos >= 2 && neg >= 2 && Math.abs(toneScore) < 0.35) tone = "qarışıq (həm müsbət, həm mənfi emosiyalar)";
  else if (toneScore > 0.5) tone = "müsbət";
  else if (toneScore > 0.15) tone = "əsasən müsbət";
  else if (toneScore < -0.5) tone = "mənfi";
  else if (toneScore < -0.15) tone = "əsasən mənfi";

  // Ardıcıllıq
  const avgLen = sentences.length ? wordCount / sentences.length : wordCount;
  const connectorCount = CONNECTORS.filter((c) => lower.includes(c)).length;
  let coherenceScore = 50;
  if (avgLen >= 5 && avgLen <= 20) coherenceScore += 20;
  else if (avgLen < 3 || avgLen > 35) coherenceScore -= 15;
  coherenceScore += Math.min(25, connectorCount * 8);
  const starters = sentences.map((s) => tokenize(s).slice(0, 2).join(" "));
  const dupStarters = starters.length - new Set(starters).size;
  if (sentences.length >= 4 && dupStarters / sentences.length > 0.5) coherenceScore -= 10;
  if (sentences.length >= 3 && new Set(sentences.map((s) => s.toLowerCase())).size < sentences.length) coherenceScore -= 10;
  coherenceScore = Math.max(5, Math.min(98, coherenceScore));
  const coherence =
    coherenceScore >= 70
      ? "Fikirlər nisbətən ardıcıl şəkildə ifadə olunub; bağlayıcı sözlərdən istifadə var."
      : coherenceScore >= 45
        ? "Ardıcıllıq orta səviyyədədir; bəzi fikirlər arasında keçid zəif ola bilər."
        : "Fikirlər arasında əlaqə zəifdir və ya cümlələr çox qısa/dağınıqdır; müsahibədə dəqiqləşdirmək faydalı ola bilər.";

  // Mövzular
  const themes = Object.entries(THEMES)
    .map(([name, stems]) => {
      let count = countLex(words, stems);
      for (const s of stems) if (s.includes(" ") && containsPhrase(lower, s)) count++;
      return { name, count };
    })
    .filter((t) => t.count > 0)
    .sort((a, b) => b.count - a.count)
    .slice(0, 5);

  // Təkrar sözlər
  const freq = new Map<string, number>();
  for (const w of words) {
    if (w.length < 4 || STOP.has(w)) continue;
    freq.set(w, (freq.get(w) ?? 0) + 1);
  }
  const repeatedWords = [...freq.entries()]
    .filter(([, c]) => c >= 3)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([word, count]) => ({ word, count }));

  // Diqqət çəkən ifadələr
  const emotionalStems = [...LEX.sadness, ...LEX.fear, ...LEX.anger];
  const notable = sentences
    .filter((s) => {
      const w = tokenize(s);
      return w.some((x) => emotionalStems.some((st) => matchesStem(x, st))) || /heç kim|istəmir|lazım deyil|ölmək|yox olmaq/i.test(s);
    })
    .slice(0, 5)
    .map((s) => (s.length > 180 ? s.slice(0, 177) + "…" : s));

  // Müsahibə üçün istiqamətlər
  const focus: string[] = [];
  const top = themes.map((t) => t.name);
  if (top.includes("Tənhalıq və təcrid")) focus.push("Tənhalıq hissi və həmyaşıdlarla münasibətlər haqqında yumşaq şəkildə soruşmaq.");
  if (top.includes("Qorxu və təhlükə")) focus.push("Mətndə qeyd olunan qorxu doğuran vəziyyətlərin nə vaxt və harada yarandığını aydınlaşdırmaq.");
  if (top.includes("Qəzəb və münaqişə")) focus.push("Qəzəb və münaqişə situasiyalarının səbəbləri və uşağın bunlarla necə başa çıxdığı.");
  if (top.includes("Məktəb və təhsil")) focus.push("Məktəb təcrübəsi: müəllim, imtahan və sinif mühiti ilə bağlı hisslər.");
  if (top.includes("Ailə münasibətləri")) focus.push("Ailə daxili münasibətlər və evdəki gündəlik rutin haqqında danışmağa dəvət etmək.");
  if (top.includes("Bədən və sağlamlıq")) focus.push("Bədəndəki narahatlıqlar (ağrı, yuxu, iştaha) və onların emosional vəziyyətlə əlaqəsi.");
  if (toneScore < -0.15) focus.push("Mətnin ümumi mənfi tonunun səbəbini və uşağın özünü necə hiss etdiyini açıq suallarla araşdırmaq.");
  if (coherenceScore < 45 && wordCount >= 30) focus.push("Fikirlərin ardıcıllığı: uşaqdan hekayəni addım-addım təkrar danışmağı xahiş etmək.");
  if (focus.length === 0) focus.push("Mətnin mövzusu haqqında uşağın öz sözləri ilə danışmasına şərait yaratmaq.");

  const limited = wordCount < 30;
  const emoLine =
    pos + neg === 0
      ? "Mətndə emosional lüğət az işlənib."
      : `Emosional lüğətdə müsbət (${pos}) və mənfi (${neg}) ifadələr aşkar edilib.`;
  const summary =
    `Mətn ${wordCount} söz və ${sentences.length} cümlədən ibarətdir. Ümumi emosional ton: ${tone}. ${emoLine} ` +
    `Söz müxtəlifliyi: ${lexicalLevelOf(ttr, wordCount)}.` +
    (themes.length ? ` Əsas mövzular: ${themes.slice(0, 3).map((t) => t.name.toLowerCase()).join(", ")}.` : "") +
    (limited ? " Qeyd: mətn qısa olduğu üçün nəticələrin etibarlılığı məhduddur." : "");

  return {
    source: "local",
    wordCount,
    sentenceCount: sentences.length,
    uniqueWords: unique.size,
    lexicalDiversity: Math.round(ttr * 100) / 100,
    lexicalLevel: lexicalLevelOf(ttr, wordCount),
    tone,
    toneScore: Math.round(toneScore * 100) / 100,
    emotions: { positive: per100(pos), sadness: per100(sad), fear: per100(fear), anger: per100(anger) },
    coherenceScore,
    coherence,
    themes,
    repeatedWords,
    notablePhrases: notable,
    interviewFocus: focus,
    summary,
    limited,
  };
}
