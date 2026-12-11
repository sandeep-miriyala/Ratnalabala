/* తెలుగు అంకెలు, అంకెల పేర్లు — అంకెలమాల, అంకెల ఆట.
   toTeluguDigits(125)        → "౧౨౫"
   numberToTelugu(125)        → "నూట ఇరవై ఐదు"
   parseNumber("౧౨౫") / ("1,25,000") → 125 / 125000
   99,99,99,999 వరకు (కోట్లు). */

export const TE_DIGITS = ["౦", "౧", "౨", "౩", "౪", "౫", "౬", "౭", "౮", "౯"];

const UNITS = ["సున్నా", "ఒకటి", "రెండు", "మూడు", "నాలుగు", "ఐదు", "ఆరు", "ఏడు", "ఎనిమిది", "తొమ్మిది"];
const TEENS = ["పది", "పదకొండు", "పన్నెండు", "పదమూడు", "పద్నాలుగు", "పదిహేను", "పదహారు", "పదిహేడు", "పద్దెనిమిది", "పందొమ్మిది"];
const TENS = ["", "", "ఇరవై", "ముప్పై", "నలభై", "యాభై", "అరవై", "డెబ్బై", "ఎనభై", "తొంభై"];

export const MAX_NUMBER = 99_99_99_999;

export function toTeluguDigits(n: number | string): string {
  return String(n).replace(/\d/g, (d) => TE_DIGITS[Number(d)]);
}

/** భారతీయ పద్ధతిలో కామాలు: 1,25,000 */
export function indianGrouping(n: number): string {
  const s = String(Math.trunc(Math.abs(n)));
  if (s.length <= 3) return s;
  const last3 = s.slice(-3);
  const rest = s.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ",");
  return `${rest},${last3}`;
}

/** "౧౨౫", "1,25,000", " 42 " → సంఖ్య; తప్పైతే null */
export function parseNumber(input: string): number | null {
  const western = input.replace(/[౦-౯]/g, (c) => String(TE_DIGITS.indexOf(c))).replace(/[,\s]/g, "");
  if (!/^\d{1,10}$/.test(western)) return null;
  const n = Number(western);
  return n <= MAX_NUMBER ? n : null;
}

function below100(n: number): string {
  if (n < 10) return UNITS[n];
  if (n < 20) return TEENS[n - 10];
  const t = Math.floor(n / 10);
  const u = n % 10;
  return u ? `${TENS[t]} ${UNITS[u]}` : TENS[t];
}

function below1000(n: number): string {
  if (n < 100) return below100(n);
  const h = Math.floor(n / 100);
  const r = n % 100;
  if (h === 1) return r ? `నూట ${below100(r)}` : "వంద";
  return r ? `${UNITS[h]} వందల ${below100(r)}` : `${UNITS[h]} వందలు`;
}

/** ఒక పెద్ద భాగం (వేలు, లక్షలు, కోట్లు) — ఒకటి అయితే ప్రత్యేక రూపం */
function part(count: number, rest: number, one: string, oneJoin: string, many: string, manyJoin: string, restWords: string): string {
  if (count === 1) return rest ? `${oneJoin} ${restWords}` : one;
  const c = numberToTelugu(count);
  return rest ? `${c} ${manyJoin} ${restWords}` : `${c} ${many}`;
}

export function numberToTelugu(n: number): string {
  n = Math.trunc(n);
  if (n < 0) return `మైనస్ ${numberToTelugu(-n)}`;
  if (n < 1000) return below1000(n);
  if (n < 1_00_000) {
    const t = Math.floor(n / 1000);
    const r = n % 1000;
    return part(t, r, "వెయ్యి", "వెయ్యి", "వేలు", "వేల", r ? below1000(r) : "");
  }
  if (n < 1_00_00_000) {
    const l = Math.floor(n / 1_00_000);
    const r = n % 1_00_000;
    return part(l, r, "లక్ష", "లక్షా", "లక్షలు", "లక్షల", r ? numberToTelugu(r) : "");
  }
  const c = Math.floor(n / 1_00_00_000);
  const r = n % 1_00_00_000;
  return part(c, r, "కోటి", "కోటీ", "కోట్లు", "కోట్ల", r ? numberToTelugu(r) : "");
}
