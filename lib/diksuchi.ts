// ─────────────────────────────────────────────────────────────────────────────
// దిక్సూచి: ఫోన్ compass sensor నుంచి దిక్కు (8 దిక్కులు తెలుగులో), దిక్పాలకులు,
// ఈ రోజు సూర్యోదయ దిక్కు. అంతా ఫోన్‌లోనే — ఏ సమాచారం ఎక్కడికీ వెళ్ళదు.
// ─────────────────────────────────────────────────────────────────────────────

export type Dik = { name: string; short: string; lord: string; deg: number };

/** 0° = ఉత్తరం, గడియారం దిశలో */
export const DIKKULU: Dik[] = [
  { name: "ఉత్తరం", short: "ఉ", lord: "కుబేరుడు", deg: 0 },
  { name: "ఈశాన్యం", short: "ఈ", lord: "ఈశానుడు", deg: 45 },
  { name: "తూర్పు", short: "తూ", lord: "ఇంద్రుడు", deg: 90 },
  { name: "ఆగ్నేయం", short: "ఆ", lord: "అగ్ని", deg: 135 },
  { name: "దక్షిణం", short: "ద", lord: "యముడు", deg: 180 },
  { name: "నైరుతి", short: "నై", lord: "నిరృతి", deg: 225 },
  { name: "పడమర", short: "ప", lord: "వరుణుడు", deg: 270 },
  { name: "వాయువ్యం", short: "వా", lord: "వాయువు", deg: 315 },
];

export const norm = (d: number) => ((d % 360) + 360) % 360;

/** కోణం → దగ్గరి దిక్కు (ప్రతి దిక్కుకు ±22.5°) */
export function dikOf(deg: number): Dik {
  return DIKKULU[Math.round(norm(deg) / 45) % 8];
}

/** రెండు కోణాల మధ్య అతి చిన్న తేడా (−180 … 180) */
export function angleDiff(a: number, b: number): number {
  return norm(a - b + 180) - 180;
}

/** వణుకు లేకుండా: కొత్త కోణం వైపు కొంచెం కొంచెం (వృత్తాకార సగటు) */
export function smooth(prev: number | null, next: number, k = 0.25): number {
  if (prev == null) return norm(next);
  return norm(prev + angleDiff(next, prev) * k);
}

/**
 * ఈ రోజు సూర్యుడు ఉదయించే దిక్కు (ఉత్తరం నుంచి గడియారం దిశలో కోణం).
 * cos(A) = sin(δ) / cos(φ) — δ సూర్య క్రాంతి, φ అక్షాంశం. ±1° వరకు సరిపోతుంది.
 */
export function sunriseAzimuth(date: Date, lat: number): number {
  const start = Date.UTC(date.getFullYear(), 0, 0);
  const day = (Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) - start) / 86_400_000;
  const decl = -23.44 * Math.cos(((2 * Math.PI) / 365) * (day + 10));
  const r = Math.PI / 180;
  const c = Math.sin(decl * r) / Math.cos(lat * r);
  return Math.acos(Math.max(-1, Math.min(1, c))) / r;
}

/** "92°" → తెలుగు వాక్యం: "తూర్పు వైపు (92°)" */
export function dikSentence(deg: number): string {
  const d = dikOf(deg);
  return `${d.name} వైపు (${Math.round(norm(deg))}°)`;
}

export type HeadingSource = "absolute" | "ios" | "relative";

type OrientEvt = DeviceOrientationEvent & { webkitCompassHeading?: number };

/**
 * దిక్కు వినడం మొదలుపెట్టండి. iPhone లో అనుమతి కోసం ఇది బటన్ నొక్కినప్పుడే పిలవాలి.
 * తిరిగి ఇచ్చేది: ఆపే function. sensor లేకపోతే onError.
 */
export async function startHeading(
  onHeading: (deg: number, src: HeadingSource) => void,
  onError: (msg: string) => void,
): Promise<() => void> {
  if (typeof window === "undefined" || !("DeviceOrientationEvent" in window)) {
    onError("ఈ పరికరంలో దిక్సూచి లేదు. ఫోన్‌లో తెరవండి.");
    return () => {};
  }
  const DOE = window.DeviceOrientationEvent as unknown as { requestPermission?: () => Promise<"granted" | "denied"> };
  const hasAbs = "ondeviceorientationabsolute" in window;
  // అనుమతి iPhone / iPad (Safari) లో మాత్రమే అడగాలి. Android Chrome కి అక్కర్లేదు
  // (కొత్త Chrome లో ఈ function ఉన్నా "denied" ఇవ్వవచ్చు — అందుకే absolute ఉంటే అడగం).
  if (!hasAbs && typeof DOE.requestPermission === "function") {
    try {
      if ((await DOE.requestPermission()) !== "granted") {
        onError("దిక్సూచికి అనుమతి ఇవ్వలేదు. Settings → Safari → Motion & Orientation ఆన్ చేయండి.");
        return () => {};
      }
    } catch {
      onError("దిక్సూచికి అనుమతి రాలేదు. మళ్ళీ నొక్కండి.");
      return () => {};
    }
  }

  let got = false;
  const screenAngle = () => (screen.orientation?.angle ?? (window as unknown as { orientation?: number }).orientation ?? 0) as number;

  const onAbs = (e: Event) => {
    const ev = e as OrientEvt;
    if (ev.alpha == null) return;
    got = true;
    onHeading(norm(360 - ev.alpha + screenAngle()), "absolute");
  };
  const onRel = (e: Event) => {
    const ev = e as OrientEvt;
    if (typeof ev.webkitCompassHeading === "number" && !Number.isNaN(ev.webkitCompassHeading)) {
      got = true;
      onHeading(norm(ev.webkitCompassHeading + screenAngle()), "ios");
    } else if (ev.absolute && ev.alpha != null) {
      got = true;
      onHeading(norm(360 - ev.alpha + screenAngle()), "absolute");
    }
  };

  if (hasAbs) window.addEventListener("deviceorientationabsolute", onAbs);
  else window.addEventListener("deviceorientation", onRel);

  const timer = window.setTimeout(() => {
    if (!got) onError("ఈ ఫోన్‌లో compass sensor దొరకలేదు. వేరే ఫోన్‌లో ప్రయత్నించండి.");
  }, 3500);

  return () => {
    window.clearTimeout(timer);
    window.removeEventListener("deviceorientationabsolute", onAbs);
    window.removeEventListener("deviceorientation", onRel);
  };
}
