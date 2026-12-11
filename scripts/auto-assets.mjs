// ─────────────────────────────────────────────────────────────────────────────
// బొమ్మలు, ఫాంట్లు — ఫైల్ వేస్తే చాలు, మిగతాది ఈ script చూసుకుంటుంది.
//
//   npm run assets          (predev / prebuild లో కూడా నడుస్తుంది;
//                            GitHub లో .github/workflows/auto-assets.yml push అయినప్పుడల్లా)
//
// 1. public/CarttonByLetter/  — .webp / .jpg / .jpeg / .avif / .gif వేస్తే → .png గా మారుస్తుంది
//                                (అసలు ఫైల్ తీసేస్తుంది), ప్రతి బొమ్మకు thumbs/<పదం>.webp (200px)
//                                తయారు చేస్తుంది, పాత thumbs తీసేస్తుంది, index.json రాస్తుంది.
// 2. public/words/            — .png / .jpg / .jpeg వేస్తే → .webp (site ఇదే చదువుతుంది).
//                                ప్రతి కొత్త పదం బొమ్మ (Word pictures workflow తెచ్చేవి) కార్టూన్ గ్యాలరీలోకి
//                                కూడా: CarttonByLetter/<పదం>.png + thumb + index.json — ముంగిలి పట్టీ, ఆటలో కనిపిస్తాయి.
// 3. public/Fonts/            — కొత్త .ttf / .otf / .woff / .woff2 వేస్తే → api/fonts_auto.json లో
//                                చేరుస్తుంది; api/main.py దాన్ని font జాబితాలో కలుపుతుంది.
//
// sharp లేకపోతే (బొమ్మలు మార్చలేం) ఆ భాగం దాటవేసి మిగతావి చేస్తుంది — build ఎప్పుడూ ఆగదు.
// ─────────────────────────────────────────────────────────────────────────────
import { readdir, readFile, writeFile, unlink, mkdir, access } from "node:fs/promises";
import { createRequire } from "node:module";
import path from "node:path";

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1")), "..");
const CARTOONS = path.join(root, "public", "CarttonByLetter");
const THUMBS = path.join(CARTOONS, "thumbs");
const WORDS = path.join(root, "public", "words");
const FONTS = path.join(root, "public", "Fonts");
const FONT_AUTO = path.join(root, "api", "fonts_auto.json");
const MAIN_PY = path.join(root, "api", "main.py");

// ముంగిలి పట్టీ / ఆట వాడని బొమ్మలు (అలాగే ఉంచుతాం)
const EXCLUDED = new Set(["ratnalabala-icons.png", "store_icon.png"]);
const TO_PNG = /\.(webp|jpe?g|avif|gif)$/i;
const TO_WEBP = /\.(png|jpe?g)$/i;
const FONT_FILE = /\.(ttf|otf|woff2?)$/i;

const exists = (f) => access(f).then(() => true, () => false);
const stem = (f) => f.replace(/\.[^/.]+$/, "");
const log = (...a) => console.log("[assets]", ...a);

function loadSharp() {
  const tries = [process.env.SHARP_FROM && path.resolve(process.env.SHARP_FROM, "x.js"), import.meta.url].filter(Boolean);
  for (const from of tries) {
    try {
      return createRequire(from)("sharp");
    } catch {
      /* next */
    }
  }
  return null;
}

/* ── 1. పదాల కార్టూన్లు (CarttonByLetter) ───────────────────────────────── */
async function cartoons(sharp) {
  if (!(await exists(CARTOONS))) await mkdir(CARTOONS, { recursive: true });
  let files = (await readdir(CARTOONS, { withFileTypes: true })).filter((d) => d.isFile()).map((d) => d.name);
  let converted = 0;

  if (sharp) {
    for (const f of files.filter((x) => TO_PNG.test(x) && !EXCLUDED.has(x.toLowerCase()))) {
      const out = `${stem(f)}.png`;
      if (files.includes(out)) {
        log(`${f}: ${out} ఇప్పటికే ఉంది — పాత ఫైల్ తీసేస్తున్నాం`);
      } else {
        await sharp(path.join(CARTOONS, f), { animated: false }).png({ compressionLevel: 9, palette: false }).toFile(path.join(CARTOONS, out));
        converted++;
      }
      await unlink(path.join(CARTOONS, f));
    }
    files = (await readdir(CARTOONS, { withFileTypes: true })).filter((d) => d.isFile()).map((d) => d.name);
  }

  const images = files
    .filter((f) => /\.(png|jpe?g|webp)$/i.test(f) && !EXCLUDED.has(f.toLowerCase()))
    .sort((a, b) => a.localeCompare(b, "te"));

  let thumbs = 0;
  let removed = 0;
  if (sharp) {
    await mkdir(THUMBS, { recursive: true });
    const have = new Set(await readdir(THUMBS));
    for (const f of images) {
      const t = `${stem(f)}.webp`;
      if (have.has(t)) continue;
      await sharp(path.join(CARTOONS, f)).resize(200, 200, { fit: "cover" }).webp({ quality: 78 }).toFile(path.join(THUMBS, t));
      thumbs++;
    }
    const wanted = new Set(images.map((f) => `${stem(f)}.webp`));
    for (const t of have) {
      if (!wanted.has(t) && /\.webp$/i.test(t)) {
        await unlink(path.join(THUMBS, t));
        removed++;
      }
    }
  }

  const index = JSON.stringify(images, null, 2);
  const indexFile = path.join(CARTOONS, "index.json");
  const old = (await exists(indexFile)) ? await readFile(indexFile, "utf8") : "";
  if (old !== index) await writeFile(indexFile, index, "utf8");
  log(`కార్టూన్లు: ${images.length} బొమ్మలు · ${converted} png గా మార్చాం · ${thumbs} కొత్త thumbs · ${removed} పాత thumbs తీసేశాం`);
}

