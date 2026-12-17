import { aiEnabled, chatJson, SYSTEM_PROMPT } from "./llm";
import type {
  ImageAnalysis,
  ParentReport,
  SpecialistReport,
  TestAnalysis,
  TestCategory,
  TestData,
  TextAnalysis,
} from "./types";
import { calcAge, CATEGORY_LABELS, GENDER_LABELS } from "./utils";

export type ReportRecord = {
  type: string;
  title: string;
  content: string;
  data: unknown;
  analysis: unknown;
};

export type ReportPatient = {
  fullName: string;
  birthDate: string | null;
  gender: string | null;
  school: string | null;
  referralReason: string | null;
};

const cut = (s: string, n: number) => (s.length > n ? s.slice(0, n - 1) + "…" : s);
const uniq = <T,>(a: T[]) => [...new Set(a)];

/* ------------------------------------------------------------------ */
/* Yerli (qaydalara əsaslanan) hesabat generatoru                      */
/* ------------------------------------------------------------------ */

function collect(records: ReportRecord[]) {
  const tests = records
    .filter((r) => r.type === "test" && r.data && r.analysis)
    .map((r) => ({ r, d: r.data as TestData, a: r.analysis as TestAnalysis }));
  const texts = records
    .filter((r) => r.type === "text" && r.analysis)
    .map((r) => ({ r, a: r.analysis as TextAnalysis }));
  const images = records
    .filter((r) => r.type === "image" && r.analysis)
    .map((r) => ({ r, a: r.analysis as ImageAnalysis }));
  const notes = records.filter((r) => r.type === "observation" || r.type === "interview");
  const noteText = notes.map((n) => n.content).join(" ").toLocaleLowerCase("az");

  const flaggedCats = new Set<TestCategory>(tests.filter((t) => t.a.flagged).map((t) => t.d.category));
  const strongTests = tests.filter((t) =>
    t.d.direction === "higher_better" ? t.a.percent >= 67 : t.a.percent < 34,
  );
  const obsAttention = /diqqət|yayın|hiperaktiv|hərəkətli|yerində otura|unudur/.test(noteText);
  const obsAnxiety = /narahat|qorx|ağla|həyəcan|utancaq|çəkinir|gərgin/.test(noteText);
  const obsAnger = /aqressiv|hirs|dava|əsəbi|qəzəb|itaətsiz/.test(noteText);
  const textNeg = texts.some((t) => t.a.toneScore < -0.15);
  const textIncoherent = texts.some((t) => t.a.coherenceScore < 45 && !t.a.limited);
  const themeNames = uniq(texts.flatMap((t) => t.a.themes.map((x) => x.name)));

  return {
    tests, texts, images, notes, flaggedCats, strongTests,
    obsAttention, obsAnxiety, obsAnger, textNeg, textIncoherent, themeNames,
  };
}

