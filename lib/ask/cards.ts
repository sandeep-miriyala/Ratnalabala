/* ═══════════════════════════════════════════════════════════════
   చాట్ జవాబు కార్డులు — json-render (vercel-labs) catalog

   జవాబు (Reply) → json-render "spec" (JSON) → మన yuktai/rb కార్డులు.
   • catalog లో ఉన్న కార్డులు మాత్రమే చూపించగలం (కొత్త HTML ఎవరూ రాయలేరు) — భద్రం, design ఒకేలా
   • ఇప్పుడు spec ని మనమే జవాబు నుంచి తయారుచేస్తాం (AI లేదు, ఉన్నది ఉన్నట్టే).
     రేపు AI జవాబిచ్చినా ఇదే catalog: catalog.prompt() తో AI కి "ఈ కార్డులే వాడు" అని చెప్పవచ్చు.
   ═══════════════════════════════════════════════════════════════ */

import { defineCatalog, type Spec } from "@json-render/core";
import { schema } from "@json-render/react/schema";
// json-render కు zod 4 కావాలి; సైట్ మిగతా భాగం zod 3 వాడుతుంది
import { z } from "zod4";
import { KIND_LABEL, type Item, type Reply } from "./core";

export const askCatalog = defineCatalog(schema, {
  components: {
    Answer: {
      props: z.object({ footer: z.string().nullable() }),
      description: "One chat answer: a vertical stack of cards.",
    },
    Note: {
      props: z.object({ text: z.string(), tone: z.enum(["info", "none"]) }),
      description: "A short sentence above the cards (why this answer, or nothing found).",
    },
    ItemCard: {
      props: z.object({
        kind: z.enum(["p", "s", "m", "g"]),
        title: z.string(),
        collection: z.string(),
        author: z.string().nullable(),
        text: z.string().nullable(),
        moral: z.string().nullable(),
        href: z.string(),
        main: z.boolean(),
      }),
      description: "A poem (p), story (s), proverb (m) or mala page (g) from Ratnalabala, shown exactly as stored.",
    },
    MoreList: {
      props: z.object({ title: z.string() }),
      description: "A titled group of smaller ItemCards.",
    },
    Links: {
      props: z.object({ title: z.string(), links: z.array(z.object({ label: z.string(), href: z.string() })) }),
      description: "A list of links to related malas.",
    },
  },
  actions: {},
});

const card = (it: Item, main: boolean) => ({
  type: "ItemCard",
  props: {
    kind: it.k,
    title: it.t,
    collection: it.c,
    author: it.a ?? null,
    // సామెతకు పేరు, పాఠం ఒకటే: "ఇంకా" లో కూడా సామెత కనిపించాలి
    text: main || it.k === "m" ? it.x : null,
    moral: main && it.n ? it.n : null,
    href: it.u,
    main,
  },
});

/** జవాబు → json-render spec (flat elements) */
export function replyToSpec(r: Reply): Spec {
  const elements: Spec["elements"] = {};
  const kids: string[] = [];
  let n = 0;
  const add = (el: Spec["elements"][string]) => {
    const key = `e${n++}`;
    elements[key] = el;
    return key;
  };

  if (r.kind === "none" || !r.best) {
    kids.push(add({ type: "Note", props: { text: "ఇది మన సైట్‌లో దొరకలేదు. నేను రత్నాలబాల లోని పద్యాలు, కథలు, సామెతలు, మాలల నుంచి మాత్రమే చెబుతాను, ఊహించి చెప్పను.", tone: "none" } }));
    if (r.related.length) kids.push(add({ type: "Links", props: { title: "దగ్గరి మాలలు:", links: r.related.map((m) => ({ label: m.t, href: m.u })) } }));
    elements.root = { type: "Answer", props: { footer: "వేరే మాటలతో అడగండి, లేదా పైన మెనూ నుంచి మాల ఎంచుకోండి." }, children: kids };
    return { root: "root", elements };
  }

  if (r.otherKind) kids.push(add({ type: "Note", props: { text: `అడిగిన ${KIND_LABEL[r.otherKind]} దొరకలేదు. ఈ మాటలు ఉన్నవి ఇవి:`, tone: "info" } }));
  if (r.kind === "partial") kids.push(add({ type: "Note", props: { text: "మీ మాటలన్నీ ఒకే చోట లేవు. దగ్గరగా ఉన్నది ఇది:", tone: "info" } }));
  kids.push(add(card(r.best, true)));
  if (r.more.length) {
    const more = r.more.map((m) => add(card(m, false)));
    kids.push(add({ type: "MoreList", props: { title: "ఇంకా:" }, children: more }));
  }
  elements.root = { type: "Answer", props: { footer: "రత్నాలబాల నుంచి, ఉన్నది ఉన్నట్టే." }, children: kids };
  return { root: "root", elements };
}
