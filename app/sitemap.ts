/* /sitemap.xml — Google కు అన్ని మాలలు, పుస్తకాలు, వ్యాసాలు తెలియడానికి.
   మాలల జాబితా lib/malas.ts నుంచే (కొత్త మాల చేరిస్తే ఇక్కడ తనంతట తానే వస్తుంది).
   పుస్తకాలు, వ్యాసాలు public/books-text, public/vyasalu లోని index.json నుంచి. */

import type { MetadataRoute } from "next";
import fs from "node:fs";
import path from "node:path";
import { MALA_GROUPS } from "@/lib/malas";

const SITE = "https://ratnalabala.vercel.app";

function readIndex(dir: string): { slug: string }[] {
  try {
    return JSON.parse(fs.readFileSync(path.join(process.cwd(), "public", dir, "index.json"), "utf8"));
  } catch {
    return [];
  }
}

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  const malas = MALA_GROUPS.flatMap((g) => g.items.map((i) => i.path));
  const pages = ["/", ...malas, "/gurinchi", "/privacy"];
  const seen = new Set<string>();
  const out: MetadataRoute.Sitemap = [];
  for (const p of pages) {
    if (seen.has(p) || !p.startsWith("/")) continue;
    seen.add(p);
    out.push({ url: `${SITE}${p === "/" ? "" : p}`, lastModified: now, changeFrequency: p === "/" || p === "/panchangam" ? "daily" : "weekly", priority: p === "/" ? 1 : 0.7 });
  }
  for (const b of readIndex("books-text")) out.push({ url: `${SITE}/pustakamala?b=${encodeURIComponent(b.slug)}`, lastModified: now, changeFrequency: "monthly", priority: 0.6 });
  for (const v of readIndex("vyasalu")) out.push({ url: `${SITE}/pustakamala?v=${encodeURIComponent(v.slug)}`, lastModified: now, changeFrequency: "monthly", priority: 0.6 });
  return out;
}
