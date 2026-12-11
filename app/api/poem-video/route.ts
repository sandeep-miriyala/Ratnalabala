/* ═══════════════════════════════════════════════════════════════
   రోజూ పాఠం వీడియో (Reel) — FFmpeg on Vercel (vercel-labs/ffmpeg-on-vercel పద్ధతి)

   Browser పంపేది (multipart/form-data):
     • page — slides (JPEG, 1080×1920), 1 నుంచి 24 వరకు: శీర్షిక + ప్రతి భాగం ఒక slide (1 అక్షరం … 18 ఆయనం) + ముగింపు
     • voice + voicePage — (మంచి దారి) browser ముందే /api/tts తో తెచ్చుకున్న మాట ముక్కలు (MP3),
              ఒక్కోదానికి అది ఏ slide దో (voicePage = slide సంఖ్య). అప్పుడు server కేవలం కలిపి వీడియో చేస్తుంది: వేగం, timeout ఉండదు.
     • text — (పాత దారి) ప్రతి page కి ఒక text; ఒక్కో వరుస = పోస్టర్‌లో ఒక భాగం (1 అక్షరం … 18 ఆయనం).
              voice రాకపోతే server నే మాట తెస్తుంది: Microsoft శ్రుతి; ఒకసారి విఫలమైతే మిగతావి
              నేరుగా Google (ప్రతి వరుసకూ ఆగి సమయం వృథా కాకుండా).
   Server చేసేది:
     1. మాట ముక్కలు (పై రెండు దారుల్లో ఏదో ఒకటి).
     2. ప్రతి slide, దాని మాట పూర్తయ్యేంత సేపు తెరపై ఉంటుంది (బొమ్మ, మాట కలిసి); slides మధ్య తెల్లని fade.
     3. ffmpeg: MP4 (H.264 + AAC) — WhatsApp Status, Instagram Reels కి సరిపడా.
   తిరిగి ఇచ్చేది: video/mp4. X-Voice header: edge / google / mixed / no.
   ఏదీ దాచుకోదు (tmp లో పని అయ్యాక తుడిచేస్తాం), వాడుకరి సమాచారం లేదు.
   ═══════════════════════════════════════════════════════════════ */

import { spawn } from "node:child_process";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { NextResponse, type NextRequest } from "next/server";
import { teluguSpeech, type TtsSource } from "@/lib/ttsServer";

const FFMPEG = join(process.cwd(), "node_modules", "ffmpeg-static", "ffmpeg");
const MAX_PAGES = 24; // శీర్షిక + 18 భాగాలు + ముగింపు (కొంచెం అదనం)
const FPS = 8; // fade కనిపించడానికి; నిశ్చల బొమ్మలు కాబట్టి encode తేలికే
const FADE = 0.25; // slides మధ్య (సెకన్లు)
const MAX_OUT_BYTES = 4_200_000; // Vercel function జవాబు 4.5 MB లోపు
const MAX_PAGE_BYTES = 1_500_000;
const MAX_TEXT = 4000; // అన్ని పేజీల వాక్యాలు కలిపి
const MAX_LINES = 30;
const MAX_LINE = 400;
const GAP = 0.35; // వాక్యాల మధ్య చిన్న విరామం (సెకన్లు)
const MAX_TOTAL = 240; // వీడియో గరిష్ఠ నిడివి (సెకన్లు)
const TTS_PARALLEL = 6;
const MAX_VOICE_BYTES = 600_000; // ఒక్కో మాట ముక్క
const isMp3 = (b: Buffer) => b.length > 3 && ((b[0] === 0x49 && b[1] === 0x44 && b[2] === 0x33) || (b[0] === 0xff && (b[1] & 0xe0) === 0xe0));

// Vercel function 300 సెకన్లు (vercel.json). ఒక్కో ffmpeg పనికి స్థిర 50 సెకన్లు పెడితే, 20 slides వీడియో
// 1 CPU మీద దాన్ని దాటి చంపబడి 500 వచ్చేది. ఇప్పుడు: మొత్తం గడువులో మిగిలిన సమయం వరకు.
const BUDGET_MS = 285_000;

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

