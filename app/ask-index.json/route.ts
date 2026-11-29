/* ═══════════════════════════════════════════════════════════════
   /ask-index.json — "అడగండి" (చాట్) వెతికే సమాచారం, build సమయంలో ఒకేసారి తయారవుతుంది.

   శతకాలు (content/<శతకం>), భావరత్నబాల (content/chatbot), సామెతలు (content/sametalu),
   కథామాల (content/kathamala.json), ఉగాది శతకం (Ugadi108). తెలుగు పాఠం ఉన్నది ఉన్నట్టే.
   Database / Python API నుంచి వచ్చే పద్యాలు (మిరా, పద్యాలమాల) ఇక్కడ లేవు:
   అవి build సమయంలో అందుబాటులో ఉండవు. మాలల జాబితా browser లోనే కలుస్తుంది (lib/malas.ts).
   AGENTS.md: ప్రతి path content/ కిందే, ఫోల్డర్ పేర్లు POETRY_COLLECTIONS నుంచే.
   ═══════════════════════════════════════════════════════════════ */

import fs from "fs";
import path from "path";
import matter from "gray-matter";
import { NextResponse } from "next/server";
import { POETRY_COLLECTIONS } from "@/types/poetry";
import type { Item } from "@/lib/ask/core";


const clean = (s: string) => s.replace(/\r/g, "").replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
const byNumber = (a: string, b: string) => (parseInt(a, 10) || 0) - (parseInt(b, 10) || 0) || a.localeCompare(b);

function mdFolder(dir: string): { title: string; body: string; author?: string }[] {
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir)
    .filter((f) => f.endsWith(".md"))
    .sort(byNumber)
    .map((f) => {
      const { data, content } = matter(fs.readFileSync(path.join(dir, f), "utf8"));
      return { title: String(data.title ?? f.replace(/\.md$/, "")), body: clean(content), author: data.author ? String(data.author) : undefined };
    })
    .filter((p) => p.body);
}

/** ఒకేసారి తయారై cache లో ఉంటుంది (Cache Components: "use cache"); ప్రతి ప్రశ్నకు ఫైళ్లు చదవదు */
async function buildIndex(): Promise<Item[]> {
  "use cache";
  const items: Item[] = [];

    for (const c of POETRY_COLLECTIONS) {
      for (const p of mdFolder(path.join(process.cwd(), "content", c.key))) {
        items.push({ k: "p", t: p.title, c: `${c.label} శతకం`, a: Array.isArray(c.authors) ? c.authors.join(", ") : c.authors, x: p.body, u: "/shatakamu" });
      }
    }

    for (const p of mdFolder(path.join(process.cwd(), "content", "chatbot"))) {
      items.push({ k: "p", t: p.title, c: "భావరత్నబాల", a: "శ్రీ మిరియాల వెంకటరత్నం గారు", x: p.body, u: "/poems" });
    }

    const samDir = path.join(process.cwd(), "content", "sametalu");
    if (fs.existsSync(samDir)) {
      for (const f of fs.readdirSync(samDir).filter((x) => x.endsWith(".json")).sort()) {
        const d = JSON.parse(fs.readFileSync(path.join(samDir, f), "utf8")) as { sametalu?: { text?: string }[] };
        for (const s of d.sametalu ?? []) {
          const text = clean(String(s.text ?? ""));
          if (text.length > 2) items.push({ k: "m", t: text, c: "సామెతలమాల", x: text, u: "/sametalu" });
        }
      }
    }

    const kathaFile = path.join(process.cwd(), "content", "kathamala.json");
    if (fs.existsSync(kathaFile)) {
      const d = JSON.parse(fs.readFileSync(kathaFile, "utf8")) as { stories?: { title?: string; story_text?: string[] | string; moral?: string }[] };
      for (const s of d.stories ?? []) {
        const text = Array.isArray(s.story_text) ? s.story_text.join(" ") : String(s.story_text ?? "");
        if (text) items.push({ k: "s", t: String(s.title ?? "కథ"), c: "కథామాల", x: clean(text), n: s.moral ? String(s.moral) : undefined, u: "/kathamala" });
      }
    }

    for (const p of mdFolder(path.join(process.cwd(), "Ugadi108"))) {
      items.push({ k: "p", t: p.title, c: "ఉగాది శతకం (పరాభవమాల)", a: p.author, x: p.body, u: "/parabhava" });
    }

  return items;
}

export async function GET() {
  try {
    const items = await buildIndex();
    return NextResponse.json({ v: 1, count: items.length, items });
  } catch (error) {
    console.error("[ask-index.json] building the chat index failed:", error);
    return NextResponse.json({ error: "చాట్ సమాచారం తయారు కాలేదు" }, { status: 500 });
  }
}
