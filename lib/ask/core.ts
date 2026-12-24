/* ═══════════════════════════════════════════════════════════════
   అడగండి (చాట్) — మన సైట్‌లోని పద్యాలు, కథలు, సామెతలు, మాలల నుంచి మాత్రమే జవాబు.

   • వెతకడం మీ browser లోనే: ప్రశ్న ఎక్కడికీ వెళ్ళదు, ఖర్చు లేదు
   • తెలుగు పదాల చివర్లు (ము, ం, లు, లో, కి…) తీసేసి పోలుస్తుంది:
     "స్నేహం" అడిగితే "స్నేహము", "స్నేహితుడు" కూడా దొరుకుతాయి
   • దొరకకపోతే "మన సైట్‌లో లేదు" అని నిజాయితీగా చెబుతుంది, ఊహించదు
   • పద్యం / కథ / సామెత ఉన్నది ఉన్నట్టే చూపిస్తుంది (మార్చదు, AGENTS.md నియమం)
   ఈ ఫైల్‌కు imports లేవు: node లో నేరుగా test చేయవచ్చు.
   ═══════════════════════════════════════════════════════════════ */

/** p: పద్యం · s: కథ · m: సామెత · g: మాల (పేజీ) */
export type Kind = "p" | "s" | "m" | "g";

export type Item = {
  k: Kind;
  /** పద్యం / కథ / సామెత పేరు */
  t: string;
  /** సంకలనం (శతకం పేరు, కథామాల…) */
  c: string;
  /** కవి / రచయిత (ఉంటే) */
  a?: string;
  /** పూర్తి పాఠం (ఉన్నది ఉన్నట్టే) */
  x: string;
  /** నీతి (కథలకు) */
  n?: string;
  /** ఏ పేజీలో ఉంది */
  u: string;
};

export type Prepared = Item & { tt: string[]; ct: string[]; xt: string[] };

export type Reply = {
  kind: "answer" | "partial" | "none";
  best?: Item;
  more: Item[];
  /** "none" అయితే: దగ్గరి మాలలు */
  related: Item[];
  /** అడిగిన రకం (ఉదా: కథ) దొరకలేదు, వేరే రకం చూపిస్తున్నాం */
  otherKind?: Kind;
};

const STOP = new Set([
  "ఏమిటి", "ఏమి", "ఏం", "ఎలా", "ఎందుకు", "ఎప్పుడు", "ఎక్కడ", "ఎవరు", "ఏది", "ఏవి", "గురించి", "గురించిన", "చెప్పండి", "చెప్పు",
  "చూపించు", "చూపించండి", "ఇవ్వండి", "ఇవ్వు", "కావాలి", "ఉంది", "ఉన్నాయి", "ఉన్న", "ఉందా", "లో", "కి", "కు", "ని", "ను", "తో",
  "ఏ", "ఒక", "ఒకటి", "ఆ", "ఈ", "మరియు", "లేదా", "నాకు", "నేను", "మీరు", "మీ", "నా", "మన", "దాని", "ఇది", "అది", "అని", "అంటే",
  "పై", "మీద", "గల", "కూడా", "ఇంకా", "చాలా", "ఏదైనా", "ఏమైనా", "అర్థం", "భావం",
  "a", "an", "the", "is", "about", "on", "of", "in", "what", "how", "show", "tell", "me", "give",
]);

// ప్రశ్నలో రకం చెప్పే పదాలు: వెతకడానికి కాదు, ఏ రకం కావాలో తెలియడానికి
const KIND_WORDS: [RegExp, Kind][] = [
  [/^కథ/, "s"],
  [/^సామెత/, "m"],
  [/^(పద్య|శతక|కవిత)/, "p"],
  [/^(మాల|పేజీ|పేజి|నేర్చుకో|నేర్పు|ఎక్కడ)/, "g"],
];

const ENDINGS = ["ములు", "లకు", "లను", "లలో", "లతో", "ముల", "మును", "ముకు", "ము", "ం", "లు", "ని", "ను", "కు", "కి", "లో", "తో", "గా", "డు", "ది", "వు", "పై"];

/** తెలుగు పదం చివరి ప్రత్యయం తీసేసిన రూపం (కనీసం 3 అక్షర భాగాలు మిగలాలి) */
export function stem(w: string): string {
  for (const e of ENDINGS) if (w.endsWith(e) && w.length - e.length >= 3) return w.slice(0, -e.length);
  return w;
}

const WORD = "\\p{L}\\p{M}\\p{N}";
const SPLIT = new RegExp(`[^${WORD}\\u200c\\u200d]+`, "u");
export const tokenize = (s: string): string[] => s.normalize("NFC").toLowerCase().split(SPLIT).filter(Boolean);

