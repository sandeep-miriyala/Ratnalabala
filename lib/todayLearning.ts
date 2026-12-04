"use client";

// ─────────────────────────────────────────────────────────────────────────────
// "ఈ రోజు తెలుగు నేర్చుకుందాం": ప్రతి మాల నుంచి రోజుకొకటి, వరుసగా (random కాదు).
//   అక్షరం → అంకె → గుణింతం → పదం (+ఇలాంటి పదాలు) → సామెత → కథ → పద్యం → గీత → సంధి → సమాసం → పంచాంగం
// ఒకే రోజు సంఖ్య (lib/today.ts dayNumber) → అందరికీ అదే; జాబితా అయిపోయాకే మళ్ళీ మొదటిది.
// Data: data/bhashaMala (అక్షరాలు, గుణింతం, పదాలు, సంధి, సమాసం), public/ssmetalamala (సామెతలు),
// data/kids_stories_te.json (కథలు), /api/gita (గీత — Python API), పద్యాలు props నుంచి.
// గీత / సామెత రాకపోతే ఆ భాగం దాటవేస్తాం — మిగతావి ఎప్పుడూ వస్తాయి (అన్నీ ఈ పరికరంలోనే).
// ─────────────────────────────────────────────────────────────────────────────
import { pickForDay, LESSON_START_DAY } from "@/lib/today";
import { SAMETALU_FILE_MAP } from "@/app/types/sametalu";
import { LETTER_WORDS, AKSHARA_PICTURES, teluguDigits, teluguNumberWord } from "@/lib/letterWords";

export type Learning = {
  /** picture: పాత వాచకం బొమ్మ (public/akshara) — ఉంటే */
  letter: { letter: string; kind: "అచ్చు" | "హల్లు"; note?: string; picture?: { src: string; thumb: string; word: string } };
  guninta: { base: string; forms: string[] };
  /** ఈ రోజు అంకె: 1 → ౧ ఒకటి (1–100 వరుసగా) */
  number: { n: number; te: string; word: string };
  /** ఈ రోజు పదం — ఈ రోజు అక్షరంతో మొదలయ్యే సులభమైన పదం (అ → అమ్మ) */
  word: string;
  /** ఇలాంటి పదాలు — అదే అక్షరంతో, కనీసం 5 (అక్క, అన్న, అరటి …) */
  related: string[];
  sandhi: { name: string; before: string; after: string; category: string; rule: string };
  samasa: { name: string; samasa: string; vigraha: string; definition?: string };
  /** పదంలోని అక్షరాలు (హ · ల) */
  wordParts: string[];
  story?: { title: string; text: string; moral?: string };
  sameta?: string;
  gita?: { ref: string; sloka: string; meaning?: string };
};

type Story = { title: string; story_text: string[]; moral?: string };

/** గీత: 18 అధ్యాయాల శ్లోకాల సంఖ్య (మొత్తం 700) — రోజుకొక శ్లోకం, 1.1 నుంచి 18.78 వరకు వరుసగా */
const GITA_VERSES = [47, 72, 43, 42, 29, 47, 30, 28, 34, 42, 55, 20, 35, 27, 20, 24, 28, 78];
function gitaRef(day: number): { chapter: number; verse: number } {
  let n = (((day - LESSON_START_DAY) % 700) + 700) % 700;
  for (let c = 0; c < GITA_VERSES.length; c++) {
    if (n < GITA_VERSES[c]) return { chapter: c + 1, verse: n + 1 };
    n -= GITA_VERSES[c];
  }
  return { chapter: 1, verse: 1 };
}

/** తెలుగు అక్షరాలుగా విడదీయడం (హల → హ, ల) */
function graphemes(s: string): string[] {
  const Seg = (Intl as unknown as { Segmenter?: new (l: string, o: { granularity: string }) => { segment(x: string): Iterable<{ segment: string }> } }).Segmenter;
  if (!Seg) return [...s];
  return [...new Seg("te", { granularity: "grapheme" }).segment(s)].map((x) => x.segment).filter((x) => x.trim());
}

const stripRef = (s: string) => s.replace(/^\s*BG\s*\d+[.:]\d+\s*[-:.]?\s*/i, "").trim();

