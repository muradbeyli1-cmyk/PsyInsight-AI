import { db } from "@/db";
import { records } from "@/db/schema";
import { getCurrentUser, getOwnedPatient } from "@/lib/auth";
import { analyzeImage, analyzeTest, analyzeText } from "@/lib/analysis";
import type { ImageStats, TestCategory, TestData } from "@/lib/types";

export const maxDuration = 120;

const CATEGORIES: TestCategory[] = ["attention", "cognitive", "anxiety", "emotional", "behavior", "social", "other"];

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) return Response.json({ error: "Giriş tələb olunur." }, { status: 401 });
  const patient = await getOwnedPatient(Number((await params).id), user.id);
  if (!patient) return Response.json({ error: "Pasiyent tapılmadı." }, { status: 404 });

  const body = await req.json().catch(() => null);
  if (!body) return Response.json({ error: "Yanlış sorğu." }, { status: 400 });
  const type = String(body.type);
  const title = String(body.title ?? "").trim().slice(0, 200);
  const content = String(body.content ?? "").trim().slice(0, 20000);

  if (!["test", "text", "image", "observation", "interview"].includes(type))
    return Response.json({ error: "Yanlış qeyd növü." }, { status: 400 });
  if (!title) return Response.json({ error: "Başlıq vacibdir." }, { status: 400 });

  let data: unknown = null;
  let analysis: unknown = null;
  let imageData: string | null = null;

  if (type === "test") {
    const score = Number(body.score);
    const maxScore = Number(body.maxScore);
    const category = CATEGORIES.includes(body.category) ? (body.category as TestCategory) : "other";
    if (!Number.isFinite(score) || !Number.isFinite(maxScore) || maxScore <= 0 || score < 0 || score > maxScore)
      return Response.json({ error: "Bal 0 ilə maksimum bal arasında olmalıdır." }, { status: 400 });
    const d: TestData = {
      testName: title,
      category,
      score,
      maxScore,
      direction: body.direction === "higher_concern" ? "higher_concern" : "higher_better",
    };
    data = d;
    analysis = analyzeTest(d);
  } else if (type === "text") {
    if (content.length < 10) return Response.json({ error: "Mətn çox qısadır." }, { status: 400 });
    analysis = await analyzeText(content);
  } else if (type === "image") {
    const url = String(body.imageData ?? "");
    if (!/^data:image\/(jpeg|png|webp);base64,/.test(url))
      return Response.json({ error: "Şəkil faylı düzgün deyil." }, { status: 400 });
    if (url.length > 6_000_000) return Response.json({ error: "Şəkil çox böyükdür." }, { status: 400 });
    imageData = url;
    analysis = await analyzeImage(url, (body.imageStats as ImageStats) ?? null, content);
  } else if (content.length < 3) {
    return Response.json({ error: "Qeyd mətnini daxil edin." }, { status: 400 });
  }

  const [row] = await db
    .insert(records)
    .values({ patientId: patient.id, type, title, content, data, imageData, analysis })
    .returning({ id: records.id });
  return Response.json({ id: row.id });
}
