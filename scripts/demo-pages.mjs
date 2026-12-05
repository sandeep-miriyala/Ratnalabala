// ─────────────────────────────────────────────────────────────────────────────
// demo వీడియో ఉండవలసిన పేజీలు అన్నీ ఒకే చోట (webreel-config.mjs, videos-manifest.mjs రెండూ వాడతాయి):
//   ముంగిలి + lib/malas.ts లోని ప్రతి మాల + మెనూలో ఉన్న ఇతర పేజీలు (EXTRA_PAGES).
// కొత్త పేజీ మెనూలో పెడితే, malas.ts లో లేకపోతే ఇక్కడ EXTRA_PAGES లో జోడించండి.
// ─────────────────────────────────────────────────────────────────────────────
import { readFileSync } from "node:fs";

const EXTRA_PAGES = [
  { path: "/mira", label: "మా కవులు", intro: "మా కవుల జీవిత ప్రయాణం, వారి రచనలు" },
];

export const slugOf = (p) => (p === "/" ? "home" : p.replace(/^\//, "").replace(/\/$/, "").toLowerCase());

export function demoPages() {
  const pages = [{ path: "/", label: "ముంగిలి", intro: "" }];
  const src = readFileSync("lib/malas.ts", "utf8");
  for (const m of src.matchAll(/\{\s*label:\s*"([^"]+)"[^{}]*?path:\s*"(\/[^"]*)"(?:[^{}]*?intro:\s*"([^"]*)")?/g)) {
    if (!pages.some((p) => p.path === m[2])) pages.push({ path: m[2], label: m[1], intro: m[3] ?? "" });
  }
  for (const p of EXTRA_PAGES) if (!pages.some((x) => x.path === p.path)) pages.push(p);
  return pages.map((p) => ({ ...p, slug: slugOf(p.path) }));
}
