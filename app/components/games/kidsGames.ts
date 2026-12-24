/* పిల్లల ఆటలు — ప్రశ్నలు తయారు చేసేది (UI లేదు; పరీక్షించడం సులభం).
   మూడు ఆటలు × 5 స్థాయిలు × 10 ప్రశ్నలు. 7+ సరైతే తర్వాతి స్థాయి తెరుచుకుంటుంది. */

import { GUNINTA_MARKS, GUNINTA_SWARALU, GUNINTA_VYANJANALU } from "@/data/bhashaMala";
import { numberToTelugu, toTeluguDigits } from "@/lib/teluguNumbers";

export type GameId = "pictures" | "letters" | "numbers" | "cycle";

export type Choice = { key: string; text?: string; image?: string };
export type Question = {
  /** పెద్దగా చూపే బొమ్మ / అక్షరం / అంకె (ఏదీ లేకపోతే వినడం మాత్రమే) */
  image?: string;
  /** ఒకే బొమ్మ ఎన్నిసార్లు (అంకెలు లెక్కపెట్టడానికి) */
  repeat?: number;
  big?: string;
  /** పిల్లలకు సూచన: "ఈ బొమ్మ ఏమిటి?" */
  ask: string;
  /** మొదట, "మళ్ళీ వినండి" నొక్కినప్పుడు వినిపించేది */
  speak?: string;
  choices: Choice[];
  answer: string;
  /** సరైన జవాబు తర్వాత వినిపించేది */
  say?: string;
};

export const LEVELS = 5;
export const PER_LEVEL = 10;
export const PASS = 7;

export const GAME_INFO: Record<GameId, { title: string; intro: string; levels: string[] }> = {
  pictures: {
    title: "బొమ్మలతో ఆట",
    intro: "బొమ్మ చూసి పదం, పదం విని బొమ్మ",
    levels: ["బొమ్మ → 2 పదాలు", "బొమ్మ → 3 పదాలు", "బొమ్మ → 4 పదాలు", "పదం చదివి → బొమ్మ", "పదం విని → బొమ్మ"],
  },
  letters: {
    title: "అక్షరాలతో ఆట",
    intro: "అక్షరం విని సరైనది నొక్కండి",
    levels: ["అచ్చులు (3)", "అచ్చులు (4)", "హల్లులు (3)", "హల్లులు (4)", "గుణింతాలు"],
  },
  numbers: {
    title: "అంకెలతో ఆట",
    intro: "లెక్కపెట్టండి, తెలుగు అంకెలు నేర్చుకోండి",
    levels: ["లెక్కపెట్టండి 1–5", "లెక్కపెట్టండి 1–10", "1 → ౧ (1–20)", "విని అంకె (1–50)", "అంకె → మాట (1–100)"],
  },
  cycle: {
    title: "సైకిల్ ఆట",
    intro: "తొక్కుతూ తొక్కుతూ — అక్షరాలు, అంకెలు కలిపి సాధన",
    levels: ["సులభం", "కొంచెం వేగం", "మిశ్రమం", "వేగం పెరిగింది", "పూర్తి ప్రయాణం"],
  },
};

const rnd = (n: number) => Math.floor(Math.random() * n);
export function shuffle<T>(a: T[]): T[] {
  const b = [...a];
  for (let i = b.length - 1; i > 0; i--) {
    const j = rnd(i + 1);
    [b[i], b[j]] = [b[j], b[i]];
  }
  return b;
}
/** జవాబు + (count-1) వేరేవి, కలిపి */
function pick<T>(pool: T[], answer: T, count: number): T[] {
  const others = shuffle(pool.filter((x) => x !== answer)).slice(0, count - 1);
  return shuffle([answer, ...others]);
}

/* ── బొమ్మలతో ── */
export function picturesQuestion(level: number, words: { word: string; image: string }[]): Question {
  const target = words[rnd(words.length)];
  if (level <= 3) {
    const n = level + 1;
    const opts = pick(words.map((w) => w.word), target.word, n);
    return { image: target.image, ask: "ఈ బొమ్మ ఏమిటి?", choices: opts.map((w) => ({ key: w, text: w })), answer: target.word, say: target.word };
  }
  const opts = pick(words, target, level === 4 ? 3 : 4);
  return {
    big: level === 4 ? target.word : undefined,
    ask: level === 4 ? "ఈ పదం బొమ్మ ఏది?" : "విన్న పదం బొమ్మ ఏది?",
    speak: level === 5 ? target.word : undefined,
    choices: opts.map((w) => ({ key: w.word, image: w.image })),
    answer: target.word,
    say: target.word,
  };
}

