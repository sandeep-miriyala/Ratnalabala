/* PDF / Word / .txt నుంచి అక్షరాలు తీయడం — "మీ రచన పంపండి" ఫారంలో పాఠం పెట్టెను నింపడానికి మాత్రమే.
   ఏదీ దాచము (ఫైల్ memory లోనే, జవాబు తర్వాత పోతుంది). పాత (అను / శ్రీలిపి) ఫాంట్ PDF లలో అక్షరాలు
   విరిగిపోతాయి; స్కాన్ PDF లో అక్షరాలే ఉండవు — అప్పుడు telugu విలువ తక్కువగా వస్తుంది, ఫారం చెబుతుంది. */

import { NextResponse } from "next/server";
import mammoth from "mammoth";
import { dailyLimit, limitFromEnv } from "@/lib/dailyLimit";

const MAX_BYTES = 4_000_000;
const MAX_CHARS = 60_000;

function teluguShare(text: string): number {
  const te = (text.match(/[ఀ-౿]/g) || []).length;
  const en = (text.match(/[A-Za-z]/g) || []).length;
  return te + en ? te / (te + en) : 0;
}

function tidy(text: string): string {
  return text
    .replace(/\r\n?/g, "\n")
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "")
    .replace(/[ \t ]+/g, " ")
    .replace(/ *\n */g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export async function POST(req: Request) {
  // ఇదే site నుంచి మాత్రమే
  const origin = req.headers.get("origin");
  const host = req.headers.get("x-forwarded-host") || req.headers.get("host");
  if (origin && host && new URL(origin).host !== host) {
    return NextResponse.json({ error: "Request origin was rejected." }, { status: 403 });
  }
  const gate = await dailyLimit(req, "pdftext", limitFromEnv("PDF_TEXT_DAILY_LIMIT", 60));
  if (!gate.ok) return NextResponse.json({ error: gate.message }, { status: 429, headers: gate.headers });
  const length = Number(req.headers.get("content-length") || 0);
  if (length > MAX_BYTES + 10_000) {
    return NextResponse.json({ error: "ఫైల్ 4 MB లోపు ఉండాలి." }, { status: 413 });
  }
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
  const buffer = Buffer.from(await file.arrayBuffer());
  const name = (file.name || "").toLowerCase();
  let text = "";
  let pages = 0;
  let kind = "";
  try {
    if (buffer.subarray(0, 5).toString("latin1") === "%PDF-") {
      kind = "pdf";
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const pdfParse = require("pdf-parse/lib/pdf-parse.js");
      const data = await pdfParse(buffer, { max: 200 });
      text = data?.text || "";
      pages = data?.numpages || 0;
    } else if (buffer.subarray(0, 2).toString("latin1") === "PK" && name.endsWith(".docx")) {
      kind = "docx";
      text = (await mammoth.extractRawText({ buffer })).value || "";
    } else if (name.endsWith(".txt") || name.endsWith(".md")) {
      kind = "txt";
      text = buffer.toString("utf8");
    } else {
      return NextResponse.json({ error: "PDF, Word (.docx) లేదా .txt ఫైల్ మాత్రమే." }, { status: 415 });
    }
  } catch {
    return NextResponse.json({ error: "ఈ ఫైల్ తెరవలేకపోయాం. వేరే ఫైల్ ప్రయత్నించండి, లేదా పాఠం అతికించండి." }, { status: 422 });
  }
  text = tidy(text);
  const truncated = text.length > MAX_CHARS;
  if (truncated) text = text.slice(0, MAX_CHARS);
  return NextResponse.json(
    { kind, pages, chars: text.length, telugu: Math.round(teluguShare(text) * 100) / 100, truncated, text },
    { headers: { "Cache-Control": "no-store" } },
  );
}
