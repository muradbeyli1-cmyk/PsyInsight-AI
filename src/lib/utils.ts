import type { RecordType, TestCategory } from "./types";

export const RECORD_LABELS: Record<RecordType, string> = {
  test: "Psixoloji test",
  text: "Yazılı mətn",
  image: "Şəkil",
  observation: "Müşahidə qeydi",
  interview: "Müsahibə",
};

export const CATEGORY_LABELS: Record<TestCategory, string> = {
  attention: "Diqqət",
  cognitive: "Koqnitiv bacarıqlar",
  anxiety: "Narahatlıq / həyəcan",
  emotional: "Emosional vəziyyət",
  behavior: "Davranış",
  social: "Sosial bacarıqlar",
  other: "Digər",
};

export const GENDER_LABELS: Record<string, string> = {
  male: "Oğlan",
  female: "Qız",
  other: "Digər",
};

export function calcAge(birthDate?: string | null): number | null {
  if (!birthDate) return null;
  const d = new Date(birthDate);
  if (Number.isNaN(d.getTime())) return null;
  const now = new Date();
  let age = now.getFullYear() - d.getFullYear();
  const m = now.getMonth() - d.getMonth();
  if (m < 0 || (m === 0 && now.getDate() < d.getDate())) age--;
  return age >= 0 ? age : null;
}

export function formatDate(d: Date | string) {
  const date = typeof d === "string" ? new Date(d) : d;
  return date.toLocaleDateString("az-AZ", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
}

export function formatDateTime(d: Date | string) {
  const date = typeof d === "string" ? new Date(d) : d;
  return (
    date.toLocaleDateString("az-AZ", { day: "2-digit", month: "short", year: "numeric" }) +
    ", " +
    date.toLocaleTimeString("az-AZ", { hour: "2-digit", minute: "2-digit" })
  );
}

export const DISCLAIMER =
  "Bu sənəddəki bütün məlumatlar köməkçi xarakter daşıyır və diaqnoz hesab edilmir. Son klinik qiymətləndirmə və qərar həmişə ixtisaslı psixoloq tərəfindən verilir.";
