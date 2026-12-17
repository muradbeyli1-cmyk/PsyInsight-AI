// OpenAI-uyğun API üçün nazik qat. OPENAI_API_KEY təyin olunmayıbsa, sistem daxili analiz mühərrikindən istifadə edir.

export function aiEnabled() {
  return Boolean(process.env.OPENAI_API_KEY);
}

type Part =
  | { type: "text"; text: string }
  | { type: "image_url"; image_url: { url: string } };

type Message = { role: "system" | "user"; content: string | Part[] };

export async function chatJson<T>(messages: Message[]): Promise<T> {
  const key = process.env.OPENAI_API_KEY;
  if (!key) throw new Error("AI açarı təyin olunmayıb");
  const base = (process.env.OPENAI_BASE_URL || "https://api.openai.com/v1").replace(/\/$/, "");
  const res = await fetch(`${base}/chat/completions`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
    body: JSON.stringify({
      model: process.env.OPENAI_MODEL || "gpt-4o-mini",
      messages,
      temperature: 0.3,
      response_format: { type: "json_object" },
    }),
    signal: AbortSignal.timeout(90000),
  });
  if (!res.ok) {
    throw new Error(`AI sorğusu uğursuz oldu (${res.status})`);
  }
  const json = await res.json();
  const content: string | undefined = json?.choices?.[0]?.message?.content;
  if (!content) throw new Error("AI boş cavab qaytardı");
  return JSON.parse(content) as T;
}

export const SYSTEM_PROMPT =
  "Sən uşaq psixoloqunun köməkçisisən. Bütün cavabları Azərbaycan dilində, yalnız etibarlı JSON formatında ver. " +
  "Heç vaxt diaqnoz qoyma, qəti psixoloji nəticə çıxarma; yalnız müşahidələri təsvir et və psixoloqun diqqət yetirə biləcəyi məqamları qeyd et. " +
  "Son qiymətləndirmə həmişə psixoloqa məxsusdur.";