/** ఆడియో నిడివి (సెకన్లు) — ffmpeg stderr లోని "Duration: 00:00:12.34" నుంచి */
async function durationOf(file: string): Promise<number> {
  const out = await run(["-hide_banner", "-i", file, "-f", "null", "-"], 20_000).catch((e: Error) => e.message);
  const m = /Duration:\s*(\d+):(\d+):(\d+(?:\.\d+)?)/.exec(out);
  return m ? Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3]) : 0;
}

const isJpeg = (b: Buffer) => b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff;

/** చదవడానికి వీలుగా: గుర్తులు తీసి, ఖాళీలు సరిచేసి */
const clean = (s: string) =>
  s
    .replace(/[·•|]/g, ", ")
    .replace(/\s*[—–]\s*/g, ", ")
    .replace(/\s+/g, " ")
    .replace(/(,\s*)+/g, ", ")
    .replace(/^[,\s]+|[,\s]+$/g, "")
    .slice(0, MAX_LINE);

/** ఒకేసారి కొన్ని (n) పనులు మాత్రమే — Microsoft సేవ మీద భారం పడకుండా */
async function pool<T, R>(items: T[], n: number, fn: (x: T, i: number) => Promise<R>): Promise<R[]> {
  const out = new Array<R>(items.length);
  let next = 0;
  await Promise.all(
    Array.from({ length: Math.min(n, items.length) }, async () => {
      while (next < items.length) {
        const i = next++;
        out[i] = await fn(items[i], i);
      }
    }),
  );
  return out;
}

