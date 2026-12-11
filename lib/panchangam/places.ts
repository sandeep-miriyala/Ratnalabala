// ─────────────────────────────────────────────────────────────────────────────
// పంచాంగం ఊర్లు — భారత్ + విదేశాల్లో తెలుగువారు ఎక్కువగా ఉండే నగరాలు, ఫోన్ time zone నుంచి ఊహ.
//
// ఎందుకు: engine (lib/panchangam/engine.ts, వాజసనేయీ నుంచి అదే code) సూర్యోదయాన్ని ఫోన్ గడియారంలో
// లెక్కిస్తుంది. ప్రదేశం ఇవ్వకపోతే ముందు ఎప్పుడూ హైదరాబాద్ తీసుకునేది — అమెరికాలో ఫోన్ అయితే
// హైదరాబాద్ సూర్యోదయం అక్కడి గడియారంలో (అర్ధరాత్రి లాంటి సమయాలు) వచ్చేది.
// ఇప్పుడు: ఫోన్ భారత కాలమానంలో ఉంటే హైదరాబాద్ (ముందులాగే). లేకపోతే అదే time zone లోని నగరం;
// అదీ లేకపోతే ఆ time zone కి సుమారు రేఖాంశం ("మీ ప్రాంతం (సుమారు)"). ఖచ్చితంగా కావాలంటే "నా ప్రదేశం".
// ఇంటర్నెట్ అక్కర్లేదు; ఏదీ ఎక్కడికీ పంపము.
// ─────────────────────────────────────────────────────────────────────────────

export type Place = { city: string; lat: number; lng: number; tz: string };

/** భారత్ (IST) — ముందటి జాబితా అలాగే */
export const INDIA_PLACES: Place[] = [
  { city: "హైదరాబాద్", lat: 17.385, lng: 78.486, tz: "Asia/Kolkata" },
  { city: "విజయవాడ", lat: 16.506, lng: 80.648, tz: "Asia/Kolkata" },
  { city: "విశాఖపట్నం", lat: 17.686, lng: 83.218, tz: "Asia/Kolkata" },
  { city: "తిరుపతి", lat: 13.628, lng: 79.419, tz: "Asia/Kolkata" },
  { city: "వరంగల్", lat: 17.968, lng: 79.594, tz: "Asia/Kolkata" },
  { city: "రాజమహేంద్రవరం", lat: 17.0, lng: 81.804, tz: "Asia/Kolkata" },
  { city: "నెల్లూరు", lat: 14.443, lng: 79.986, tz: "Asia/Kolkata" },
  { city: "కర్నూలు", lat: 15.828, lng: 78.037, tz: "Asia/Kolkata" },
  { city: "బెంగళూరు", lat: 12.972, lng: 77.594, tz: "Asia/Kolkata" },
  { city: "చెన్నై", lat: 13.083, lng: 80.271, tz: "Asia/Kolkata" },
  { city: "ముంబై", lat: 19.076, lng: 72.878, tz: "Asia/Kolkata" },
  { city: "ఢిల్లీ", lat: 28.614, lng: 77.209, tz: "Asia/Kolkata" },
];

/** విదేశాల్లో తెలుగువారు ఎక్కువగా ఉండే నగరాలు */
export const WORLD_PLACES: Place[] = [
  { city: "డాలస్", lat: 32.777, lng: -96.797, tz: "America/Chicago" },
  { city: "హ్యూస్టన్", lat: 29.76, lng: -95.37, tz: "America/Chicago" },
  { city: "ఆస్టిన్", lat: 30.267, lng: -97.743, tz: "America/Chicago" },
  { city: "షికాగో", lat: 41.878, lng: -87.63, tz: "America/Chicago" },
  { city: "న్యూ జెర్సీ", lat: 40.519, lng: -74.412, tz: "America/New_York" },
  { city: "న్యూయార్క్", lat: 40.713, lng: -74.006, tz: "America/New_York" },
  { city: "అట్లాంటా", lat: 33.749, lng: -84.388, tz: "America/New_York" },
  { city: "షార్లెట్", lat: 35.227, lng: -80.843, tz: "America/New_York" },
  { city: "డెట్రాయిట్", lat: 42.331, lng: -83.046, tz: "America/Detroit" },
  { city: "టొరంటో", lat: 43.653, lng: -79.383, tz: "America/Toronto" },
  { city: "ఫీనిక్స్", lat: 33.448, lng: -112.074, tz: "America/Phoenix" },
  { city: "బే ఏరియా (శాన్ హోసే)", lat: 37.338, lng: -121.886, tz: "America/Los_Angeles" },
  { city: "సియాటిల్", lat: 47.606, lng: -122.332, tz: "America/Los_Angeles" },
  { city: "లండన్", lat: 51.507, lng: -0.128, tz: "Europe/London" },
  { city: "ఫ్రాంక్‌ఫర్ట్", lat: 50.11, lng: 8.682, tz: "Europe/Berlin" },
  { city: "దుబాయ్", lat: 25.205, lng: 55.271, tz: "Asia/Dubai" },
  { city: "సింగపూర్", lat: 1.352, lng: 103.82, tz: "Asia/Singapore" },
  { city: "కౌలాలంపూర్", lat: 3.139, lng: 101.687, tz: "Asia/Kuala_Lumpur" },
  { city: "సిడ్నీ", lat: -33.869, lng: 151.209, tz: "Australia/Sydney" },
  { city: "మెల్‌బోర్న్", lat: -37.814, lng: 144.963, tz: "Australia/Melbourne" },
  { city: "ఆక్లాండ్", lat: -36.849, lng: 174.763, tz: "Pacific/Auckland" },
];

