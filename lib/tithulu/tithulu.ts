// మన తిథులు: పుట్టినరోజు, పెళ్ళిరోజు, పెద్దల స్మరణ, ఇతర శుభదినాలు — తెలుగు తిథి ప్రకారం
// ప్రతి సంవత్సరం ఏ తేదీకి వస్తుందో. ఏ సంవత్సరానికైనా (మాసం లెక్క ఇప్పుడు ఏ కాలానికైనా సరిగ్గా వస్తుంది).
//
// రెండు నియమాలు:
//  • ఉదయ తిథి (జన్మ, వివాహ, ఇతర): ఆ తిథి సూర్యోదయ సమయంలో ఉన్న రోజు. రెండు సూర్యోదయాల్లో ఉంటే
//    మొదటి రోజు. ఏ సూర్యోదయాన్నీ తాకకపోతే (క్షయం) ఆ తిథి నడిచిన రోజు, గుర్తుతో.
//  • అపరాహ్ణ తిథి (పెద్దల స్మరణ): పగటిని 5 భాగాలు చేస్తే 4వ భాగంలో ఆ తిథి ఉన్న రోజు; రెండు రోజులూ
//    ఉంటే ఎక్కువ సేపు ఉన్న రోజు.
// రెండిట్లోనూ అధిక మాసంలో కాదు, నిజ మాసంలోనే. లెక్కలన్నీ ఈ పరికరంలోనే.
import { calcForDate, tithiAtTime } from "./panchang";

export const MASAS = ["చైత్ర", "వైశాఖ", "జ్యేష్ఠ", "ఆషాఢ", "శ్రావణ", "భాద్రపద", "ఆశ్వయుజ", "కార్తీక", "మార్గశిర", "పుష్య", "మాఘ", "ఫాల్గుణ"];
export const TITHIS_15 = ["పాడ్యమి", "విదియ", "తదియ", "చవితి", "పంచమి", "షష్ఠి", "సప్తమి", "అష్టమి", "నవమి", "దశమి", "ఏకాదశి", "ద్వాదశి", "త్రయోదశి", "చతుర్దశి"];
export const PAKSHAS = ["శుక్ల", "కృష్ణ"] as const;

/** 15వ తిథి పేరు పక్షాన్ని బట్టి */
export const tithiName = (paksha: number, t: number) =>
  t < 14 ? TITHIS_15[t] : paksha === 0 ? "పౌర్ణమి" : "అమావాస్య";

export type TithiKind = "janma" | "vivaha" | "smarana" | "itara";

export const KINDS: Record<TithiKind, {
  label: string; short: string; icon: string; rule: "udaya" | "aparahna";
  whoHint: string; fromDate: string; title: (name: string) => string;
}> = {
  janma: {
    label: "జన్మ తిథి (పుట్టినరోజు)", short: "జన్మ తిథి", icon: "🎂", rule: "udaya",
    whoHint: "ఉదా: అమ్మ, చిన్నూ", fromDate: "పుట్టిన తేదీ", title: (n) => `${n} జన్మ తిథి`,
  },
  vivaha: {
    label: "వివాహ తిథి (పెళ్ళిరోజు)", short: "వివాహ తిథి", icon: "💐", rule: "udaya",
    whoHint: "ఉదా: అమ్మా నాన్న", fromDate: "పెళ్ళి తేదీ", title: (n) => `${n} వివాహ తిథి`,
  },
  smarana: {
    label: "పెద్దల స్మరణ తిథి", short: "స్మరణ తిథి", icon: "🪔", rule: "aparahna",
    whoHint: "ఉదా: తాతగారు", fromDate: "తేదీ", title: (n) => `${n} స్మరణ తిథి`,
  },
  itara: {
    label: "ఇతర శుభదినం", short: "శుభదినం", icon: "🌼", rule: "udaya",
    whoHint: "ఉదా: గృహప్రవేశం", fromDate: "తేదీ", title: (n) => `${n} తిథి`,
  },
};
export const KIND_ORDER: TithiKind[] = ["janma", "vivaha", "smarana", "itara"];

export type Loc = { lat: number; lng: number; city?: string } | null;

export type TithiEntry = {
  id: string;
  name: string;
  /** పాత జాబితాల్లో ఉండదు: అప్పుడు పెద్దల స్మరణ */
  kind?: TithiKind;
  masa: number;   // 0 = చైత్ర
  paksha: number; // 0 = శుక్ల, 1 = కృష్ణ
  tithi: number;  // 0–14 (14 = పౌర్ణమి / అమావాస్య)
};

