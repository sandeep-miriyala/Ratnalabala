/* లిపిమాల → "పత్రం" tab: PDF / Word / బొమ్మ నుంచి తెలుగు అక్షరాలు, ముఖ్య పదాలు, సారాంశం (lib/processFile).
   కాపలా: ఇదే site నుంచి మాత్రమే · ఫైల్ 4 MB లోపు · PDF / Word / బొమ్మ మాత్రమే · ఒక పరికరానికి రోజుకు 30 (UPLOAD_DAILY_LIMIT).
   ఫైల్ తాత్కాలిక ఫోల్డర్‌లో ఒక్క క్షణం మాత్రమే; పని అయిన వెంటనే (విఫలమైనా) తొలగిస్తాం. */

import { NextResponse } from "next/server";
import fs from "fs/promises";
import path from "path";
import os from "os";
import { randomUUID } from "crypto";
import { processFile } from "@/lib/processFile";
import { dailyLimit, limitFromEnv } from "@/lib/dailyLimit";

const MAX_BYTES = 4_000_000;
const ALLOWED = /\.(pdf|docx|png|jpe?g|webp)$/i;

export async function POST(req: Request) {
  const origin = req.headers.get("origin");
  const host = req.headers.get("x-forwarded-host") || req.headers.get("host");
  if (origin && host && new URL(origin).host !== host) {
    return NextResponse.json({ error: "Request origin was rejected." }, { status: 403 });
  }
  if (Number(req.headers.get("content-length") || 0) > MAX_BYTES + 10_000) {
    return NextResponse.json({ error: "ఫైల్ 4 MB లోపు ఉండాలి." }, { status: 413 });
  }
  const gate = await dailyLimit(req, "upload", limitFromEnv("UPLOAD_DAILY_LIMIT", 30));
  if (!gate.ok) return NextResponse.json({ error: gate.message }, { status: 429, headers: gate.headers });

  let file: File | null = null;
  try {
    file = (await req.formData()).get("file") as File | null;
  } catch {
    file = null;
  }
  if (!file || typeof file.arrayBuffer !== "function") {
    return NextResponse.json({ error: "ఫైల్ ఎంచుకోండి." }, { status: 400 });
  }
  if (file.size > MAX_BYTES) {
    return NextResponse.json({ error: "ఫైల్ 4 MB లోపు ఉండాలి." }, { status: 413 });
  }
  if (!ALLOWED.test(file.name || "")) {
    return NextResponse.json({ error: "PDF, Word (.docx) లేదా బొమ్మ (png / jpg / webp) మాత్రమే." }, { status: 415 });
  }

  const ext = path.extname(file.name).toLowerCase();
  const tempPath = path.join(/* turbopackIgnore: true */ os.tmpdir(), `rb-${randomUUID()}${ext}`);
  try {
    await fs.writeFile(tempPath, Buffer.from(await file.arrayBuffer()));
    const result = await processFile(tempPath);
    return NextResponse.json(result, { headers: { "Cache-Control": "no-store" } });
  } catch (err) {
    console.error("upload: processing failed:", err instanceof Error ? err.message : err);
    return NextResponse.json({ error: err instanceof Error ? err.message : "ఫైల్ చదవలేకపోయాం." }, { status: 500 });
  } finally {
    await fs.unlink(tempPath).catch(() => {});
  }
}