export const ALL_PLACES: Place[] = [...INDIA_PLACES, ...WORLD_PLACES];

/** ఫోన్ time zone (ఉదా. "America/Chicago"); తెలియకపోతే "" */
export function deviceTimeZone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || "";
  } catch {
    return "";
  }
}

/** ఒక time zone UTC కంటే ఎన్ని నిమిషాలు ముందు (ఆ తేదీకి; వేసవి సమయం కూడా) */
export function offsetMinutes(tz: string, at = new Date()): number | null {
  try {
    const parts = new Intl.DateTimeFormat("en-US", { timeZone: tz, timeZoneName: "longOffset" }).formatToParts(at);
    const name = parts.find((p) => p.type === "timeZoneName")?.value ?? "";
    if (name === "GMT") return 0;
    const m = /GMT([+-])(\d{2}):?(\d{2})?/.exec(name);
    return m ? (m[1] === "-" ? -1 : 1) * (Number(m[2]) * 60 + Number(m[3] ?? 0)) : null;
  } catch {
    return null;
  }
}

/** ఫోన్ గడియారం భారత కాలమానంలో (UTC+5:30) ఉందా */
export function isIndiaTime(at = new Date()): boolean {
  return -at.getTimezoneOffset() === 330;
}

/** ఫోన్ గడియారం ఉన్న time zone లోని నగరాలు (వాటి సమయాలు ఫోన్ గడియారంతో సరిపోతాయి) */
export function placesForDevice(at = new Date()): Place[] {
  const dev = -at.getTimezoneOffset();
  return isIndiaTime(at) ? INDIA_PLACES : WORLD_PLACES.filter((p) => offsetMinutes(p.tz, at) === dev);
}

/**
 * ప్రదేశం ఇవ్వనప్పుడు ఏ ఊరు:
 *   భారత కాలమానం → null (హైదరాబాద్, ముందులాగే)
 *   అదే time zone పేరు ఉన్న నగరం → అది; అదే గంటల తేడా ఉన్న నగరం → అది
 *   ఏదీ లేకపోతే → ఆ time zone మధ్య రేఖాంశం, సుమారు అక్షాంశం (approx: true)
 */
export function guessPlace(at = new Date()): (Place & { approx?: boolean }) | null {
  if (isIndiaTime(at)) return null;
  const tz = deviceTimeZone();
  const exact = WORLD_PLACES.find((p) => p.tz === tz);
  if (exact) return exact;
  const same = placesForDevice(at)[0];
  if (same) return same;
  const off = -at.getTimezoneOffset();
  const south = /^(Australia|Pacific\/Auckland|America\/(Sao_Paulo|Argentina|Santiago)|Africa\/Johannesburg)/.test(tz);
  return { city: "మీ ప్రాంతం (సుమారు)", lat: south ? -30 : 30, lng: Math.max(-180, Math.min(180, (off / 60) * 15)), tz, approx: true };
}

/** రెండు చోట్ల మధ్య దూరం (కి.మీ.) */
export function km(aLat: number, aLng: number, bLat: number, bLng: number) {
  const r = Math.PI / 180;
  const h = Math.sin(((bLat - aLat) * r) / 2) ** 2 + Math.cos(aLat * r) * Math.cos(bLat * r) * Math.sin(((bLng - aLng) * r) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h));
}

/** జాబితాలో 150 కి.మీ. లోపు దగ్గరి నగరం (లేకపోతే null) */
export function nearestPlace(lat: number, lng: number): Place | null {
  let best: Place | null = null;
  let d = Infinity;
  for (const c of ALL_PLACES) {
    const x = km(lat, lng, c.lat, c.lng);
    if (x < d) [best, d] = [c, x];
  }
  return d <= 150 ? best : null;
}

/**
 * ఊరి పేరు తెలుగులో (వాజసనేయీ ముంగిలి లాగే OpenStreetMap Nominatim, accept-language=te).
 * "నా ప్రదేశం" నొక్కినప్పుడు మాత్రమే, సుమారు ప్రదేశం (3 దశాంశాలు ≈ 100 మీ.) పంపుతాం; 4 సెకన్లలో రాకపోతే జాబితా పేరు.
 */
export async function teluguPlaceName(lat: number, lng: number, timeoutMs = 4000): Promise<string | null> {
  if (typeof fetch === "undefined") return null;
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const q = new URLSearchParams({ lat: lat.toFixed(3), lon: lng.toFixed(3), format: "json", "accept-language": "te", namedetails: "1", zoom: "10" });
    const r = await fetch(`https://nominatim.openstreetmap.org/reverse?${q}`, { signal: ctrl.signal, headers: { Accept: "application/json" } });
    if (!r.ok) return null;
    const d = (await r.json()) as { namedetails?: Record<string, string>; address?: Record<string, string> };
    const name = d?.namedetails?.["name:te"] || d?.address?.city || d?.address?.town || d?.address?.village || d?.address?.county || "";
    return name.trim().slice(0, 60) || null;
  } catch {
    return null;
  } finally {
    clearTimeout(t);
  }
}

const HYDERABAD = INDIA_PLACES[0];

/**
 * engine (getSunriseSunset) కి ప్రదేశం ఇవ్వనప్పుడు: browser లో ఫోన్ time zone నుంచి ఊహ (guessPlace),
 * భారత్‌లో / server లో (prerender, MCP) ఎప్పటిలాగే హైదరాబాద్. వాజసనేయీలోనూ ఇదే (V = R).
 */
export function defaultPlace(at = new Date()): { lat: number; lng: number; city: string } {
  if (typeof window === "undefined") return HYDERABAD;
  return guessPlace(at) ?? HYDERABAD;
}
