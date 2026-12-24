/* ═══════════════════════════════════════════════════════════════
   ఆంగ్ల కీబోర్డుతో టైప్ చేస్తే (లేదా ఆంగ్లంలో మాట్లాడితే) కూడా వెతుకులాట పనిచేయాలని —
   ఈ ఫైల్ ప్రశ్నను తెలుగులోకి తీసుకువస్తుంది, రెండు రకాలుగా:

     1) తెలిసిన ఆంగ్ల పదాల తెలుగు అనువాదం (ENGLISH_KEYWORDS — సైట్‌లో వాడే పదాలు)
     2) రోమన్ అక్షరాల ఫొనెటిక్ లిప్యంతరీకరణ (romanToTelugu — "aakali" → "ఆకలి")

   ఇది కేవలం వెతుకులాట కోసమే (lib/ask/core.ts కు ఇచ్చే ప్రశ్నను విస్తరిస్తుంది);
   సైట్‌లోని అసలు పద్యం/కథ/సామెత పాఠాన్ని ఎక్కడా మార్చదు, చూపదు.
   ఖచ్చితత్వం హామీ లేదు — ముఖ్యంగా దీర్ఘ అచ్చులు (e/ee, o/oo) కొన్నిసార్లు తేడా రావచ్చు;
   అప్పుడు దొరకని మాటలు ENGLISH_KEYWORDS లో చేరిస్తే ఖచ్చితంగా దొరుకుతాయి.
   ఈ ఫైల్‌కు imports లేవు: node లో నేరుగా test చేయవచ్చు.
   ═══════════════════════════════════════════════════════════════ */

export function hasTelugu(s: string): boolean {
  return /[\u0C00-\u0C7F]/.test(s);
}

/** సాధారణంగా వెతికే ఆంగ్ల పదాలు → సైట్‌లో వాడే తెలుగు పదాలు (అవసరమైతే ఇంకా చేర్చవచ్చు) */
export const ENGLISH_KEYWORDS: Record<string, string> = {
  alphabet: "అక్షరాలు", alphabets: "అక్షరాలు", letters: "అక్షరాలు", letter: "అక్షరం",
  grammar: "వ్యాకరణం",
  poem: "పద్యం", poems: "పద్యం", poetry: "పద్యం",
  story: "కథ", stories: "కథ",
  proverb: "సామెత", proverbs: "సామెత", saying: "సామెత", sayings: "సామెత",
  study: "చదువు", reading: "చదువు", book: "పుస్తకం", books: "పుస్తకం",
  art: "కళలు", arts: "కళలు",
  calendar: "పంచాంగం", panchangam: "పంచాంగం",
  game: "ఆటలు", games: "ఆటలు", play: "ఆటలు",
  lesson: "పాఠం", today: "ఈ రోజు పాఠం",
  poet: "కవి", poets: "కవులు",
  video: "వీడియో", videos: "వీడియోలు", help: "సహాయం",
  everything: "జ్ఞానమాల", browse: "జ్ఞానమాల",
  hunger: "ఆకలి", hungry: "ఆకలి",
  friend: "స్నేహితుడు", friendship: "స్నేహం",
  cow: "ఆవు",
  moon: "చంద్రుడు", sun: "సూర్యుడు", rain: "వర్షం",
  mother: "అమ్మ", father: "నాన్న", teacher: "గురువు", guru: "గురువు",
  god: "దేవుడు", festival: "పండుగ", wisdom: "జ్ఞానం",
  king: "రాజు", fox: "నక్క", crow: "కాకి", elephant: "ఏనుగు", lion: "సింహం",
  water: "నీరు", tree: "చెట్టు", village: "ఊరు", school: "బడి",
  home: "ఇల్లు", house: "ఇల్లు",
};