export function localReports(patient: ReportPatient, records: ReportRecord[]) {
  const c = collect(records);
  const age = calcAge(patient.birthDate);
  const first = patient.fullName.split(" ")[0];
  const count = (t: string) => records.filter((r) => r.type === t).length;

  /* ----- Psixoloq hesabatı ----- */
  const summaryParts = [
    `${patient.fullName}${age !== null ? ` (${age} yaş` + (patient.gender ? `, ${GENDER_LABELS[patient.gender]?.toLowerCase() ?? ""}` : "") + ")" : ""} üçün profildə ${count("test")} test, ${count("text")} mətn, ${count("image")} şəkil, ${count("observation")} müşahidə qeydi və ${count("interview")} müsahibə qeydi toplanıb.`,
  ];
  if (patient.referralReason) summaryParts.push(`Müraciət səbəbi: ${cut(patient.referralReason, 250)}`);
  if (c.flaggedCats.size)
    summaryParts.push(`Test nəticələrində diqqət tələb edən sahələr: ${[...c.flaggedCats].map((k) => CATEGORY_LABELS[k].toLowerCase()).join(", ")}.`);
  else if (c.tests.length) summaryParts.push("Test nəticələrində ciddi narahatedici göstərici qeydə alınmayıb.");
  if (c.texts.length) summaryParts.push(`Yazı materiallarında ümumi ton: ${uniq(c.texts.map((t) => t.a.tone)).join("; ")}.`);
  if (records.length === 0) summaryParts.push("Hələlik analiz üçün məlumat yoxdur.");

  const integrated: string[] = [];
  if (c.flaggedCats.has("attention") && (c.textIncoherent || c.obsAttention))
    integrated.push("Diqqət testindəki aşağı nəticə " + (c.textIncoherent ? "yazıda fikirlərin ardıcıllığının zəif olması " : "") + (c.textIncoherent && c.obsAttention ? "və " : "") + (c.obsAttention ? "psixoloqun diqqət çətinliyi ilə bağlı müşahidələri " : "") + "ilə üst-üstə düşür. Bu əlaqəni müsahibə və əlavə müşahidə ilə yoxlamaq məqsədəuyğun ola bilər.");
  else if (c.flaggedCats.has("attention"))
    integrated.push("Diqqət testində aşağı nəticə var, lakin yazı və müşahidə məlumatları bunu birmənalı təsdiqləmir; daha çox mənbə ilə dəqiqləşdirmək olar.");
  if ((c.flaggedCats.has("anxiety") || c.flaggedCats.has("emotional")) && (c.textNeg || c.obsAnxiety))
    integrated.push("Emosional/narahatlıq testindəki göstəricilər " + (c.textNeg ? "yazıların mənfi emosional tonu " : "") + (c.textNeg && c.obsAnxiety ? "və " : "") + (c.obsAnxiety ? "narahatlıqla bağlı müşahidə qeydləri " : "") + "ilə uyğunluq təşkil edir.");
  else if (c.textNeg && !c.flaggedCats.has("anxiety") && !c.flaggedCats.has("emotional"))
    integrated.push("Yazıda mənfi emosional ton müşahidə olunur, lakin emosional testlərdə bunu təsdiqləyən göstərici yoxdur; fərq müsahibədə aydınlaşdırıla bilər.");
  if (c.obsAnger && (c.flaggedCats.has("behavior") || c.themeNames.includes("Qəzəb və münaqişə")))
    integrated.push("Davranış sahəsində qeydə alınan qəzəb/münaqişə mövzuları müxtəlif mənbələrdə təkrarlanır.");
  if (c.themeNames.includes("Tənhalıq və təcrid") && (c.flaggedCats.has("social") || /tək|yalqız|dost yoxdur/.test(c.notes.map((n) => n.content).join(" ").toLocaleLowerCase("az"))))
    integrated.push("Tənhalıq mövzusu yazıda və digər məlumatlarda ortaq müşahidə olunur.");
  if (c.strongTests.length)
    integrated.push(`Güclü tərəflər: ${c.strongTests.map((t) => t.d.testName).join(", ")} üzrə yaxşı göstərici.`);
  const kinds = uniq(records.map((r) => r.type)).length;
  if (kinds < 2)
    integrated.push("Birgə qiymətləndirmə üçün ən azı iki fərqli mənbədən (məsələn, test + yazı + müşahidə) məlumat əlavə etmək tövsiyə olunur.");
  else if (integrated.length === 0)
    integrated.push("Mövcud mənbələr arasında nəzərəçarpan ziddiyyət və ya güclü üst-üstə düşmə aşkar edilməyib.");

  const furtherAreas: string[] = [];
  const catAdvice: Partial<Record<TestCategory, string>> = {
    attention: "Diqqət və icra funksiyaları (əlavə diqqət testləri, sinifdə/evdə davranış müşahidəsi).",
    cognitive: "Koqnitiv bacarıqlar (yaddaş, işləmə sürəti, məsələ həlli) üzrə dərin qiymətləndirmə.",
    anxiety: "Narahatlıq göstəriciləri (situasiya xarakteri, tezliyi, bədən simptomları).",
    emotional: "Emosional tənzimləmə və əhval-ruhiyyə (müvafiq şkalalar və müsahibə).",
    behavior: "Davranış çətinlikləri (valideyn və müəllim anketləri).",
    social: "Sosial bacarıqlar və həmyaşıdlarla münasibətlər.",
  };
  for (const k of c.flaggedCats) if (catAdvice[k]) furtherAreas.push(catAdvice[k]!);
  if (c.obsAttention && !c.flaggedCats.has("attention")) furtherAreas.push(catAdvice.attention!);
  if (c.obsAnxiety && !c.flaggedCats.has("anxiety")) furtherAreas.push(catAdvice.anxiety!);
  if (c.obsAnger && !c.flaggedCats.has("behavior")) furtherAreas.push(catAdvice.behavior!);
  if (c.themeNames.includes("Tənhalıq və təcrid") && !c.flaggedCats.has("social")) furtherAreas.push(catAdvice.social!);
  if (c.textIncoherent) furtherAreas.push("Nitq və yazılı ifadənin ardıcıllığı (dil inkişafı, diqqətlə əlaqə).");
  if (furtherAreas.length === 0) furtherAreas.push("Hazırkı məlumatlara əsasən xüsusi əlavə sahə qeyd olunmur; dinamik izləmə tövsiyə olunur.");

  const nextSession = uniq([
    ...c.texts.flatMap((t) => t.a.interviewFocus).slice(0, 4),
    ...c.images.flatMap((i) => i.a.notes.filter((n) => n.startsWith("Şəklin mövzusu")).slice(0, 1)),
    "Valideynlə ev şəraitindəki davranış və rutin haqqında söhbət.",
    "Güclü tərəflərə əsaslanan fəaliyyətlər təklif etmək və uşağın marağını izləmək.",
    ...(c.flaggedCats.size ? ["Diqqət tələb edən sahələr üzrə testlərin təkrarı və ya tamamlayıcı üsulların seçilməsi."] : []),
  ]).slice(0, 7);

  const specialist: SpecialistReport = {
    summary: summaryParts.join(" "),
    tests: c.tests.map((t) => `${t.r.title} — ${CATEGORY_LABELS[t.d.category]}: ${t.d.score}/${t.d.maxScore} (${t.a.percent}%). ${t.a.interpretation}`),
    text: c.texts.map((t) => `«${t.r.title}»: ${t.a.summary}` + (t.a.notablePhrases.length ? ` Diqqət çəkən ifadələr: ${t.a.notablePhrases.slice(0, 3).map((p) => "“" + cut(p, 100) + "”").join("; ")}` : "")),
    images: c.images.map((i) => `«${i.r.title}»: ${i.a.description}` + (i.a.notes.length > 2 ? ` ${i.a.notes.filter((n) => n.startsWith("Psixoloqun qeydi")).join(" ")}` : "")),
    observations: c.notes.map((n) => `${n.type === "interview" ? "Müsahibə" : "Müşahidə"} — ${n.title}: ${cut(n.content, 350)}`),
    integrated,
    furtherAreas: uniq(furtherAreas),
    nextSession,
  };

  /* ----- Valideyn hesabatı ----- */
  const strengths: string[] = [];
  for (const t of c.strongTests.slice(0, 3)) {
    strengths.push(
      t.d.direction === "higher_better"
        ? `${CATEGORY_LABELS[t.d.category]} sahəsində yaxşı nəticə göstərir.`
        : `${CATEGORY_LABELS[t.d.category]} baxımından sakit və sabit göstəricilər var.`,
    );
  }
  if (c.texts.some((t) => t.a.toneScore > 0.15)) strengths.push(`${first} yazılarında müsbət hisslərini ifadə edə bilir.`);
  if (c.texts.some((t) => t.a.lexicalDiversity >= 0.6 && t.a.wordCount >= 30)) strengths.push("Söz ehtiyatı zəngindir, fikirlərini müxtəlif sözlərlə çatdıra bilir.");
  if (c.texts.some((t) => t.a.themes.some((x) => x.name.startsWith("Dostluq")))) strengths.push("Dostluq və oyun onun üçün əhəmiyyətlidir — bu, ünsiyyətə açıq olduğunu göstərir.");
  if (c.texts.some((t) => t.a.themes.some((x) => x.name.startsWith("Ailə")))) strengths.push("Ailəsi ilə bağlılığı hiss olunur.");
  if (c.images.length) strengths.push("Rəsm və şəkil vasitəsilə özünü ifadə etməyə həvəslidir.");
  if (strengths.length === 0) strengths.push("Hər uşağın özünəməxsus güclü tərəfləri var; görüşlər davam etdikcə onlar daha aydın görünəcək.");

  const skillMap: Partial<Record<TestCategory, string>> = {
    attention: "Bir işə uzun müddət diqqətini cəmləmək",
    cognitive: "Yadda saxlama, düşünmə və məsələ həll etmə bacarıqları",
    anxiety: "Narahat olduqda sakitləşmək və hisslərini sözlə demək",
    emotional: "Hisslərini tanımaq və ifadə etmək",
    behavior: "Qaydalara əməl etmək və özünü idarə etmək",
    social: "Həmyaşıdları ilə ünsiyyət və birgə oyun",
  };
  const skills = [...c.flaggedCats].map((k) => skillMap[k]).filter(Boolean) as string[];
  if (c.obsAttention && !c.flaggedCats.has("attention")) skills.push(skillMap.attention!);
  if (c.obsAnxiety && !c.flaggedCats.has("anxiety")) skills.push(skillMap.anxiety!);
  if (c.textIncoherent) skills.push("Fikirlərini ardıcıl şəkildə danışmaq və yazmaq");
  if (skills.length === 0) skills.push("Mövcud bacarıqları gündəlik məşqlərlə daha da möhkəmləndirmək");

  const attn = c.flaggedCats.has("attention") || c.obsAttention;
  const attentionBehavior = attn
    ? `${first} bəzən bir işə uzun müddət diqqətini cəmləməkdə çətinlik çəkə bilər. Bu, tək başına narahatlıq səbəbi deyil — bir çox uşaqda müxtəlif yaşlarda rast gəlinir. Qısa tapşırıqlar, aydın təlimatlar və fasilələr ona kömək edə bilər.`
    : `Hazırkı məlumatlara görə, ${first}in diqqəti və davranışı yaşına uyğun görünür. Gündəlik həyatda müşahidələrinizi növbəti görüşdə bölüşməyiniz bizə çox kömək edəcək.`;

  const homeTips: string[] = [
    "Gündəlik rejimi sabit saxlayın: yuxu, yemək və ev tapşırığı üçün müəyyən saatlar olsun.",
    "Hər gün 10–15 dəqiqə telefon və televizor olmadan birlikdə söhbət edin və ya oynayın.",
    "Nəticədən çox səyi tərifləyin: “Çox çalışdın, bunu görürəm” kimi sözlər özünə inamı artırır.",
  ];
  if (attn) homeTips.push("Ev tapşırığını 10–15 dəqiqəlik hissələrə bölün, aralarında qısa hərəkətli fasilə verin; iş yerində əlavə yayındırıcı əşya olmasın.", "Tapşırıqları bir-bir və qısa cümlələrlə söyləyin, sonra uşağa təkrar etdirin.");
  if (c.flaggedCats.has("anxiety") || c.flaggedCats.has("emotional") || c.obsAnxiety || c.textNeg)
    homeTips.push("Axşam uşağa “Bu gün səni nə sevindirdi, nə narahat etdi?” sualını verin və mühakimə etmədən dinləyin.", "Narahat olanda birlikdə yavaş nəfəs alıb-vermə (4 saniyə nəfəs al, 4 saniyə ver) məşqini edin.");
  if (c.flaggedCats.has("behavior") || c.obsAnger)
    homeTips.push("Qaydaları az və aydın saxlayın, yaxşı davranışı dərhal qeyd edin; qəzəb anında sakit qalın və sonra səbəbi birlikdə danışın.");
  if (c.flaggedCats.has("social") || c.themeNames.includes("Tənhalıq və təcrid"))
    homeTips.push("Həftədə bir dəfə yaxın dostu ilə qısa oyun görüşü təşkil edin.");
  if (c.images.length) homeTips.push("Rəsm çəkməyi təşviq edin və çəkdiyi şəkil haqqında “Mənə bunu danış” deyə maraqlanın.");

  const schoolTips: string[] = [
    "Müəllimlə açıq ünsiyyət saxlayın və uşağın güclü tərəflərini onunla bölüşün.",
    "Uşağa özünü ifadə etmək üçün sual vermək və kömək istəmək imkanı verildiyinə əmin olun.",
  ];
  if (attn) schoolTips.push("Mümkünsə, uşağın sinifdə müəllimə yaxın oturmasını xahiş edin; tapşırıqların yazılı və mərhələli verilməsi faydalı olar.");
  if (c.flaggedCats.has("anxiety") || c.obsAnxiety)
    schoolTips.push("İmtahan və cavab vermə öncəsi uşağı hazırlayın; çətin anlarda müəllimə sakitcə işarə verə biləcəyi bir yol razılaşdırın.");
  if (c.flaggedCats.has("social") || c.themeNames.includes("Tənhalıq və təcrid"))
    schoolTips.push("Qrup tapşırıqlarında və ya məktəbdənkənar dərnəklərdə iştirakı dəstəkləyin.");
  if (c.flaggedCats.has("behavior") || c.obsAnger)
    schoolTips.push("Məktəblə birlikdə eyni qaydalar və eyni təşviq sistemi tətbiq edin ki, uşaq evdə və məktəbdə eyni mesajı alsın.");

  const parent: ParentReport = {
    intro: `Hörmətli valideyn, bu hesabat ${patient.fullName} ilə aparılan görüşlərin sadə dildə xülasəsidir. Burada diaqnoz yoxdur — məqsəd uşağınızı daha yaxşı anlamağınıza və gündəlik həyatda ona dəstək olmağınıza kömək etməkdir.`,
    strengths: uniq(strengths),
    skillsToDevelop: uniq(skills),
    attentionBehavior,
    homeTips: uniq(homeTips),
    schoolTips: uniq(schoolTips),
    closing: "Bu tövsiyələr ümumi xarakter daşıyır və psixoloqunuzla birgə uşağa uyğunlaşdırılmalıdır. Suallarınız olarsa, növbəti görüşdə mütləq soruşun.",
  };

  return { specialist, parent };
}

/* ------------------------------------------------------------------ */
/* AI ilə hesabat                                                      */
/* ------------------------------------------------------------------ */

function digest(patient: ReportPatient, records: ReportRecord[]) {
  const age = calcAge(patient.birthDate);
  const lines = [
    `Pasiyent: ${patient.fullName}; yaş: ${age ?? "məlum deyil"}; cins: ${patient.gender ? GENDER_LABELS[patient.gender] : "—"}; məktəb: ${patient.school || "—"}`,
    `Müraciət səbəbi: ${patient.referralReason || "—"}`,
    "",
  ];
  for (const r of records) {
    if (r.type === "test") {
      const d = r.data as TestData;
      const a = r.analysis as TestAnalysis;
      lines.push(`[TEST] ${r.title} (${CATEGORY_LABELS[d.category]}): ${d.score}/${d.maxScore} (${a.percent}%), ${d.direction === "higher_better" ? "yüksək bal yaxşıdır" : "yüksək bal narahatlıq göstəricisidir"}. ${r.content}`);
    } else if (r.type === "text") {
      const a = r.analysis as TextAnalysis;
      lines.push(`[YAZI] ${r.title}: ${a.summary} Ardıcıllıq: ${a.coherence} Mövzular: ${a.themes.map((t) => t.name).join(", ")}. Diqqət çəkən: ${a.notablePhrases.slice(0, 3).join(" | ")}`);
    } else if (r.type === "image") {
      const a = r.analysis as ImageAnalysis;
      lines.push(`[ŞƏKİL] ${r.title}: ${a.description} Üz: ${a.face ?? "—"}; baxış: ${a.gaze ?? "—"}; duruş: ${a.posture ?? "—"}; mühit: ${a.environment ?? "—"}. Qeydlər: ${a.notes.join(" ")}`);
    } else {
      lines.push(`[${r.type === "interview" ? "MÜSAHİBƏ" : "MÜŞAHİDƏ"}] ${r.title}: ${cut(r.content, 900)}`);
    }
  }
  return lines.join("\n");
}

function strArr(v: unknown, fallback: string[]) {
  return Array.isArray(v) && v.length ? v.map(String) : fallback;
}

export async function generateReports(patient: ReportPatient, records: ReportRecord[]) {
  const local = localReports(patient, records);
  if (!aiEnabled() || records.length === 0) return { ...local, source: "local" as const };
  try {
    const ai = await chatJson<{ specialist?: Partial<SpecialistReport>; parent?: Partial<ParentReport> }>([
      { role: "system", content: SYSTEM_PROMPT },
      {
        role: "user",
        content:
          `Aşağıdakı pasiyent məlumatlarını BİRLİKDƏ (test, yazı, şəkil, müşahidə, müsahibə) qiymətləndirərək iki hesabat hazırla.\n` +
          `1) "specialist" — psixoloq üçün ətraflı peşəkar hesabat: {"summary": string, "tests": string[], "text": string[], "images": string[], "observations": string[], "integrated": string[] (mənbələr arası əlaqələr), "furtherAreas": string[] (əlavə qiymətləndirilməli sahələr), "nextSession": string[]}\n` +
          `2) "parent" — valideyn üçün sadə, mehriban, termin-siz dildə hesabat: {"intro": string, "strengths": string[], "skillsToDevelop": string[], "attentionBehavior": string, "homeTips": string[], "schoolTips": string[], "closing": string}. ` +
          `Valideyn hesabatında diaqnoz, tibbi termin və qorxudan ifadələr olmasın.\n` +
          `Cavab formatı: {"specialist": {...}, "parent": {...}}\n\nMƏLUMATLAR:\n${digest(patient, records)}`,
      },
    ]);
    const s = ai.specialist ?? {};
    const p = ai.parent ?? {};
    const specialist: SpecialistReport = {
      summary: s.summary || local.specialist.summary,
      tests: strArr(s.tests, local.specialist.tests),
      text: strArr(s.text, local.specialist.text),
      images: strArr(s.images, local.specialist.images),
      observations: strArr(s.observations, local.specialist.observations),
      integrated: strArr(s.integrated, local.specialist.integrated),
      furtherAreas: strArr(s.furtherAreas, local.specialist.furtherAreas),
      nextSession: strArr(s.nextSession, local.specialist.nextSession),
    };
    const parent: ParentReport = {
      intro: p.intro || local.parent.intro,
      strengths: strArr(p.strengths, local.parent.strengths),
      skillsToDevelop: strArr(p.skillsToDevelop, local.parent.skillsToDevelop),
      attentionBehavior: p.attentionBehavior || local.parent.attentionBehavior,
      homeTips: strArr(p.homeTips, local.parent.homeTips),
      schoolTips: strArr(p.schoolTips, local.parent.schoolTips),
      closing: p.closing || local.parent.closing,
    };
    return { specialist, parent, source: "ai" as const };
  } catch {
    return { ...local, source: "local" as const };
  }
}