export type TithiDate = {
  year: number;
  date: Date | null;
  note?: string; // ఉదా: తిథి క్షయం
};

export const kindOf = (e: Pick<TithiEntry, "kind">): TithiKind => e.kind ?? "smarana";

/** తిథి సూచిక 0–29 (calcForDate / tithiAtTime లాగే) */
const tIdxOf = (e: Pick<TithiEntry, "paksha" | "tithi">) => e.paksha * 15 + e.tithi;

/** మాసం label ("అధిక జ్యేష్ఠ", "నిజ జ్యేష్ఠ", "కార్తీక") → సూచిక, అధికమా */
function parseMasa(label: string): { idx: number; adhika: boolean } {
  const adhika = label.startsWith("అధిక");
  const idx = MASAS.findIndex((m) => label.includes(m));
  return { idx, adhika };
}

const atHour = (d: Date, h: number) =>
  new Date(d.getFullYear(), d.getMonth(), d.getDate(), Math.floor(h), Math.round((h % 1) * 60), 0);
const dayKey = (d: Date) => d.getFullYear() * 10000 + d.getMonth() * 100 + d.getDate();
const plusDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);

/** ఒక్కో రోజుకి ఒకేసారి: సూర్యోదయ తిథి, మాసం (సూర్యోదయం ఆ స్థలానిదే) */
function sunriseInfo(cache: Map<number, { t: number; masa: string; srH: number; ssH: number }>, d: Date, loc: Loc) {
  const k = dayKey(d);
  const hit = cache.get(k);
  if (hit) return hit;
  const p = calcForDate(d, loc?.lat, loc?.lng) as { srH: number; ssH: number; masa: string };
  const v = { t: tithiAtTime(atHour(d, p.srH)).tIdx, masa: p.masa, srH: p.srH, ssH: p.ssH };
  cache.set(k, v);
  return v;
}

/** కాలాన్ని (ఉదా: 2026–2035) వరుస సంఘటనలుగా: ఒక్కో ఏడాది తిథి ఒకటి (పుష్య / మార్గశిర కొన్నిసార్లు ఒకే calendar ఏడాదిలో రెండుసార్లు) */
function groupHits<T extends { date: Date }>(hits: T[]): T[][] {
  const groups: T[][] = [];
  let last = -Infinity;
  for (const h of hits) {
    if (h.date.getTime() - last > 3 * 864e5) groups.push([]);
    groups[groups.length - 1].push(h);
    last = h.date.getTime();
  }
  return groups;
}

/** ఉదయ తిథి నియమం */
function udayaDates(e: TithiEntry, fromYear: number, toYear: number, loc: Loc): TithiDate[] {
  const T = tIdxOf(e);
  const prevT = (T + 29) % 30;
  const nextT = (T + 1) % 30;
  const cache = new Map<number, { t: number; masa: string; srH: number; ssH: number }>();
  type Hit = { date: Date; kshaya: boolean };
  const hits: Hit[] = [];

  for (let d = new Date(fromYear, 0, 1); d.getFullYear() <= toYear; d = plusDays(d, 1)) {
    // చౌక వడపోత: ఉదయం 6 కి ఆ తిథి గానీ దాని పక్క తిథులు గానీ లేకపోతే వదిలేయి
    const t6 = tithiAtTime(atHour(d, 6)).tIdx;
    if (t6 !== T && t6 !== prevT && t6 !== nextT) continue;
    const today = sunriseInfo(cache, d, loc);
    const m = parseMasa(today.masa);
    if (m.idx !== e.masa || m.adhika) continue;
    if (today.t === T) {
      hits.push({ date: d, kshaya: false });
    } else if (today.t === prevT) {
      // ఈ రోజు సూర్యోదయం ముందు తిథి, రేపు సూర్యోదయం తర్వాతి తిథి → T ఈ రోజే మొదలై ముగిసింది (క్షయం)
      const tomorrow = sunriseInfo(cache, plusDays(d, 1), loc);
      if (tomorrow.t === nextT) hits.push({ date: d, kshaya: true });
    }
  }

  return groupHits(hits).map((g) => {
    const udaya = g.filter((h) => !h.kshaya);
    if (udaya.length) return { year: udaya[0].date.getFullYear(), date: udaya[0].date };
    return {
      year: g[0].date.getFullYear(),
      date: g[0].date,
      note: "ఈ ఏడాది ఈ తిథి ఏ సూర్యోదయాన్నీ తాకలేదు (క్షయం) — అది నడిచిన రోజు చూపించాను",
    };
  });
}