/* ── 2. పదం బొమ్మలు (public/words) — site .webp మాత్రమే చదువుతుంది ─────────── */
async function words(sharp) {
  if (!sharp || !(await exists(WORDS))) return;
  const files = await readdir(WORDS);
  let n = 0;
  for (const f of files.filter((x) => TO_WEBP.test(x))) {
    const out = `${stem(f)}.webp`;
    if (!files.includes(out)) {
      await sharp(path.join(WORDS, f)).resize(512, 512, { fit: "inside", withoutEnlargement: true }).webp({ quality: 80 }).toFile(path.join(WORDS, out));
      n++;
    }
    await unlink(path.join(WORDS, f));
  }
  if (n) log(`పదం బొమ్మలు: ${n} webp గా మార్చాం`);
}

/* ── 2b. పదం బొమ్మలు → కార్టూన్ గ్యాలరీ (ఉన్నవి దాటవేస్తాం) ───────────────────── */
async function wordsToGallery(sharp) {
  if (!sharp || !(await exists(WORDS))) return;
  await mkdir(CARTOONS, { recursive: true });
  const have = new Set((await readdir(CARTOONS)).filter((f) => /\.(png|jpe?g|webp)$/i.test(f)).map(stem));
  let n = 0;
  for (const f of (await readdir(WORDS)).filter((x) => /\.webp$/i.test(x))) {
    const word = stem(f);
    if (have.has(word)) continue;
    await sharp(path.join(WORDS, f)).png({ compressionLevel: 9 }).toFile(path.join(CARTOONS, `${word}.png`));
    n++;
  }
  log(`పదం బొమ్మలు → గ్యాలరీ: ${n} కొత్తవి చేర్చాం`);
}

/* ── 3. ఫాంట్లు — main.py లో లేని కొత్త ఫైళ్ళు api/fonts_auto.json లోకి ─────── */
export function fontEntry(file) {
  const base = stem(file);
  const italic = /italic/i.test(base);
  const bold = /bold/i.test(base);
  // ఫైల్ పేరే font పేరు ("Ramsha-Regular.ttf" → "Ramsha-Regular"); చూపే పేరు: గీతలు → ఖాళీలు
  const label = base.replace(/[-_]+/g, " ").replace(/\s+/g, " ").trim();
  return { value: base, label, file, weight: bold ? 700 : 400, italic };
}

async function fonts() {
  if (!(await exists(FONTS))) return;
  const py = await readFile(MAIN_PY, "utf8");
  const block = py.slice(py.indexOf("FONT_FILES"), py.indexOf("FONT_FEATURES"));
  const known = new Set([...block.matchAll(/"([^"]+\.(?:ttf|otf|woff2?))"/gi)].map((m) => m[1]));
  const knownValues = new Set([...py.matchAll(/"value":\s*"([^"]+)"/g)].map((m) => m[1]));
  const files = (await readdir(FONTS)).filter((f) => FONT_FILE.test(f)).sort();
  const extra = [];
  const seen = new Set();
  for (const f of files) {
    if (known.has(f)) continue;
    const e = fontEntry(f);
    if (knownValues.has(e.value) || seen.has(e.value)) continue; // ఒకే పేరు .otf + .ttf → మొదటిది చాలు
    seen.add(e.value);
    extra.push(e);
  }
  const json = JSON.stringify(extra, null, 2) + "\n";
  const old = (await exists(FONT_AUTO)) ? await readFile(FONT_AUTO, "utf8") : "";
  if (old !== json) await writeFile(FONT_AUTO, json, "utf8");
  log(`ఫాంట్లు: ${files.length} ఫైళ్ళు · కొత్తగా చేరినవి ${extra.length}${extra.length ? ` (${extra.map((e) => e.value).join(", ")})` : ""}`);
}

if (import.meta.url === `file://${process.argv[1]}` || process.argv[1]?.endsWith("auto-assets.mjs")) {
  const sharp = loadSharp();
  if (!sharp) log("sharp దొరకలేదు — బొమ్మల మార్పు దాటవేస్తున్నాం (index.json, ఫాంట్లు మాత్రం చేస్తాం)");
  try {
    await words(sharp); // ముందు png → webp
    await wordsToGallery(sharp); // తర్వాత కొత్త పదం బొమ్మలు గ్యాలరీలోకి
    await cartoons(sharp); // చివర thumbs + index.json (కొత్తవాటితో సహా)
    await fonts();
  } catch (e) {
    // build ఆగకూడదు — సమస్య చెప్పి ముందుకు
    console.error("[assets] పని పూర్తి కాలేదు:", e?.message ?? e);
  }
}
