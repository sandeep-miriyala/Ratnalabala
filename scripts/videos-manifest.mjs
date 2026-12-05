// ─────────────────────────────────────────────────────────────────────────────
// `webreel record` తర్వాత నడపండి:  node scripts/videos-manifest.mjs
//  1. webreel PNG thumbnail ల నుంచి చిన్న JPG posters (ffmpeg ఉంటే).
//  2. ప్రతి వీడియోకు తెలుగు captions (public/videos/<పేజీ>.vtt): 4 చిన్న వాక్యాలు.
//     ఇవే వాక్యాలు scripts/demo-voice.mjs తో వీడియోలో మాటగా కలుస్తాయి.
//  3. public/videos/manifest.json: ఏ పేజీకి వీడియో, poster, captions, వాక్యాలు.
//  తర్వాత: node scripts/demo-voice.mjs → అవే వాక్యాలు మాటగా వీడియో లోనే.
// వాక్యాలు: lib/malas.ts లోని పేరు + వివరణ నుంచి. ఏదైనా పేజీకి సొంత వాక్యాలు కావాలంటే
// కింద LINES లో జోడించండి (4 వాక్యాలు, ఒక్కోటి చిన్నగా).
// ─────────────────────────────────────────────────────────────────────────────
import { readdirSync, statSync, writeFileSync, existsSync, unlinkSync } from "node:fs";
import { execFileSync } from "node:child_process";
import path from "node:path";
import { demoPages } from "./demo-pages.mjs";

const dir = path.join(process.cwd(), "public", "videos");
const ffmpeg = process.env.FFMPEG_PATH || "ffmpeg";
const ffprobe = process.env.FFPROBE_PATH || "ffprobe";
/** వీడియోలో మాట (scripts/demo-voice.mjs) కలిపి ఉందా? ఉంటే దాని captions సమయాలను మార్చం. */
const hasAudio = (f) => {
  try {
    return execFileSync(ffprobe, ["-v", "error", "-select_streams", "a", "-show_entries", "stream=index", "-of", "csv=p=0", f]).toString().trim() !== "";
  } catch {
    return false;
  }
};

// ── పేజీ పేరు, వివరణ: scripts/demo-pages.mjs (lib/malas.ts + మెనూ పేజీలు) ──
const pages = demoPages();
const malas = Object.fromEntries(pages.map((p) => [p.slug, p]));

// ── సొంత వాక్యాలు (ఐచ్ఛికం) ──
const LINES = {
  home: [
    "ఇది రత్నాలబాల ముంగిలి.",
    "ఇక్కడ పద్యం, కథ, సామెత ఏదైనా అడగవచ్చు.",
    "కింద ఈ రోజు తెలుగు పాఠం ఉంది.",
    "పైన మెనూ నుంచి ఏ మాల అయినా ఎంచుకోండి.",
  ],
};
const linesFor = (slug) =>
  LINES[slug] ??
  (malas[slug]
    ? [
        `ఇది ${malas[slug].label}.`,
        malas[slug].intro && `${malas[slug].intro.replace(/\s*[—–]\s*/g, ", ").replace(/\s+/g, " ").trim()}.`.replace(/\.\.$/, "."),
        "కిందకి జరిపితే మరిన్ని కనిపిస్తాయి.",
        "పైన మెనూ నుంచి ఇతర మాలలు ఎంచుకోవచ్చు.",
      ].filter(Boolean)
    : null);

// వీడియో steps (scripts/webreel-config.mjs) కి దగ్గరగా: పేరు → వివరణ → scroll → మెనూ
const TIMES = [[0.2, 3.0], [3.0, 6.5], [6.5, 10.5], [10.5, 60]];
const ts = (s) => {
  const ms = Math.round(s * 1000);
  const pad = (n, w = 2) => String(n).padStart(w, "0");
  return `${pad(Math.floor(ms / 60000))}:${pad(Math.floor(ms / 1000) % 60)}.${pad(ms % 1000, 3)}`;
};

const videos = {};
for (const f of readdirSync(dir).filter((x) => x.endsWith(".webm")).sort()) {
  const slug = f.replace(/\.webm$/, "");
  const png = path.join(dir, `${slug}.png`);
  const jpg = path.join(dir, `${slug}.jpg`);
  if (existsSync(png)) {
    try {
      execFileSync(ffmpeg, ["-v", "error", "-y", "-i", png, "-vf", "scale=400:-1", "-q:v", "6", jpg]);
      unlinkSync(png);
    } catch {
      /* ffmpeg లేదు: PNG నే ఉంచుతాం */
    }
  }
  const poster = existsSync(jpg) ? `/videos/${slug}.jpg` : existsSync(png) ? `/videos/${slug}.png` : undefined;

  const lines = linesFor(slug);
  const voiced = hasAudio(path.join(dir, f));
  let captions;
  if (lines && voiced && existsSync(path.join(dir, `${slug}.vtt`))) {
    captions = `/videos/${slug}.vtt`; // మాటతో సరిపోయే సమయాలు ఇప్పటికే ఉన్నాయి
  } else if (lines) {
    const vtt = ["WEBVTT", ""];
    lines.forEach((l, i) => vtt.push(String(i + 1), `${ts(TIMES[i][0])} --> ${ts(i === lines.length - 1 ? 60 : TIMES[i][1])}`, l, ""));
    writeFileSync(path.join(dir, `${slug}.vtt`), vtt.join("\n"));
    captions = `/videos/${slug}.vtt`;
  }

  videos[slug] = { file: `/videos/${f}`, label: malas[slug]?.label ?? slug, path: malas[slug]?.path ?? `/${slug}`, ...(poster ? { poster } : {}), ...(captions ? { captions, lines } : {}), ...(voiced ? { voiced: true } : {}) };
  console.log(`${slug.padEnd(18)} ${(statSync(path.join(dir, f)).size / 1024).toFixed(0)} KB${lines ? "  + captions" : ""}${voiced ? "  🔊" : ""}`);
}

writeFileSync(path.join(dir, "manifest.json"), JSON.stringify({ videos }, null, 2) + "\n");
console.log(`manifest.json: ${Object.keys(videos).length} videos`);
// ── అన్ని modules కి వీడియో ఉందా? ──
const missing = pages.filter((p) => !videos[p.slug]);
if (missing.length) {
  console.log(`\n⚠ వీడియో లేని పేజీలు (${missing.length}): ${missing.map((p) => p.path).join(" ")}`);
  console.log("  Live site deploy అయ్యాక GitHub Actions \"Demo videos\" వీటిని తనంతట తానే తీసి PR తెరుస్తుంది.");
} else console.log("✓ అన్ని పేజీలకు వీడియో ఉంది.");