export async function POST(req: NextRequest) {
  let dir = "";
  const started = Date.now();
  const left = () => Math.max(10_000, BUDGET_MS - (Date.now() - started));
  try {
    const form = await req.formData();
    const pages = form.getAll("page").filter((p): p is File => p instanceof File).slice(0, MAX_PAGES);
    const texts = form.getAll("text").map((t) => String(t ?? ""));
    const voices = form.getAll("voice").filter((v): v is File => v instanceof File).slice(0, MAX_LINES);
    const voicePage = form.getAll("voicePage").map((v) => Number(v));
    if (!pages.length) return NextResponse.json({ error: "పోస్టర్ పేజీలు రాలేదు." }, { status: 400 });
    if (!voices.length && !texts.join("").trim()) return NextResponse.json({ error: "చదవాల్సిన వాక్యాలు రాలేదు." }, { status: 400 });

    // ఒక్కో పేజీకి దాని వాక్యాలు. ఒకే text వస్తే: వాక్యాలను పేజీలకు సమానంగా పంచుతాం.
    let budget = MAX_TEXT;
    const take = (t: string) => {
      const lines = t.split(/\n+/).map(clean).filter(Boolean);
      const kept: string[] = [];
      for (const l of lines) {
        if (budget - l.length < 0) break;
        budget -= l.length;
        kept.push(l);
      }
      return kept;
    };
    let perPage: string[][];
    if (texts.length === pages.length) {
      perPage = texts.map(take);
    } else {
      const all = take(texts.join("\n"));
      const size = Math.ceil(all.length / pages.length) || 1;
      perPage = pages.map((_, i) => all.slice(i * size, (i + 1) * size));
    }
    let count = 0;
    perPage = perPage.map((lines) => lines.filter(() => count++ < MAX_LINES));

    dir = await mkdtemp(join(tmpdir(), "rb-video-"));
    const imgs: string[] = [];
    for (const [i, p] of pages.entries()) {
      const buf = Buffer.from(await p.arrayBuffer());
      if (buf.length > MAX_PAGE_BYTES || !isJpeg(buf)) return NextResponse.json({ error: "పేజీ JPEG కాదు, లేదా చాలా పెద్దది." }, { status: 400 });
      const f = join(dir, `p${i}.jpg`);
      await writeFile(f, buf);
      imgs.push(f);
    }

    // 1. మాట ముక్కలు: browser పంపినవి, లేకపోతే server లోనే (శ్రుతి → ఒకసారి విఫలమైతే మిగతావి Google)
    let flat: { page: number; text: string }[];
    let said: ({ file: string; dur: number; source: TtsSource } | null)[];
    if (voices.length) {
      flat = voices.map((_, i) => ({ page: Math.min(Math.max(voicePage[i] || 0, 0), imgs.length - 1), text: "" }));
      said = await Promise.all(
        voices.map(async (v, i) => {
          const buf = Buffer.from(await v.arrayBuffer());
          if (buf.length > MAX_VOICE_BYTES || !isMp3(buf)) return null;
          const f = join(dir, `l${i}.mp3`);
          await writeFile(f, buf);
          const d = await durationOf(f);
          return d > 0.2 ? { file: f, dur: d, source: (v.name.includes("google") ? "google" : "edge") as TtsSource } : null;
        }),
      );
    } else {
      flat = perPage.flatMap((lines, page) => lines.map((text) => ({ page, text })));
      let edgeDown = false;
      said = await pool(flat, TTS_PARALLEL, async ({ text }, i) => {
        try {
          const { audio, source } = await teluguSpeech(text, "female", edgeDown ? "google" : "edge");
          if (source === "google") edgeDown = true;
          const f = join(dir, `l${i}.mp3`);
          await writeFile(f, audio);
          const d = await durationOf(f);
          return d > 0.2 ? { file: f, dur: d, source } : null;
        } catch (e) {
          console.warn("[poem-video] line without voice:", (e as Error).message);
          return null;
        }
      });
    }
    const sources = new Set(said.filter(Boolean).map((s) => s!.source as TtsSource));
    const voiced = said.filter(Boolean).length;

    // ఒక్కో slide ఎంతసేపు: దాని మాట + విరామం (కనీసం 3 సెకన్లు; మాట లేకపోతే 4 సెకన్లు)
    const pageDur = imgs.map((_, page) => {
      const mine = flat.map((x, i) => (x.page === page ? said[i] : undefined)).filter((x) => x !== undefined);
      const talk = mine.reduce((s, x) => s + (x ? x.dur + GAP : 0), 0);
      return talk > 0 ? Math.max(talk + 0.6, 3) : imgs.length > 6 ? 4 : 6;
    });
    let total = pageDur.reduce((a, b) => a + b, 0);
    if (total > MAX_TOTAL) {
      const k = MAX_TOTAL / total;
      pageDur.forEach((d, i) => (pageDur[i] = d * k));
      total = MAX_TOTAL;
    }

    // 2. మాట: అన్ని వాక్యాలు వరుసగా (ప్రతి వాక్యం తర్వాత చిన్న విరామం), పేజీ చివర మిగిలిన సమయం నిశ్శబ్దం
    const voice = join(dir, "voice.m4a");
    if (voiced > 0) {
      const inputs: string[] = [];
      const parts: string[] = [];
      let n = 0;
      imgs.forEach((_, page) => {
        let used = 0;
        flat.forEach((x, i) => {
          const s = said[i];
          if (x.page !== page || !s) return;
          inputs.push("-i", s.file);
          parts.push(`[${n}:a]aresample=24000,aformat=channel_layouts=mono,apad=pad_dur=${GAP}[a${n}]`);
          n++;
          used += s.dur + GAP;
        });
        const rest = pageDur[page] - used;
        if (rest > 0.05) {
          inputs.push("-f", "lavfi", "-t", rest.toFixed(2), "-i", "anullsrc=channel_layout=mono:sample_rate=24000");
          parts.push(`[${n}:a]anull[a${n}]`);
          n++;
        }
      });
      const filter = `${parts.join(";")};${Array.from({ length: n }, (_, i) => `[a${i}]`).join("")}concat=n=${n}:v=0:a=1[out]`;
      await run(["-hide_banner", "-y", ...inputs, "-filter_complex", filter, "-map", "[out]", "-t", total.toFixed(2), "-c:a", "aac", "-b:a", "96k", voice], left());
    }

    // 3. పేజీలు వరుసగా (ఒక్కో పేజీ దాని మాట అయ్యేంత సేపు) + మాట → MP4
    const out = join(dir, "today.mp4");
    const pageIn = imgs.flatMap((f, i) => ["-loop", "1", "-framerate", String(FPS), "-t", pageDur[i].toFixed(2), "-i", f]);
    const audioIn = voiced > 0 ? ["-i", voice] : ["-f", "lavfi", "-t", total.toFixed(2), "-i", "anullsrc=channel_layout=mono:sample_rate=24000"];
    // 720×1280: phone, WhatsApp Status లో స్పష్టంగానే; 1080×1920 కంటే 2.25 రెట్లు తక్కువ పని (Vercel 1 CPU)
const fit = "scale=720:1280:force_original_aspect_ratio=decrease:flags=bicubic,pad=720:1280:(ow-iw)/2:(oh-ih)/2:color=white,setsar=1,format=yuv420p";
    // ఒక్కో slide: మొదట, చివర చిన్న తెల్లని fade (ఒకటి కంటే ఎక్కువ slides ఉంటేనే)
    const fades = (i: number) =>
      imgs.length > 1 && pageDur[i] > FADE * 3
        ? `,fade=t=in:st=0:d=${FADE}:color=white,fade=t=out:st=${(pageDur[i] - FADE).toFixed(2)}:d=${FADE}:color=white`
        : "";
    const vf = `${imgs.map((_, i) => `[${i}:v]${fit}${fades(i)}[v${i}]`).join(";")};${imgs.map((_, i) => `[v${i}]`).join("")}concat=n=${imgs.length}:v=1:a=0,format=yuv420p[v]`;
    // Vercel జవాబు పరిమితి 4.5 MB: మొదట మంచి నాణ్యత; పెద్దదైతే కొంచెం తగ్గించి మళ్ళీ.
    // yuv420p + High profile: ప్రతి phone, WhatsApp, Instagram లో నడుస్తుంది (fade వల్ల 4:4:4 రాకుండా).
    let mp4 = Buffer.alloc(0);
    for (const [crf, abr] of [["32", "48k"], ["37", "32k"]]) {
      await run([
        "-hide_banner", "-y",
        ...pageIn,
        ...audioIn,
        "-filter_complex", vf,
        "-map", "[v]", "-map", `${imgs.length}:a`,
        "-r", String(FPS),
        "-c:v", "libx264", "-preset", "veryfast", "-tune", "stillimage", "-crf", crf, "-g", "400", "-pix_fmt", "yuv420p",
        "-c:a", "aac", "-b:a", abr,
        "-t", total.toFixed(2),
        "-movflags", "+faststart",
        out,
      ], left());
      mp4 = await readFile(out);
      if (mp4.length <= MAX_OUT_BYTES || left() < 60_000) break;
    }
    if (mp4.length > MAX_OUT_BYTES + 200_000)
      return NextResponse.json({ error: "వీడియో చాలా పెద్దదైంది. కొన్ని భాగాలు తగ్గించి మళ్ళీ ప్రయత్నించండి." }, { status: 413 });
    const xVoice = voiced === 0 ? "no" : sources.size > 1 ? "mixed" : [...sources][0];
    return new NextResponse(new Uint8Array(mp4), {
      headers: {
        "Content-Type": "video/mp4",
        "Content-Length": String(mp4.length),
        "Content-Disposition": 'attachment; filename="ratnalabala-today.mp4"',
        "Cache-Control": "no-store",
        // మాట వచ్చిందో, ఏ గొంతో browser కి చెప్పడానికి
        "X-Voice": xVoice,
        "X-Voice-Lines": `${voiced}/${flat.length}`,
      },
    });
  } catch (e) {
    console.error("[poem-video]", `${Math.round((Date.now() - started) / 1000)}s`, e);
    return NextResponse.json({ error: "వీడియో తయారు కాలేదు. కొద్దిసేపటి తర్వాత మళ్ళీ ప్రయత్నించండి." }, { status: 500 });
  } finally {
    if (dir) await rm(dir, { recursive: true, force: true }).catch(() => {});
  }
}