/** అపరాహ్ణ తిథి నియమం (పెద్దల స్మరణ) */
function aparahnaDates(e: TithiEntry, fromYear: number, toYear: number, loc: Loc): TithiDate[] {
  const T = tIdxOf(e);
  type Hit = { date: Date; share: number };
  const hits: Hit[] = [];

  for (let d = new Date(fromYear, 0, 1); d.getFullYear() <= toYear; d = plusDays(d, 1)) {
    // చౌక వడపోత: మధ్యాహ్నం 12 నుంచి సా 5 లోపు ఎప్పుడైనా ఆ తిథి ఉందా
    if (![12, 13.5, 15, 16.5].some((h) => tithiAtTime(atHour(d, h)).tIdx === T)) continue;
    const p = calcForDate(d, loc?.lat, loc?.lng) as { srH: number; ssH: number; masa: string };
    const m = parseMasa(p.masa);
    if (m.idx !== e.masa || m.adhika) continue;
    const day = p.ssH - p.srH;
    const a = p.srH + (3 / 5) * day;
    const b = p.srH + (4 / 5) * day;
    const N = 12;
    let hit = 0;
    for (let i = 0; i <= N; i++) if (tithiAtTime(atHour(d, a + ((b - a) * i) / N)).tIdx === T) hit++;
    hits.push({ date: d, share: hit / (N + 1) });
  }

  return groupHits(hits).map((g) => {
    const withShare = g.filter((h) => h.share > 0);
    if (withShare.length) {
      // ఎక్కువ అపరాహ్ణ భాగం; సమానమైతే ముందు రోజు
      withShare.sort((x, y) => y.share - x.share || x.date.getTime() - y.date.getTime());
      return { year: withShare[0].date.getFullYear(), date: withShare[0].date };
    }
    return {
      year: g[0].date.getFullYear(),
      date: g[0].date,
      note: "ఈ ఏడాది తిథి అపరాహ్ణంలో రాదు (క్షయం) — పురోహితుని సంప్రదించండి",
    };
  });
}

/** ఒక కాలంలో (fromYear నుంచి toYear వరకు, రెండూ కలిపి) ఆ తిథి వచ్చే తేదీలు */
export function tithiDates(e: TithiEntry, fromYear: number, toYear: number, loc: Loc): TithiDate[] {
  return KINDS[kindOf(e)].rule === "aparahna"
    ? aparahnaDates(e, fromYear, toYear, loc)
    : udayaDates(e, fromYear, toYear, loc);
}

/**
 * ఒక తేదీ (+ తెలిస్తే సమయం) నుంచి మాసం, పక్షం, తిథి.
 * సమయం తెలియకపోతే: జన్మ / వివాహ / ఇతర → సూర్యోదయ తిథి; పెద్దల స్మరణ → మధ్యాహ్నం 12 తిథి.
 */
export function tithiFromDate(
  date: Date, hour: number | null, loc: Loc, kind: TithiKind,
): Omit<TithiEntry, "id" | "name" | "kind"> & { adhika: boolean } {
  const p = calcForDate(date, loc?.lat, loc?.lng) as { masa: string; srH: number };
  const h = hour ?? (KINDS[kind].rule === "udaya" ? p.srH : 12);
  const t = tithiAtTime(atHour(date, h)).tIdx;
  // మాసం పేరు మధ్యాహ్నం 12 గంటలది. ఆ సమయానికీ ఈ క్షణానికీ మధ్య అమావాస్య ముగిస్తే
  // (ఉదా: సూర్యోదయం అమావాస్య, మధ్యాహ్నం పాడ్యమి) ముందు / తర్వాతి రోజు మాసం సరైనది.
  const tNoon = tithiAtTime(atHour(date, 12)).tIdx;
  const shift = h < 12 && t >= 15 && tNoon < 15 ? -1 : h > 12 && t < 15 && tNoon >= 15 ? 1 : 0;
  const masaDay = shift ? new Date(date.getFullYear(), date.getMonth(), date.getDate() + shift) : date;
  const m = parseMasa(shift ? (calcForDate(masaDay, loc?.lat, loc?.lng) as { masa: string }).masa : p.masa);
  return { masa: Math.max(0, m.idx), paksha: t < 15 ? 0 : 1, tithi: t % 15, adhika: m.adhika };
}

