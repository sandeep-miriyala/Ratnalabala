/* ═══════════════════════════════════════════════════════════════
   రోజూ పద్యం / పాఠం వీడియో — FFmpeg on Vercel (vercel-labs/ffmpeg-on-vercel పద్ధతి)

   Browser పంపేది (multipart/form-data):
     • page  — పోస్టర్ పేజీలు (JPEG, 1080×1920), 1 నుంచి 4 వరకు
     • text  — మాటగా చదవాల్సిన తెలుగు వాక్యాలు (గరిష్ఠం 1500 అక్షరాలు)
   Server చేసేది:
     1. text → Edge TTS (శ్రుతి గొంతు) MP3
     2. ffmpeg: పేజీలను మాట నిడివికి సరిపడా వరుసగా చూపిస్తూ, మాటతో MP4 (H.264 + AAC, WhatsApp Status కి సరిపడా)
   తిరిగి ఇచ్చేది: video/mp4. ఏదీ దాచుకోదు (tmp లో పని అయ్యాక తుడిచేస్తాం), వాడుకరి సమాచారం లేదు.
   ═══════════════════════════════════════════════════════════════ */

import { spawn } from "node:child_process";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { NextResponse, type NextRequest } from "next/server";
import { EdgeTTS } from "@andresaya/edge-tts";

const FFMPEG = join(process.cwd(), "node_modules", "ffmpeg-static", "ffmpeg");
const MAX_PAGES = 4;
const MAX_PAGE_BYTES = 1_500_000;
const MAX_TEXT = 1500;

function run(args: string[], timeoutMs = 50_000): Promise<string> {
  return new Promise((resolve, reject) => {
    const p = spawn(FFMPEG, args, { stdio: ["ignore", "ignore", "pipe"] });
    let err = "";
    p.stderr.on("data", (d) => {
      err = (err + d).slice(-4000);
    });
    const t = setTimeout(() => p.kill("SIGKILL"), timeoutMs);
    p.on("error", (e) => {
      clearTimeout(t);
      reject(e);
    });
    p.on("close", (code) => {
      clearTimeout(t);
      if (code === 0) resolve(err);
      else reject(new Error(`ffmpeg ${code}: ${err.slice(-400)}`));
    });
  });
}

/** MP3 నిడివి (సెకన్లు) — ffmpeg stderr లోని "Duration: 00:00:12.34" నుంచి */
async function durationOf(file: string): Promise<number> {
  const out = await run(["-hide_banner", "-i", file, "-f", "null", "-"]).catch((e: Error) => e.message);
  const m = /Duration:\s*(\d+):(\d+):(\d+(?:\.\d+)?)/.exec(out);
  return m ? Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3]) : 20;
}

const isJpeg = (b: Buffer) => b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff;

export async function POST(req: NextRequest) {
  let dir = "";
  try {
    const form = await req.formData();
    const text = String(form.get("text") ?? "").trim().slice(0, MAX_TEXT);
    const pages = form.getAll("page").filter((p): p is File => p instanceof File).slice(0, MAX_PAGES);
    if (!pages.length) return NextResponse.json({ error: "పోస్టర్ పేజీలు రాలేదు." }, { status: 400 });
    if (!text) return NextResponse.json({ error: "చదవాల్సిన వాక్యాలు రాలేదు." }, { status: 400 });

    dir = await mkdtemp(join(tmpdir(), "rb-video-"));
    const imgs: string[] = [];
    for (const [i, p] of pages.entries()) {
      const buf = Buffer.from(await p.arrayBuffer());
      if (buf.length > MAX_PAGE_BYTES || !isJpeg(buf)) return NextResponse.json({ error: "పేజీ JPEG కాదు, లేదా చాలా పెద్దది." }, { status: 400 });
      const f = join(dir, `p${i}.jpg`);
      await writeFile(f, buf);
      imgs.push(f);
    }

    // 1. మాట (శ్రుతి గొంతు). Edge TTS అందకపోతే: మాట లేకుండా, పేజీకి 6 సెకన్లు (వీడియో మాత్రం వస్తుంది)
    let voice: string | null = join(dir, "voice.mp3");
    try {
      const tts = new EdgeTTS();
      await tts.synthesize(text, "te-IN-ShrutiNeural");
      await writeFile(voice, await tts.toBuffer());
    } catch (e) {
      console.warn("[poem-video] TTS unavailable, making a silent video:", (e as Error).message);
      voice = null;
    }
    const total = voice ? Math.min(Math.max(await durationOf(voice), 6) + 1.5, 150) : imgs.length * 6;
    const each = (total / imgs.length).toFixed(2);

    // 2. పేజీలు వరుసగా + మాట → MP4 (బొమ్మలు కదలవు: తక్కువ fps, stillimage — చిన్న ఫైల్)
    const list = join(dir, "pages.txt");
    await writeFile(list, [...imgs.map((f) => `file '${f}'\nduration ${each}`), `file '${imgs[imgs.length - 1]}'`].join("\n"));
    const out = join(dir, "today.mp4");
    const audioIn = voice ? ["-i", voice] : ["-f", "lavfi", "-i", "anullsrc=channel_layout=mono:sample_rate=24000"];
    await run([
      "-hide_banner", "-y",
      "-f", "concat", "-safe", "0", "-i", list,
      ...audioIn,
      "-vf", "scale=1080:1920:force_original_aspect_ratio=decrease,pad=1080:1920:(ow-iw)/2:(oh-ih)/2:color=white,format=yuv420p",
      "-r", "6",
      "-c:v", "libx264", "-preset", "veryfast", "-tune", "stillimage", "-crf", "30",
      "-c:a", "aac", "-b:a", "96k",
      "-t", String(total),
      "-movflags", "+faststart",
      out,
    ]);
    const mp4 = await readFile(out);
    return new NextResponse(new Uint8Array(mp4), {
      headers: {
        "Content-Type": "video/mp4",
        "Content-Length": String(mp4.length),
        "Content-Disposition": 'attachment; filename="ratnalabala-today.mp4"',
        "Cache-Control": "no-store",
        // మాట వచ్చిందో లేదో browser కి చెప్పడానికి
        "X-Voice": voice ? "yes" : "no",
      },
    });
  } catch (e) {
    console.error("[poem-video]", e);
    return NextResponse.json({ error: "వీడియో తయారు కాలేదు. కొద్దిసేపటి తర్వాత మళ్ళీ ప్రయత్నించండి." }, { status: 500 });
  } finally {
    if (dir) await rm(dir, { recursive: true, force: true }).catch(() => {});
  }
}
