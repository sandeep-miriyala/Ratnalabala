"use client";

/** బొమ్మను browser లోనే చిన్నదిగా (WebP, గరిష్ఠం max px) చేసి data URL — upload ముందు.
 *  పెద్ద ఫోన్ ఫోటో (5 MB) కూడా సుమారు 20–80 KB అవుతుంది. 300 KB మించితే నాణ్యత తగ్గిస్తాం. */
export async function shrinkImage(file: File, max: number, square = false): Promise<string> {
  if (!file.type.startsWith("image/")) throw new Error("బొమ్మ ఫైల్ మాత్రమే ఎంచుకోండి.");
  if (file.size > 15 * 1024 * 1024) throw new Error("ఫైల్ చాలా పెద్దది (15 MB లోపు).");
  const bitmap = await createImageBitmap(file).catch(() => {
    throw new Error("ఈ బొమ్మను తెరవలేకపోయాం. jpg / png / webp ప్రయత్నించండి.");
  });
  let sx = 0;
  let sy = 0;
  let sw = bitmap.width;
  let sh = bitmap.height;
  if (square) {
    // ఫోటోకు: మధ్య భాగం చతురస్రంగా
    const side = Math.min(sw, sh);
    sx = (sw - side) / 2;
    sy = (sh - side) / 2;
    sw = sh = side;
  }
  const scale = Math.min(1, max / Math.max(sw, sh));
  const w = Math.max(1, Math.round(sw * scale));
  const h = Math.max(1, Math.round(sh * scale));
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("బొమ్మ తయారు కాలేదు.");
  ctx.fillStyle = "#fff"; // పారదర్శక png → తెల్ల నేపథ్యం
  ctx.fillRect(0, 0, w, h);
  ctx.drawImage(bitmap, sx, sy, sw, sh, 0, 0, w, h);
  bitmap.close();
  for (const q of [0.85, 0.7, 0.55, 0.4]) {
    let url = canvas.toDataURL("image/webp", q);
    if (!url.startsWith("data:image/webp")) url = canvas.toDataURL("image/jpeg", q); // పాత Safari
    if (url.length * 0.75 <= 290_000) return url;
  }
  throw new Error("బొమ్మ చాలా పెద్దది. చిన్న బొమ్మ ఎంచుకోండి.");
}
