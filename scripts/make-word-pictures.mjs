// ─────────────────────────────────────────────────────────────────────────────
// పదాల కార్టూన్లు ఒక్కసారి తయారు చేసి public/words/<పదం>.webp లో పెట్టే script.
// (users click చేసినప్పుడు కాదు — మీరు నడుపుతారు, చూసి ఆమోదిస్తారు, push చేస్తారు.)
//
// బొమ్మలు: Cloudflare Workers AI (FLUX-1-schnell) — ఉచిత account, రోజూ ఉచిత quota.
// Prompts: docs/word-cartoons.md (ఒకే "వాచకం" శైలి). బొమ్మ ఇప్పటికే ఉన్న పదాలు దాటవేస్తాం.
// ముందు ప్రతి అక్షరానికి మొదటి పదం (ఈ రోజు పదం), తర్వాత మిగతావి.
//
// కావలసినవి (environment లో మాత్రమే — code లో ఎప్పుడూ కాదు):
//   CF_ACCOUNT_ID   Cloudflare account ID
//   CF_API_TOKEN    "Workers AI" అనుమతి ఉన్న API token
// ఐచ్ఛికం:
//   COUNT=20               ఒక్కసారికి ఎన్ని (ఉచిత quota కోసం చిన్నగా)
//   WORDS=అమ్మ,ఆవు         ఈ పదాలు మాత్రమే
//   REDO=1                 WORDS లోనివి ఉన్నా మళ్ళీ తయారు చేయి (బాగోలేని బొమ్మ మార్చడానికి)
//   SHARP_FROM=<dir>/      sharp ఎక్కడ install అయిందో (GitHub Action కోసం)
// ─────────────────────────────────────────────────────────────────────────────
import { readFile, writeFile, mkdir, access } from "node:fs/promises";
import { createRequire } from "node:module";
import path from "node:path";

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1")), "..");
const OUT = path.join(root, "public", "words");
const { CF_ACCOUNT_ID, CF_API_TOKEN } = process.env;
const COUNT = Math.max(1, Number(process.env.COUNT || 20));
const ONLY = (process.env.WORDS || "").split(/[,\s]+/).map((w) => w.trim()).filter(Boolean);
const REDO = process.env.REDO === "1" || process.env.REDO === "true";

if (!CF_ACCOUNT_ID || !CF_API_TOKEN) {
  console.error("CF_ACCOUNT_ID, CF_API_TOKEN environment లో లేవు. (README: public/words/README.md)");
  process.exit(1);
}

const require = createRequire(process.env.SHARP_FROM ? path.resolve(process.env.SHARP_FROM, "x.js") : import.meta.url);
let sharp;
try {
  sharp = require("sharp");
} catch {
  console.error("sharp దొరకలేదు. ముందు npm install (లేదా npm i sharp) చేయండి.");
  process.exit(1);
}

// docs/word-cartoons.md నుంచి శైలి వాక్యం + (అక్షరం, పదం, prompt) వరుసలు
const md = await readFile(path.join(root, "docs", "word-cartoons.md"), "utf8");
const style = (md.match(/^>\s*(Vintage[^\n]+)/m) || [])[1];
if (!style) throw new Error("శైలి వాక్యం (> Vintage …) docs/word-cartoons.md లో దొరకలేదు");
const rows = [];
for (const line of md.split("\n")) {
  const m = line.match(/^\|\s*([^|]+?)\s*\|\s*([^|]+?)\s*\|\s*`public\/words\/[^`]+`\s*\|\s*([^|]+?)\s*\|\s*$/);
  if (m) rows.push({ letter: m[1], word: m[2], prompt: m[3] });
}
// ముందు ప్రతి అక్షరానికి మొదటి పదం, తర్వాత మిగతావి
const seen = new Set();
const firsts = rows.filter((r) => !seen.has(r.letter) && seen.add(r.letter));
const ordered = [...firsts, ...rows.filter((r) => !firsts.includes(r))];

const exists = (f) => access(f).then(() => true, () => false);
await mkdir(OUT, { recursive: true });

const todo = [];
for (const r of ordered) {
  if (ONLY.length && !ONLY.includes(r.word)) continue;
  const file = path.join(OUT, `${r.word}.webp`);
  if (!(REDO && ONLY.length) && (await exists(file))) continue;
  todo.push({ ...r, file });
  if (todo.length >= COUNT) break;
}
console.log(`మొత్తం ${rows.length} పదాలు · ఈసారి ${todo.length} బొమ్మలు తయారు చేస్తాం`);

const url = `https://api.cloudflare.com/client/v4/accounts/${CF_ACCOUNT_ID}/ai/run/@cf/black-forest-labs/flux-1-schnell`;
let made = 0;
for (const r of todo) {
  const prompt = `${r.prompt}. ${style}`;
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { Authorization: `Bearer ${CF_API_TOKEN}`, "Content-Type": "application/json" },
      body: JSON.stringify({ prompt, steps: 8 }),
    });
    const j = await res.json().catch(() => null);
    const b64 = j?.result?.image;
    if (!res.ok || !b64) {
      const why = j?.errors?.map((e) => e.message).join("; ") || res.statusText;
      console.error(`✗ ${r.word}: ${res.status} ${why}`);
      if (res.status === 429 || /quota|limit/i.test(why)) {
        console.error("ఈ రోజు ఉచిత quota అయిపోయింది — రేపు మళ్ళీ నడపండి.");
        break;
      }
      continue;
    }
    // 512×512 WebP (≈ 30–60 KB) — site వేగంగా
    const buf = await sharp(Buffer.from(b64, "base64")).resize(512, 512, { fit: "cover" }).webp({ quality: 78 }).toBuffer();
    await writeFile(r.file, buf);
    made++;
    console.log(`✓ ${r.word}  (${Math.round(buf.length / 1024)} KB)`);
  } catch (e) {
    console.error(`✗ ${r.word}: ${e.message}`);
  }
}
console.log(`పూర్తి: ${made} కొత్త బొమ్మలు → public/words/. చూసి, బాగోలేనివి తీసేసి, push చేయండి.`);
