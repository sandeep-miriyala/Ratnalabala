// ─────────────────────────────────────────────────────────────────────────────
// demo వీడియోల్లోకే తెలుగు మాట: ప్రతి వీడియోకు దాని captions వాక్యాలను శ్రుతి గొంతులో (Microsoft Edge,
// ఉచితం, key అవసరం లేదు) చదివించి, ఆ శబ్దాన్ని వీడియో ఫైల్ లోనే కలుపుతుంది.
// అప్పుడు పాఠకుడు వీడియో ▶ నొక్కితే చాలు: బొమ్మ + మాట కలిసే వస్తాయి, 🔊 బటన్ కూడా పని చేస్తుంది.
//
//   node scripts/demo-voice.mjs              → మాట లేని వీడియోలు అన్నీ
//   node scripts/demo-voice.mjs home sandhi  → ఇవి మాత్రమే (మాట ఉన్నా మళ్ళీ)
// `node scripts/videos-manifest.mjs` తర్వాత నడపండి. GitHub Actions "Demo videos" ఇదే చేస్తుంది.
// కావలసినవి: ffmpeg, ffprobe, internet. TTS_MODULE= @andresaya/edge-tts ఉన్న చోటు (ఐచ్ఛికం).
// పరీక్షకు (internet లేకుండా): DEMO_TTS_FAKE=1 → మాట బదులు చిన్న శబ్దాలు.
// ─────────────────────────────────────────────────────────────────────────────
import { existsSync, mkdtempSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { tmpdir } from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";

const dir = path.join(process.cwd(), "public", "videos");
const FFMPEG = process.env.FFMPEG_PATH || "ffmpeg";
const FFPROBE = process.env.FFPROBE_PATH || "ffprobe";
const VOICE = "te-IN-ShrutiNeural";
const PLANNED = [0.3, 3.0, 6.5, 10.5]; // వీడియోలో ఏ క్షణానికి ఏ వాక్యం (webreel steps కి దగ్గరగా)
const GAP = 0.35; // రెండు వాక్యాల మధ్య విరామం
const TAIL = 0.8; // చివరి వాక్యం తర్వాత

const run = (cmd, args) => execFileSync(cmd, args, { stdio: ["ignore", "pipe", "pipe"] }).toString();
const duration = (f) => Number(run(FFPROBE, ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", f]).trim());
export const hasAudio = (f) =>
  run(FFPROBE, ["-v", "error", "-select_streams", "a", "-show_entries", "stream=index", "-of", "csv=p=0", f]).trim() !== "";

let EdgeTTS;
async function speak(text, out) {
  if (process.env.DEMO_TTS_FAKE) {
    const secs = Math.max(1, Math.min(4, text.length / 12));
    run(FFMPEG, ["-v", "error", "-y", "-f", "lavfi", "-i", `sine=frequency=520:duration=${secs}`, "-c:a", "libmp3lame", out]);
    return;
  }
  if (!EdgeTTS) {
    const from = process.env.TTS_MODULE;
    const mod = from
      ? await import(pathToFileURL(path.join(from, "node_modules/@andresaya/edge-tts/dist/index.js")).href)
      : await import("@andresaya/edge-tts");
    EdgeTTS = mod.EdgeTTS ?? mod.default?.EdgeTTS;
  }
  for (let attempt = 1; ; attempt++) {
    try {
      const tts = new EdgeTTS();
      await tts.synthesize(text, VOICE, { rate: "-8%" });
      writeFileSync(out, tts.toBuffer());
      if (duration(out) > 0.2) return;
      throw new Error("ఖాళీ శబ్దం");
    } catch (e) {
      if (attempt >= 3) throw e;
      await new Promise((r) => setTimeout(r, 1500 * attempt));
    }
  }
}

const ts = (s) => {
  const ms = Math.round(s * 1000);
  const pad = (n, w = 2) => String(n).padStart(w, "0");
  return `${pad(Math.floor(ms / 60000))}:${pad(Math.floor(ms / 1000) % 60)}.${pad(ms % 1000, 3)}`;
};

const manifestFile = path.join(dir, "manifest.json");
const manifest = JSON.parse(readFileSync(manifestFile, "utf8"));
const only = process.argv.slice(2);
const todo = Object.entries(manifest.videos).filter(([slug, v]) => {
  if (!v.lines?.length) return false;
  if (only.length) return only.includes(slug);
  return !hasAudio(path.join(process.cwd(), "public", v.file));
});
if (!todo.length) {
  console.log("✓ అన్ని వీడియోల్లో మాట ఉంది.");
  process.exit(0);
}

let ok = 0;
for (const [slug, v] of todo) {
  const video = path.join(process.cwd(), "public", v.file);
  const work = mkdtempSync(path.join(tmpdir(), `voice-${slug}-`));
  try {
    // 1. ప్రతి వాక్యం → mp3
    const clips = [];
    for (const [i, line] of v.lines.entries()) {
      const f = path.join(work, `${i}.mp3`);
      await speak(line, f);
      clips.push({ file: f, len: duration(f) });
    }
    // 2. ఏ వాక్యం ఎప్పుడు: అనుకున్న క్షణం, లేదా ముందు వాక్యం అయ్యాక (ఏది ఆలస్యమో అది)
    let end = 0;
    for (const [i, c] of clips.entries()) {
      c.start = Math.max(PLANNED[i] ?? end + GAP, i ? end + GAP : PLANNED[0]);
      end = c.start + c.len;
    }
    const vLen = duration(video);
    const total = Math.max(vLen, end + TAIL);

    // 3. వీడియో + మాట (వీడియో చిన్నదైతే చివరి బొమ్మను మాట అయ్యేదాకా నిలుపుతాం)
    const tmpOut = path.join(work, "out.webm");
    const args = ["-v", "error", "-y", "-i", video];
    clips.forEach((c) => args.push("-i", c.file));
    const delays = clips.map((c, i) => `[${i + 1}:a]aresample=48000,adelay=${Math.round(c.start * 1000)}:all=1[a${i}]`);
    const mix = `${clips.map((_, i) => `[a${i}]`).join("")}amix=inputs=${clips.length}:normalize=0:dropout_transition=0,apad[aout]`;
    const pad = total > vLen + 0.05;
    const filter = [...delays, mix, ...(pad ? [`[0:v]tpad=stop_mode=clone:stop_duration=${(total - vLen).toFixed(2)}[vout]`] : [])].join(";");
    args.push("-filter_complex", filter, "-map", pad ? "[vout]" : "0:v", "-map", "[aout]");
    if (pad) args.push("-c:v", "libvpx-vp9", "-b:v", "0", "-crf", "38", "-deadline", "realtime", "-cpu-used", "8", "-row-mt", "1");
    else args.push("-c:v", "copy");
    args.push("-c:a", "libopus", "-b:a", "40k", "-ac", "1", "-t", total.toFixed(2), tmpOut);
    run(FFMPEG, args);
    renameSync(tmpOut, video);

    // 4. captions మాటతో సరిగ్గా కలిసేలా
    const vtt = ["WEBVTT", ""];
    clips.forEach((c, i) => {
      const to = i === clips.length - 1 ? Math.max(total, c.start + c.len) + 60 : clips[i + 1].start;
      vtt.push(String(i + 1), `${ts(c.start)} --> ${ts(to)}`, v.lines[i], "");
    });
    if (v.captions) writeFileSync(path.join(process.cwd(), "public", v.captions), vtt.join("\n"));
    v.voiced = true;
    ok++;
    console.log(`${slug.padEnd(16)} 🔊 ${clips.length} వాక్యాలు, ${total.toFixed(1)} s${pad ? " (వీడియో పొడిగించాం)" : ""}`);
  } catch (e) {
    console.log(`${slug.padEnd(16)} ✗ మాట రాలేదు: ${String(e?.message ?? e).split("\n")[0]}`);
  } finally {
    rmSync(work, { recursive: true, force: true });
  }
}
writeFileSync(manifestFile, JSON.stringify(manifest, null, 2) + "\n");
console.log(`\n${ok}/${todo.length} వీడియోల్లో మాట కలిపాం.`);
if (!ok) process.exit(1);