/** ఈ రోజు నేర్చుకోవలసినవి — ఒక్కసారే లెక్కిస్తాం (గీత, సామెత network నుంచి) */
export async function loadLearning(day: number): Promise<Learning> {
  const [bm, storiesMod] = await Promise.all([import("@/data/bhashaMala"), import("@/data/kids_stories_te.json")]);
  const words = [...bm.TWO_LETTER, ...bm.THREE_FOUR_LETTER];

  // అక్షరం: 16 అచ్చులు + 34 హల్లులు, వరుసగా — మొదటి రోజు "అ"; ఆ అక్షరంతో మొదలయ్యే ఒక పదం
  const letters = [
    ...bm.GUNINTA_SWARALU.map((l) => ({ letter: l, kind: "అచ్చు" as const })),
    ...bm.GUNINTA_VYANJANALU.map((l) => ({ letter: l, kind: "హల్లు" as const })),
  ];
  const lt = pickForDay(letters, day)!;

  // గుణింతం: హల్లులు వరుసగా — మొదటి రోజు "క"
  const base = pickForDay(bm.GUNINTA_VYANJANALU, day)!;
  const forms = bm.GUNINTA_MARKS.map((m) => base + m);

  // సంధి, సమాసం: అన్ని ఉదాహరణలు ఒకే వరుసలో
  const sandhis = bm.SANDHI_RULES.flatMap((r) => r.examples.map((e) => ({ name: r.name, category: r.category, rule: r.rule, before: e.before, after: e.after })));
  type SamasaRule = { name: string; definition?: string; subtypes?: { name: string; example: string; vigraha: string }[]; examples?: { samasa: string; vigraha: string }[] };
  const samasas = (bm.SAMASA_RULES as SamasaRule[]).flatMap((r) => [
    ...(r.subtypes ?? []).map((s) => ({ name: s.name, samasa: s.example, vigraha: s.vigraha, definition: r.definition })),
    ...(r.examples ?? []).map((e) => ({ name: r.name, samasa: e.samasa, vigraha: e.vigraha, definition: r.definition })),
  ]);

  // పదం: ఈ రోజు అక్షరానికే — మొదటిది "ఈ రోజు పదం", మిగతావి "ఇలాంటి పదాలు" (lib/letterWords.ts)
  const lw = LETTER_WORDS[lt.letter];
  const fromData = words.filter((w) => w.startsWith(lt.letter));
  const list = lw?.words.length ? lw.words : fromData.length ? fromData : [pickForDay(words, day)!];
  const word = list[0];
  const related = list.slice(1);

  const stories = ((storiesMod.default as { stories?: Story[] }).stories ?? []) as Story[];
  const st = pickForDay(stories, day);

  const out: Learning = {
    letter: {
      ...lt,
      note: lw?.note,
      picture: AKSHARA_PICTURES[lt.letter]
        ? { src: `/akshara/${AKSHARA_PICTURES[lt.letter].n}.jpg`, thumb: `/akshara/${AKSHARA_PICTURES[lt.letter].n}.webp`, word: AKSHARA_PICTURES[lt.letter].word }
        : undefined,
    },
    guninta: { base, forms },
    number: (() => {
      const n = ((((day - LESSON_START_DAY) % 100) + 100) % 100) + 1;
      return { n, te: teluguDigits(n), word: teluguNumberWord(n) };
    })(),
    word,
    related,
    wordParts: graphemes(word),
    sandhi: pickForDay(sandhis, day)!,
    samasa: pickForDay(samasas, day)!,
    story: st ? { title: st.title, text: st.story_text.join(" "), moral: st.moral } : undefined,
  };

  // సామెత: రోజుకొక అక్షరం file, ఆ file లో వరుసగా — ఒక్క file మాత్రమే
  const files = Object.values(SAMETALU_FILE_MAP as Record<string, string>);
  const file = pickForDay(files, day);
  const sametaP = file
    ? fetch(`/ssmetalamala/${file}.json`)
        .then((r) => (r.ok ? r.json() : null))
        .then((j: { sametalu?: { text?: string }[] } | null) => {
          const list = (j?.sametalu ?? []).map((s) => (s.text ?? "").trim()).filter((t) => t.length > 6 && t.includes(" "));
          return pickForDay(list, LESSON_START_DAY + Math.floor((day - LESSON_START_DAY) / files.length));
        })
        .catch(() => undefined)
    : Promise.resolve(undefined);

  // గీత: ఆ అధ్యాయం మాత్రమే తెస్తాం
  const ref = gitaRef(day);
  const gitaP = fetch(`/api/gita?chapter=${ref.chapter}`)
    .then((r) => (r.ok ? r.json() : null))
    .then((j: { verses?: { verse: number; sloka: string; meaning?: string }[] } | { verses?: { verse: number; sloka: string; meaning?: string }[] }[] | null) => {
      const ch = Array.isArray(j) ? j[0] : j;
      const v = ch?.verses?.find((x) => Number(x.verse) === ref.verse);
      return v ? { ref: `భగవద్గీత ${ref.chapter}.${ref.verse}`, sloka: stripRef(v.sloka), meaning: v.meaning ? stripRef(v.meaning) : undefined } : undefined;
    })
    .catch(() => undefined);

  const [sameta, gita] = await Promise.all([sametaP, gitaP]);
  out.sameta = sameta;
  out.gita = gita;
  return out;
}