const INDEP: [string, string][] = [
  ["au", "ఔ"], ["ai", "ఐ"], ["aa", "ఆ"], ["ee", "ఏ"], ["ii", "ఈ"], ["oo", "ఓ"], ["uu", "ఊ"],
  ["a", "అ"], ["i", "ఇ"], ["u", "ఉ"], ["e", "ఎ"], ["o", "ఒ"],
];
const MATRA: [string, string][] = [
  ["au", "ౌ"], ["ai", "ై"], ["aa", "ా"], ["ee", "ే"], ["ii", "ీ"], ["oo", "ో"], ["uu", "ూ"],
  ["a", ""], ["i", "ి"], ["u", "ు"], ["e", "ె"], ["o", "ొ"],
];
const CONS: [string, string][] = [
  ["ksh", "క్ష"], ["chh", "ఛ"], ["shh", "ష"],
  ["gn", "జ్ఞ"], ["kh", "ఖ"], ["gh", "ఘ"], ["ch", "చ"], ["jh", "ఝ"],
  /* గమనిక: "ng"/"ny" ని ఇక్కడ ఙ/ఞ గా పెట్టలేదు — ఇవి ఆధునిక తెలుగులో చాలా అరుదు;
     "panchangam", "punyam" లాంటి మాటల్లో ఇవి సాధారణంగా అనుస్వారం+హల్లు (ంగ/న్య) గానే ఉంటాయి,
     కింద n/g, n/y విడి అక్షరాలుగా ఆటోమేటిక్‌గా దాన్నే చేస్తాయి */
  ["th", "థ"], ["dh", "ధ"], ["ph", "ఫ"], ["bh", "భ"], ["sh", "శ"],
  ["k", "క"], ["g", "గ"], ["c", "చ"], ["j", "జ"], ["t", "త"], ["d", "ద"], ["n", "న"], ["p", "ప"], ["b", "బ"],
  ["f", "ఫ"], ["m", "మ"], ["y", "య"], ["r", "ర"], ["l", "ల"], ["v", "వ"], ["w", "వ"], ["s", "స"], ["h", "హ"],
  ["x", "క్ష"], ["z", "జ"], ["q", "క"],
];
const CONS_BASE: Record<string, string> = Object.fromEntries(CONS);
const INDEP_BASE: Record<string, string> = Object.fromEntries(INDEP);
const MATRA_BASE: Record<string, string> = Object.fromEntries(MATRA);
// "m"/"n" తరువాత అచ్చు లేకపోతే — ఆ హల్లును విడిగా కాకుండా అనుస్వారం (ం) గా రాస్తాం
// ("sneham" → "స్నేహం", విడి "న్/మ్" కాదు): ఇదే తెలుగులో మామూలు పద్ధతి.
const NASAL = new Set(["m", "n"]);

type Tok = { v?: string; c?: string };

function lex(word: string): Tok[] {
  const toks: Tok[] = [];
  let i = 0;
  while (i < word.length) {
    const rest = word.slice(i);
    const c = CONS.find(([k]) => rest.startsWith(k));
    if (c) { toks.push({ c: c[0] }); i += c[0].length; continue; }
    const v = INDEP.find(([k]) => rest.startsWith(k));
    if (v) { toks.push({ v: v[0] }); i += v[0].length; continue; }
    i += 1; // a-z తప్ప మరేమీ ఇక్కడికి రాదు — భద్రత కోసం మాత్రమే
  }
  return toks;
}

function render(toks: Tok[]): string {
  let out = "";
  let pending: string[] = [];
  const emitWithVowel = (matra: string) => {
    for (let k = 0; k < pending.length - 1; k++) out += CONS_BASE[pending[k]] + "్";
    out += CONS_BASE[pending[pending.length - 1]] + matra;
    pending = [];
  };
  const emitBare = () => {
    for (const k of pending) out += CONS_BASE[k] + "్";
    pending = [];
  };
  for (let i = 0; i < toks.length; i++) {
    const t = toks[i];
    if (t.v !== undefined) {
      if (pending.length) emitWithVowel(MATRA_BASE[t.v]);
      else out += INDEP_BASE[t.v];
    } else if (t.c !== undefined) {
      const nextIsVowel = toks[i + 1]?.v !== undefined;
      if (NASAL.has(t.c) && pending.length === 0 && !nextIsVowel) out += "ం";
      else pending.push(t.c);
    }
  }
  if (pending.length) emitBare();
  return out;
}

/** రోమన్ అక్షరాల పదాన్ని (ఫొనెటిక్‌గా) తెలుగు లిపిలోకి మారుస్తుంది — సుమారుగానే, ఖచ్చితం కాదు */
export function romanToTelugu(s: string): string {
  return s.replace(/[a-zA-Z]+/g, (word) => render(lex(word.toLowerCase())) || word);
}

/**
 * టైప్ చేసిన (లేదా మాట్లాడిన) ప్రశ్నను వెతుకుటకు సిద్ధం చేస్తుంది: ఇప్పటికే తెలుగులో
 * ఉంటే మార్పు లేదు; లేకపోతే — తెలిసిన ఆంగ్ల పదాల తెలుగు అనువాదం + ఫొనెటిక్ లిప్యంతరీకరణ,
 * రెండూ అసలు ప్రశ్నకు జోడించి ఇస్తుంది. lib/ask/core.ts ఏదో ఒక రూపం సరిపోయినా
 * పద్యం/కథ/సామెత దొరికేలా సొంతంగా పోలుస్తుంది — ఇది కేవలం ప్రశ్నను విస్తరిస్తుంది.
 */
export function expandQuery(q: string): string {
  const text = q.trim();
  if (!text || hasTelugu(text)) return q;
  const dict = text.toLowerCase().split(/\s+/).map((w) => ENGLISH_KEYWORDS[w]).filter(Boolean).join(" ");
  const roman = romanToTelugu(text);
  return [text, dict, roman].filter(Boolean).join(" ");
}