/** సూర్యోదయం ఊరిని బట్టి మారుతుంది — ముఖ్యమైన ఊర్లు */
export const CITIES: { city: string; lat: number; lng: number }[] = [
  { city: "హైదరాబాద్", lat: 17.385, lng: 78.486 },
  { city: "విజయవాడ", lat: 16.506, lng: 80.648 },
  { city: "విశాఖపట్నం", lat: 17.686, lng: 83.218 },
  { city: "తిరుపతి", lat: 13.628, lng: 79.419 },
  { city: "వరంగల్", lat: 17.968, lng: 79.594 },
  { city: "రాజమహేంద్రవరం", lat: 17.0, lng: 81.804 },
  { city: "నెల్లూరు", lat: 14.443, lng: 79.986 },
  { city: "కర్నూలు", lat: 15.828, lng: 78.037 },
  { city: "బెంగళూరు", lat: 12.972, lng: 77.594 },
  { city: "చెన్నై", lat: 13.083, lng: 80.271 },
  { city: "ముంబై", lat: 19.076, lng: 72.878 },
  { city: "ఢిల్లీ", lat: 28.614, lng: 77.209 },
];
const LOC_KEY = "rb-tithulu-loc";

/** రెండు చోట్ల మధ్య దూరం (కి.మీ.) */
function km(aLat: number, aLng: number, bLat: number, bLng: number) {
  const r = Math.PI / 180;
  const h = Math.sin(((bLat - aLat) * r) / 2) ** 2 + Math.cos(aLat * r) * Math.cos(bLat * r) * Math.sin(((bLng - aLng) * r) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h));
}

/** "మీ ప్రదేశం (విజయవాడ దగ్గర)" — ఇంటర్నెట్ / బయటి సేవ లేకుండా, జాబితాలోని దగ్గరి ఊరు */
export function placeName(lat: number, lng: number): string {
  let best = CITIES[0];
  let d = Infinity;
  for (const c of CITIES) {
    const x = km(lat, lng, c.lat, c.lng);
    if (x < d) [best, d] = [c, x];
  }
  return d <= 150 ? `మీ ప్రదేశం (${best.city} దగ్గర)` : "మీ ప్రదేశం";
}

export type LocateError = "denied" | "unavailable" | "insecure";

/**
 * ఫోన్ / కంప్యూటర్ ప్రదేశం. ఒకసారి దొరకకపోతే (timeout) పాత ప్రదేశంతో మళ్ళీ ఒకసారి.
 * ప్రదేశం ఈ పరికరంలోనే ఉంటుంది — ఎక్కడికీ పంపము.
 */
export function locateMe(): Promise<{ lat: number; lng: number; city: string }> {
  return new Promise((resolve, reject) => {
    if (typeof window === "undefined" || !window.isSecureContext) return reject("insecure" as LocateError);
    if (!("geolocation" in navigator)) return reject("unavailable" as LocateError);
    const ok = (p: GeolocationPosition) => {
      const lat = Math.round(p.coords.latitude * 1000) / 1000;
      const lng = Math.round(p.coords.longitude * 1000) / 1000;
      resolve({ lat, lng, city: placeName(lat, lng) });
    };
    navigator.geolocation.getCurrentPosition(ok, (e) => {
      if (e.code === e.PERMISSION_DENIED) return reject("denied" as LocateError);
      // దొరకలేదు / సమయం మించింది: GPS లేకుండా (Wi-Fi, mobile tower) ఇంకోసారి
      navigator.geolocation.getCurrentPosition(ok, (e2) => reject((e2.code === e2.PERMISSION_DENIED ? "denied" : "unavailable") as LocateError), {
        enableHighAccuracy: false,
        timeout: 20000,
        maximumAge: Infinity,
      });
    }, { enableHighAccuracy: true, timeout: 12000, maximumAge: 10 * 60_000 });
  });
}
export function saveLocation(l: Loc) {
  try {
    if (l) localStorage.setItem(LOC_KEY, JSON.stringify(l));
    else localStorage.removeItem(LOC_KEY);
  } catch {}
}

/** ఎంచుకున్న ఊరు — లేకపోతే హైదరాబాద్ */
export function savedLocation(): Loc {
  try {
    const v = JSON.parse(localStorage.getItem(LOC_KEY) || "null");
    if (v && typeof v.lat === "number" && typeof v.lng === "number") return v;
  } catch {}
  return null;
}

export const KEY = "rb-tithulu-v1";
export function loadEntries(): TithiEntry[] {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || "[]");
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}
export function saveEntries(list: TithiEntry[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(list));
  } catch {}
}
