import type { ImageStats } from "./types";

// Brauzerdə şəkli kiçildir (JPEG) və texniki-vizual statistikanı hesablayır.
export async function processImage(file: File): Promise<{ dataUrl: string; stats: ImageStats }> {
  const bmp = await createImageBitmap(file);
  const scale = Math.min(1, 1024 / Math.max(bmp.width, bmp.height));
  const w = Math.max(1, Math.round(bmp.width * scale));
  const h = Math.max(1, Math.round(bmp.height * scale));
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, w, h);
  ctx.drawImage(bmp, 0, 0, w, h);
  const dataUrl = canvas.toDataURL("image/jpeg", 0.85);

  const s = Math.min(1, 160 / Math.max(w, h));
  const sw = Math.max(1, Math.round(w * s));
  const sh = Math.max(1, Math.round(h * s));
  const small = document.createElement("canvas");
  small.width = sw;
  small.height = sh;
  const sctx = small.getContext("2d", { willReadFrequently: true })!;
  sctx.drawImage(canvas, 0, 0, sw, sh);
  const px = sctx.getImageData(0, 0, sw, sh).data;
  const n = sw * sh;

  // Fon rəngi: kənar piksellərin median qiyməti
  const border: number[][] = [[], [], []];
  const pushB = (x: number, y: number) => {
    const i = (y * sw + x) * 4;
    border[0].push(px[i]);
    border[1].push(px[i + 1]);
    border[2].push(px[i + 2]);
  };
  for (let x = 0; x < sw; x++) {
    pushB(x, 0);
    pushB(x, sh - 1);
  }
  for (let y = 0; y < sh; y++) {
    pushB(0, y);
    pushB(sw - 1, y);
  }
  const med = border.map((a) => a.sort((p, q) => p - q)[Math.floor(a.length / 2)]);

  const lumAt = (i: number) => (0.299 * px[i] + 0.587 * px[i + 1] + 0.114 * px[i + 2]) / 255;
  let lumSum = 0;
  let dark = 0;
  let content = 0;
  let satSum = 0;
  let cx = 0;
  let cy = 0;
  const quad = [0, 0, 0, 0];
  const isContent = new Uint8Array(n);

  for (let y = 0; y < sh; y++) {
    for (let x = 0; x < sw; x++) {
      const p = y * sw + x;
      const i = p * 4;
      const lum = lumAt(i);
      lumSum += lum;
      if (lum < 0.25) dark++;
      const dr = px[i] - med[0];
      const dg = px[i + 1] - med[1];
      const db = px[i + 2] - med[2];
      if (Math.sqrt(dr * dr + dg * dg + db * db) > 60) {
        isContent[p] = 1;
        content++;
        const mx = Math.max(px[i], px[i + 1], px[i + 2]);
        const mn = Math.min(px[i], px[i + 1], px[i + 2]);
        satSum += mx === 0 ? 0 : (mx - mn) / mx;
        cx += x / sw;
        cy += y / sh;
        quad[(y >= sh / 2 ? 2 : 0) + (x >= sw / 2 ? 1 : 0)]++;
      }
    }
  }

  // Kənar sıxlığı
  let edges = 0;
  for (let y = 0; y < sh - 1; y++) {
    for (let x = 0; x < sw - 1; x++) {
      const i = (y * sw + x) * 4;
      const l = lumAt(i);
      if (Math.abs(l - lumAt(i + 4)) > 0.12 || Math.abs(l - lumAt(i + sw * 4)) > 0.12) edges++;
    }
  }

  // Palitra
  const useAll = content / n < 0.02;
  const buckets = new Map<number, { c: number; r: number; g: number; b: number }>();
  let total = 0;
  for (let p = 0; p < n; p++) {
    if (!useAll && !isContent[p]) continue;
    const i = p * 4;
    const key = ((px[i] >> 5) << 6) | ((px[i + 1] >> 5) << 3) | (px[i + 2] >> 5);
    const b = buckets.get(key) ?? { c: 0, r: 0, g: 0, b: 0 };
    b.c++;
    b.r += px[i];
    b.g += px[i + 1];
    b.b += px[i + 2];
    buckets.set(key, b);
    total++;
  }
  const hex = (v: number) => Math.round(v).toString(16).padStart(2, "0");
  const palette = [...buckets.values()]
    .sort((a, b) => b.c - a.c)
    .slice(0, 5)
    .map((b) => ({ hex: `#${hex(b.r / b.c)}${hex(b.g / b.c)}${hex(b.b / b.c)}`, share: Math.round((b.c / Math.max(1, total)) * 100) / 100 }));

  const r2 = (v: number) => Math.round(v * 100) / 100;
  const stats: ImageStats = {
    width: w,
    height: h,
    brightness: r2(lumSum / n),
    saturation: r2(content ? satSum / content : 0),
    darkRatio: r2(dark / n),
    coverage: r2(content / n),
    edgeDensity: r2(edges / n),
    palette,
    center: content ? { x: r2(cx / content), y: r2(cy / content) } : { x: 0.5, y: 0.5 },
    quadrants: quad.map((q) => r2(content ? q / content : 0)),
  };
  return { dataUrl, stats };
}
