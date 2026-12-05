// ─────────────────────────────────────────────────────────────────────────────
// webreel.config.json తయారీ: ముఖ పేజీ + lib/malas.ts లోని ప్రతి మాలకు ఒక చిన్న demo వీడియో.
// కొత్త మాల జోడించాక మళ్ళీ నడపండి:  node scripts/webreel-config.mjs
//   ప్రతి వీడియో: పేజీని ?tour=1 తో తెరుస్తుంది (అక్షరాల పట్టీ, వీడియో పెట్టె దాగుతాయి),
//   శీర్షిక చూపించి, కిందకి scroll చేసి, మళ్ళీ పైకి వస్తుంది. ఏదీ submit చేయదు.
//   ఫోన్ సైజు (400×760): మన పాఠకుల్లో ఎక్కువమంది ఫోన్‌లోనే.
// ─────────────────────────────────────────────────────────────────────────────
import { readFileSync, writeFileSync } from "node:fs";

const src = readFileSync("lib/malas.ts", "utf8");
const pages = [{ path: "/", label: "ముంగిలి" }];
for (const m of src.matchAll(/\{\s*label:\s*"([^"]+)"[^}]*?path:\s*"(\/[^"]*)"/g)) {
  if (!pages.some((p) => p.path === m[2])) pages.push({ label: m[1], path: m[2] });
}

const TITLE = "main h1, .rb-page-title, main h2";
// కొన్ని పేజీల్లో అదనంగా సురక్షితమైన steps (టైప్ మాత్రమే, submit లేదు)
const EXTRA = {};

const slugOf = (p) => (p === "/" ? "home" : p.replace(/^\//, "").toLowerCase());
const videos = {};
for (const p of pages) {
  const slug = slugOf(p.path);
  videos[slug] = {
    url: `${p.path}?tour=1`,
    output: `${slug}.webm`,
    fps: 20,
    quality: 35,
    thumbnail: { time: 3 },
    steps: [
      { action: "wait", selector: "main", timeout: 20000 },
      { action: "pause", ms: 1500 },
      { action: "moveTo", selector: TITLE, delay: 1500 },
      { action: "scroll", y: 500, delay: 1600 },
      ...(EXTRA[p.path] ?? []),
      { action: "scroll", y: 600, delay: 1600 },
      { action: "scroll", y: 600, delay: 1400 },
      { action: "scroll", y: -3000, delay: 1200 },
    ],
  };
}

const config = {
  $schema: "https://webreel.dev/schema/v1.json",
  outDir: "public/videos/",
  // BASE_URL=https://ratnalabala.vercel.app → live site (నిజమైన పద్యాలు, database తో)
  baseUrl: process.env.BASE_URL || "http://localhost:3000",
  viewport: { width: 400, height: 760 },
  defaultDelay: 500,
  videos,
};
writeFileSync("webreel.config.json", JSON.stringify(config, null, 2) + "\n");
console.log(`webreel.config.json: ${pages.length} videos`);