/* ── అక్షరాలతో ── */
export function lettersQuestion(level: number): Question {
  let pool: string[];
  if (level <= 2) pool = GUNINTA_SWARALU;
  else if (level <= 4) pool = GUNINTA_VYANJANALU;
  else {
    const v = GUNINTA_VYANJANALU[rnd(GUNINTA_VYANJANALU.length)];
    // ఒకే హల్లు గుణింతాలు — పోలిక కష్టం, అదే ఆట
    pool = GUNINTA_MARKS.slice(0, 14).map((m) => v + m);
  }
  const answer = pool[rnd(pool.length)];
  const n = level === 1 || level === 3 ? 3 : 4;
  return { ask: "విన్న అక్షరం ఏది?", speak: answer, choices: pick(pool, answer, n).map((l) => ({ key: l, text: l })), answer, say: answer };
}

/* ── అంకెలతో ── */
export function numbersQuestion(level: number, countImage: string): Question {
  const range = [5, 10, 20, 50, 100][level - 1];
  const n = 1 + rnd(range);
  const nearby = (count: number) => {
    const pool = Array.from({ length: range }, (_, i) => i + 1);
    return pick(pool, n, count);
  };
  if (level <= 2)
    return {
      image: countImage,
      repeat: n,
      ask: "ఎన్ని బొమ్మలు ఉన్నాయి?",
      choices: nearby(level === 1 ? 3 : 4).map((x) => ({ key: String(x), text: toTeluguDigits(x) })),
      answer: String(n),
      say: numberToTelugu(n),
    };
  if (level === 3)
    return {
      big: String(n),
      ask: "ఈ అంకె తెలుగులో ఏది?",
      choices: nearby(4).map((x) => ({ key: String(x), text: toTeluguDigits(x) })),
      answer: String(n),
      say: numberToTelugu(n),
    };
  if (level === 4)
    return {
      ask: "విన్న అంకె ఏది?",
      speak: numberToTelugu(n),
      choices: nearby(4).map((x) => ({ key: String(x), text: toTeluguDigits(x) })),
      answer: String(n),
      say: numberToTelugu(n),
    };
  return {
    big: toTeluguDigits(n),
    ask: "ఈ అంకెను ఎలా చదువుతాం?",
    choices: nearby(3).map((x) => ({ key: String(x), text: numberToTelugu(x) })),
    answer: String(n),
    say: numberToTelugu(n),
  };
}

/* ── సైకిల్ ఆట: ప్రతి సరైన జవాబు ఒక తొక్కు — అక్షరాలు, అంకెలు కలిపి ── */
export function cycleQuestion(level: number, countImage: string): Question {
  return rnd(2) === 0 ? lettersQuestion(level) : numbersQuestion(level, countImage);
}

export function starsFor(score: number): number {
  return score >= PER_LEVEL ? 3 : score >= 8 ? 2 : score >= PASS ? 1 : 0;
}

/* ── ప్రగతి: ఈ పరికరంలో (localStorage); ప్రవేశించినవారికి ఖాతాలో కూడా (lib/progressSync) ── */
export type Progress = Record<GameId, Record<number, number>>; // స్థాయి → నక్షత్రాలు
const KEY = "rb-kids-games-v1";
export const GAMES_CHANGED = "ratnalabala:games-changed";

/** ఖాతా నుంచి కలిపిన ప్రగతి — పరికరంలో పెట్టి, తెరిచి ఉన్న ఆటల తెరకు చెప్పడం */
export function replaceProgress(p: Partial<Progress>) {
  const merged = { ...loadProgress(), ...p } as Progress;
  try {
    localStorage.setItem(KEY, JSON.stringify(merged));
  } catch {
    /* ignore */
  }
  window.dispatchEvent(new CustomEvent(GAMES_CHANGED, { detail: { fromAccount: true } }));
}

export function loadProgress(): Progress {
  const empty: Progress = { pictures: {}, letters: {}, numbers: {}, cycle: {} };
  try {
    const p = JSON.parse(localStorage.getItem(KEY) || "{}");
    return { ...empty, ...p };
  } catch {
    return empty;
  }
}

export function saveStars(game: GameId, level: number, stars: number): Progress {
  const p = loadProgress();
  p[game][level] = Math.max(p[game][level] ?? 0, stars);
  try {
    localStorage.setItem(KEY, JSON.stringify(p));
  } catch {
    /* ignore */
  }
  if (typeof window !== "undefined") window.dispatchEvent(new CustomEvent(GAMES_CHANGED, { detail: { fromAccount: false } }));
  return p;
}

/** తెరిచి ఉన్న స్థాయి: ముందటి స్థాయిలో కనీసం 1 నక్షత్రం */
export const unlocked = (p: Progress, game: GameId, level: number) => level === 1 || (p[game][level - 1] ?? 0) > 0;