/** ప్రశ్నలోని ముఖ్య పదాలు, అడిగిన రకం */
export function parse(q: string): { words: string[]; want: Kind | null } {
  const all = tokenize(q);
  let want: Kind | null = null;
  const words: string[] = [];
  for (const w of all) {
    const kind = KIND_WORDS.find(([re]) => re.test(w));
    if (kind) {
      want ??= kind[1];
      continue;
    }
    if (STOP.has(w) || STOP.has(stem(w))) continue;
    if (!words.includes(w)) words.push(w);
  }
  return { words, want };
}

function hit(tokens: string[], w: string): boolean {
  const s = stem(w);
  return tokens.some((t) => t === w || t.startsWith(s) || (s.length >= 3 && stem(t) === s));
}

export function prepare(items: Item[]): Prepared[] {
  return items.map((i) => ({ ...i, tt: tokenize(i.t), ct: tokenize(`${i.c} ${i.a ?? ""}`), xt: tokenize(`${i.x} ${i.n ?? ""}`) }));
}

function score(i: Prepared, words: string[]): { found: number; score: number } {
  let found = 0;
  let total = 0;
  for (const w of words) {
    const inTitle = hit(i.tt, w);
    const inColl = hit(i.ct, w);
    // ఉన్నది ఉన్నట్టే దొరికిన పదం ఎక్కువ, మొదలు మాత్రమే కలిసినది తక్కువ ("ఆవు" ≠ "ఆవులింత")
    const s = stem(w);
    let inText = 0;
    for (const t of i.xt) inText += t === w || stem(t) === s ? 2 : t.startsWith(s) ? 1 : 0;
    if (inTitle || inColl || inText) found++;
    total += (inTitle ? 6 : 0) + (inColl ? 3 : 0) + Math.min(inText, 6);
  }
  return { found, score: total };
}

const asItem = ({ tt: _a, ct: _b, xt: _c, ...i }: Prepared): Item => i;

/** మన సైట్ నుంచి మాత్రమే జవాబు */
export function reply(index: Prepared[], question: string): Reply {
  const none: Reply = { kind: "none", more: [], related: [] };
  const { words, want } = parse(question);
  if (!index.length) return none;
  // రకం మాత్రమే అడిగితే ("ఒక కథ చెప్పండి"): ఆ రకంలో రోజుకొకటి
  if (!words.length) {
    if (!want) return none;
    const pool = index.filter((i) => i.k === want);
    if (!pool.length) return none;
    const day = Math.floor(Date.now() / 86400000);
    return { kind: "answer", best: asItem(pool[day % pool.length]), more: [], related: [] };
  }
  let scored = index.map((i, n) => ({ i, n, ...score(i, words) })).filter((r) => r.found > 0);
  let otherKind: Kind | undefined;
  if (want) {
    const same = scored.filter((r) => r.i.k === want);
    if (same.length) scored = same;
    else if (scored.length) otherKind = want;
  }
  if (!scored.length) return none;
  scored.sort((a, b) => b.found - a.found || b.score - a.score || a.n - b.n);
  const top = scored[0];
  const share = top.found / words.length;
  const kind: Reply["kind"] = share >= 0.999 ? "answer" : share >= 0.5 && words.length >= 2 ? "partial" : "none";
  if (kind === "none") {
    const related = scored.filter((r) => r.i.k === "g").slice(0, 3).map((r) => asItem(r.i));
    return { ...none, related };
  }
  const more = scored.slice(1).filter((r) => r.found === top.found).slice(0, 3).map((r) => asItem(r.i));
  return { kind, best: asItem(top.i), more, related: [], ...(otherKind ? { otherKind } : {}) };
}

/** టైప్ చేస్తుండగానే చూపే సూచనలు (autocomplete) — reply() కన్నా వదులుగా పోలుస్తుంది, ఒకటి కన్నా ఎక్కువ ఫలితాలు */
export function suggest(index: Prepared[], question: string, limit = 6): Item[] {
  const { words } = parse(question);
  if (!words.length || !index.length) return [];
  const scored = index.map((i) => ({ i, ...score(i, words) })).filter((r) => r.found > 0);
  scored.sort((a, b) => b.found - a.found || b.score - a.score);
  return scored.slice(0, limit).map((r) => asItem(r.i));
}

export const KIND_LABEL: Record<Kind, string> = { p: "పద్యం", s: "కథ", m: "సామెత", g: "మాల" };

export function titleFor(q: string): string {
  const t = q.trim().replace(/\s+/g, " ");
  return t.length > 50 ? `${t.slice(0, 47)}…` : t;
}
