"use client";

// ─────────────────────────────────────────────────────────────────────────────
// "ఈ రోజు తెలుగు నేర్చుకుందాం" — ముఖ పేజీలో రోజుకొకటి: పంచాంగం, అక్షరం, గుణింతం,
// పదం, సంధి, సమాసం, సామెత, గీత, కథ, పద్యం (ఏం ఎంచుకోవాలో: lib/todayLearning.ts).
//
// యాదృచ్ఛికం కాదు, వరుస (sequence): రోజు సంఖ్య (1 జనవరి 1970 నుంచి ఎన్నో రోజు)
// ప్రకారం జాబితాలో తర్వాతిది. కాబట్టి:
//   • ఈ రోజు అందరికీ అదే (WhatsApp లో పంపిన పోస్టర్, తెరిచిన పేజీ ఒకటే)
//   • రోజూ కొత్తది; జాబితా అంతా అయిపోయాకే మళ్ళీ మొదటిది — అన్ని మాలల data కవర్ అవుతుంది
// పోస్టర్: 3 నిలువు పేజీలు, ఒక్కొక్కటి 1620×2880 PNG (WhatsApp Status 9:16), బ్రౌజర్‌లోనే (canvas). ఏదీ server కి వెళ్ళదు.
// ─────────────────────────────────────────────────────────────────────────────
import { POSTER_FONTS, type PosterFont } from "./posterFonts";
import { toTeluguDigits } from "./teluguDigits";
export { toTeluguDigits };
import { wordPicture, vachakamPicture, WORD_EMOJI } from "./letterWords";


/** స్థానిక తేదీ ప్రకారం రోజు సంఖ్య (అర్ధరాత్రి మారుతుంది) */
export function dayNumber(d = new Date()): number {
  return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86_400_000);
}

/** పాఠం ౧ (అక్షరం "అ", మొదటి పదం, గీత 1.1 …) ఏ రోజు — ఒక్కో పరికరానికి వేరు:
 *  మొదటిసారి తెరిచిన రోజే పాఠం ౧ (అప్పటి నుంచి రోజుకొకటి ముందుకు). పాఠకుడు ముఖ పేజీలో
 *  "మళ్ళీ మొదటి నుంచి" లేదా తనకు నచ్చిన తేదీ ఎంచుకోవచ్చు. ఈ పరికరంలోనే (localStorage) ఉంటుంది. */
const START_KEY = "rb-lesson-start";
const FALLBACK_START = dayNumber(new Date(2026, 11, 4)); // పేజీ తయారీ (server) సమయంలో మాత్రమే
let startCache: number | null = null;

/** రోజు సంఖ్య ↔ "2026-12-05" (date input కోసం) */
export const isoOfDay = (day: number) => new Date(day * 86_400_000).toISOString().slice(0, 10);
export const dayOfIso = (iso: string) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  return m ? Math.floor(Date.UTC(+m[1], +m[2] - 1, +m[3]) / 86_400_000) : NaN;
};

export function lessonStartDay(): number {
  if (startCache !== null) return startCache;
  if (typeof window === "undefined") return FALLBACK_START;
  const today = dayNumber();
  try {
    const saved = dayOfIso(localStorage.getItem(START_KEY) ?? "");
    if (Number.isFinite(saved) && saved <= today) return (startCache = saved);
    localStorage.setItem(START_KEY, isoOfDay(today)); // మొదటిసారి: ఈ రోజే పాఠం ౧
  } catch {
    /* storage లేదు: ఈ రోజే పాఠం ౧ */
  }
  return (startCache = today);
}

/** పాఠం ౧ రోజు మార్చడం (ఈ రోజు కంటే తర్వాతి తేదీ అయితే ఈ రోజే) */
export function setLessonStartDay(day: number): number {
  const d = Math.min(day, dayNumber());
  startCache = d;
  try {
    localStorage.setItem(START_KEY, isoOfDay(d));
  } catch {
    /* ignore */
  }
  return d;
}

/** ఈ రోజు ఎన్నో పాఠం (౧ నుంచి) */
export const lessonNumber = (day = dayNumber()) => day - lessonStartDay() + 1;

/** జాబితాలో ఈ రోజుది (వరుసగా, పాఠాల మొదటి రోజు నుంచి) */
export function pickForDay<T>(list: readonly T[], day: number, offset = 0): T | undefined {
  if (!list.length) return undefined;
  const n = day - lessonStartDay() + offset;
  return list[((n % list.length) + list.length) % list.length];
}

/** పోస్టర్ ఫాంట్లు: ప్రసిద్ధ, చదవడానికి స్పష్టమైన 10 తెలుగు ఫాంట్లు మాత్రమే — రోజుకొకటి, ఈ వరుసలో.
 *  మొదటి రోజు (4 డిసెంబర్ 2026) గిడుగు, తర్వాత రామభద్ర … 10 రోజుల తర్వాత మళ్ళీ గిడుగు. */
export const POSTER_FONT_ORDER = [
  "Gidugu", "Ramabhadra", "Mandali-Regular", "Suranna-Regular", "NTR",
  "Ramaraja", "TenaliRamakrishna", "Gurajada", "Peddana", "Mallanna",
];
const POSTER_TOP10: PosterFont[] = POSTER_FONT_ORDER.map((v) => POSTER_FONTS.find((f) => f.value === v)).filter((f): f is PosterFont => !!f);

export function posterFontFor(day: number): PosterFont {
  return pickForDay(POSTER_TOP10, day) ?? POSTER_FONTS[0];
}

export type TodayPoster = {
  /** ఈ పోస్టర్ ఫాంట్ (పై పట్టీలో పేరు కూడా) */
  font: PosterFont;
  dateLine: string;        // 4 డిసెంబర్ 2026, శుక్రవారం
  panchangLines: string[]; // మాసం · పక్షం / సూర్యోదయం … / రాహుకాలం …
  /** 12 తిథి · 13 నక్షత్రం · 14 వారం · 15 సంవత్సరం · 16 మాసం · 17 ఋతువు · 18 ఆయనం (పేజీ 3 లో చిన్న పెట్టెలు) */
  day: { tithi: string; tithiEnd: string; paksha: string; nak: string; nakEnd: string; vara: string; samvatsara: string; ayana: string; masa: string; ritu: string };
  festival?: string;
  /** పంచాంగం ఏ ఊరికి (సూర్యోదయం, రాహుకాలం ఊరిని బట్టి మారతాయి) */
  city?: string;
  learning: import("./todayLearning").Learning;
  poem?: { title: string; text: string };
  site: string;
  /** పోస్టర్‌లో అంకెలు తెలుగులో (౧౨౩); కింద పట్టీలో ౦=0 … ౯=9 నేర్చుకునే వరుస */
  teluguDigits?: boolean;
};



// వెడల్పు 1080; ఎత్తు కంటెంట్‌ను బట్టి (కనీసం 1920 = WhatsApp Status) — ఏ భాగమూ వదలకుండా
const W = 1080;
const H = 1920;
const PAD = 56;
const FALLBACK = '"RB Poster Telugu", "Noto Sans Telugu", "Nirmala UI", "Gautami", sans-serif';
let FONT = FALLBACK;

const fontLoads = new Map<string, Promise<boolean>>();
function loadFace(family: string, file: string) {
  if (!fontLoads.has(family)) {
    fontLoads.set(
      family,
      (async () => {
        try {
          const face = new FontFace(family, `url(/Fonts/${file.split("/").map(encodeURIComponent).join("/")})`);
          await face.load();
          document.fonts.add(face);
          return true;
        } catch {
          return false;
        }
      })(),
    );
  }
  return fontLoads.get(family)!;
}
/** పోస్టర్ ఫాంట్ + Noto Sans Telugu (ఫాంట్‌లో లేని అక్షరాలకు) */
export async function loadPosterFont(f: PosterFont) {
  await loadFace("RB Poster Telugu", "NotoSansTelugu-Regular.woff2");
  const ok = await loadFace(`RB Poster ${f.value}`, f.file);
  FONT = ok ? `"RB Poster ${f.value}", ${FALLBACK}` : FALLBACK;
  return ok;
}
/** ఇప్పుడు లోడ్ అయిన పోస్టర్ ఫాంట్ (శీర్షికలకు) + నోటో (మిగతా అక్షరాలకు) — వీడియో slides కోసం */
export const posterFamily = () => FONT;
export const BODY_FAMILY = FALLBACK;

export function wrap(ctx: CanvasRenderingContext2D, text: string, maxW: number): string[] {
  const out: string[] = [];
  for (const para of text.split(/\n+/)) {
    const words = para.trim().split(/\s+/).filter(Boolean);
    let line = "";
    for (const w of words) {
      const next = line ? `${line} ${w}` : w;
      if (ctx.measureText(next).width > maxW && line) {
        out.push(line);
        line = w;
      } else line = next;
    }
    if (line) out.push(line);
  }
  return out;
}

/** రంగులు: తెల్ల కాగితం, నల్ల అక్షరాలు, శీర్షికలకు ఒక్క ముదురు నీలం */
const C = { paper: "#ffffff", ink: "#111111", muted: "#333333", accent: "#1f4e8c", line: "#c9c9c9", soft: "#eef3fa", band: "#1f4e8c" };

/** బొమ్మ లోడ్ (లేకపోతే null — పోస్టర్ అది లేకుండానే) */
export function loadImg(src: string): Promise<HTMLImageElement | null> {
  return new Promise((res) => {
    const im = new Image();
    im.onload = () => res(im);
    im.onerror = () => res(null);
    im.src = src;
  });
}
/** మిగతా అక్షరాలన్నీ నోటో — స్పష్టంగా, అందరూ చదవగలిగేలా */
const BODY = FALLBACK;
/** HD: ప్రతి పేజీ 1620 × 2880 (9:16, లెక్కలన్నీ 1080 × 1920 లో, గీసేటప్పుడు ×1.5) */
const S = 1.5;

/** పదం బొమ్మ: ముందు కార్టూన్ (public/words), లేకపోతే పాత వాచకం బొమ్మ (అరటి, వీణ …) */
export async function wordImg(w: string): Promise<HTMLImageElement | null> {
  const v = vachakamPicture(w);
  return (await loadImg(wordPicture(w))) ?? (v ? loadImg(v.src) : null);
}

/**
 * ఫోన్ కోసం 3 నిలువు పేజీలు (WhatsApp Status సైజు 9:16) — ఒక్కో పేజీలో తక్కువ భాగాలు, పెద్ద అక్షరాలు:
 *   పేజీ 1: 1 అక్షరం · 2 అంకె · 3 గుణింతం · 4 పదం
 *   పేజీ 2: 5 సామెత · 6 కథ · 7 పద్యం · 8 గీత
 *   పేజీ 3: 9 సంధి · 10 సమాసం · 11 పంచాంగం · 12 తిథి · 13 నక్షత్రం · 14 వారం · 15 సంవత్సరం · 16 మాసం · 17 ఋతువు · 18 ఆయనం
 * పేజీలో ఖాళీ ఉంటే అక్షరాలు ఇంకా పెద్దవి (K), ఎక్కువైతే కొంచెం చిన్నవి — ఎప్పుడూ ఒకే స్క్రీన్‌లో.
 */
export async function drawTodayPosters(p: TodayPoster): Promise<Blob[]> {
  const fontOk = await loadPosterFont(p.font);
  const L = p.learning;
  const [kids, poet, logo, letterPic, wordPic, ...relPics] = await Promise.all([
    loadImg("/cartoonkids1.png"),
    p.poem ? loadImg("/CartoonStyle.png") : Promise.resolve(null),
    loadImg("/icons/icon-192.png"),
    L.letter.picture ? loadImg(L.letter.picture.src) : Promise.resolve(null),
    wordImg(L.word),
    ...L.related.map(wordImg),
  ]);
  const lesson = lessonNumber();
  const PAGES = 3;

  /** ఒక పేజీ: sections(ctx helpers) గీసి, చివరి y ఇస్తుంది */
  type Kit = ReturnType<typeof makeKit>;
  function makeKit(ctx: CanvasRenderingContext2D, K: number) {
    const z = (n: number) => Math.round(n * K);
    const maxW = W - PAD * 2;
    const F = (w: 400 | 700, px: number) => `${w} ${z(px)}px ${BODY}`;
    const D = (w: 400 | 700, px: number) => `${w} ${z(px)}px ${FONT}`;
    const tn = (s: string) => (p.teluguDigits ? toTeluguDigits(s) : s);
    const text = (s: string, x: number, y: number, font: string, color: string = C.ink, raw = false) => {
      if (!raw) s = tn(s);
      ctx.font = font;
      ctx.fillStyle = color;
      ctx.fillText(s, x, y);
    };
    const widthOf = (s: string, font: string, raw = false) => {
      ctx.font = font;
      return ctx.measureText(raw ? s : tn(s)).width;
    };
    const center = (s: string, cx: number, y: number, font: string, color: string = C.ink, raw = false) =>
      text(s, cx - widthOf(s, font, raw) / 2, y, font, color, raw);
    const wrapN = (s: string, w: number, font: string, max: number) => {
      s = tn(s);
      ctx.font = font;
      const ls = wrap(ctx, s, w);
      const shown = ls.slice(0, max);
      if (ls.length > max) shown[max - 1] = `${shown[max - 1]} …`;
      return shown;
    };
    const box = (x: number, y: number, w: number, h: number) => {
      ctx.fillStyle = C.paper;
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, 18);
      ctx.fill();
      ctx.strokeStyle = C.line;
      ctx.lineWidth = 2;
      ctx.stroke();
    };
    const drawFit = (im: HTMLImageElement, x: number, y: number, w: number, h: number) => {
      const r = Math.min(w / im.width, h / im.height);
      const iw = im.width * r;
      const ih = im.height * r;
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(x + (w - iw) / 2, y + (h - ih) / 2, iw, ih, 10);
      ctx.clip();
      ctx.drawImage(im, x + (w - iw) / 2, y + (h - ih) / 2, iw, ih);
      ctx.restore();
    };
    const heading = (num: number, label: string, x: number, y: number) => {
      const r = z(22);
      ctx.fillStyle = C.accent;
      ctx.beginPath();
      ctx.arc(x + 22 + r, y + 18 + r, r, 0, Math.PI * 2);
      ctx.fill();
      center(String(num), x + 22 + r, y + 18 + r - z(14), F(700, 26), "#ffffff");
      text(label, x + 34 + 2 * r, y + 18 + r - z(21), F(700, 36), C.accent);
      return y + 18 + 2 * r + z(16); // శీర్షిక కింద మొదలు
    };
    type Part = { s: string; size: number; weight?: 400 | 700; color?: string; max: number; font?: "display" };
    /** పట్టీ: సంఖ్య + శీర్షిక + వాక్యాలు (+ కుడివైపు బొమ్మ); ఎత్తు ఇస్తుంది */
    const strip = (y: number, num: number, label: string, parts: Part[], img?: HTMLImageElement | null) => {
      const imgW = img ? z(220) : 0;
      const fnt = (pt: Part) => (pt.font === "display" ? D : F)(pt.weight ?? 400, pt.size);
      const rows = parts.map((pt) => ({ ...pt, lines: wrapN(pt.s, maxW - 56 - imgW, fnt(pt), pt.max) })).filter((r) => r.lines.length);
      const headH = 18 + z(44) + z(16);
      const bodyH = rows.reduce((k, r) => k + r.lines.length * (z(r.size) + z(14)) + z(8), 0);
      const imgH = img ? Math.round((img.height / img.width) * (imgW - 20)) : 0;
      const h = Math.max(headH + bodyH + 16, imgH ? imgH + 30 : 0);
      box(PAD, y, maxW, h);
      if (img) ctx.drawImage(img, PAD + maxW - imgW, y + h - imgH - 10, imgW - 20, imgH);
      let yy = heading(num, label, PAD, y);
      for (const r of rows) {
        r.lines.forEach((l) => {
          text(l, PAD + 28, yy, fnt(r), r.color ?? C.ink);
          yy += z(r.size) + z(14);
        });
        yy += z(8);
      }
      return h;
    };
    return { z, maxW, F, D, text, widthOf, center, wrapN, box, drawFit, heading, strip };
  }

  /** పై భాగం (అన్ని పేజీల్లో): శీర్షిక, పేరు + పాఠం + తేదీ, పేజీ సంఖ్య, కుడి మూల కార్టూన్ */
  function header(ctx: CanvasRenderingContext2D, page: number): number {
    const k = makeKit(ctx, 1);
    const kW = 260;
    const kH = kids ? Math.round((kids.height / kids.width) * kW) : 0;
    if (kids) ctx.drawImage(kids, W - kW - 24, 26, kW, kH);
    const title = "ఈ రోజు తెలుగు నేర్చుకుందాం";
    let t = 58;
    while (t > 34 && k.widthOf(title, k.D(700, t)) > W - PAD - kW - 44) t -= 2;
    k.text(title, PAD, 34, k.D(700, t), C.accent);
    let bx = PAD;
    if (logo) {
      ctx.drawImage(logo, PAD, 112, 46, 46);
      bx += 58;
    }
    k.text(`రత్నాలబాల · పాఠం ${lesson}`, bx, 114, k.F(700, 34));
    k.text(p.dateLine, PAD, 170, k.F(700, 32), C.muted);
    // పేజీ సంఖ్య + (మొదటి పేజీలో) ఫాంట్ పేరు
    const pill = (s: string, x: number) => {
      const w = k.widthOf(s, k.F(700, 26)) + 32;
      ctx.fillStyle = C.soft;
      ctx.beginPath();
      ctx.roundRect(x, 226, w, 48, 24);
      ctx.fill();
      k.text(s, x + 16, 234, k.F(700, 26), C.accent);
      return w;
    };
    const pw = pill(`పేజీ ${page} / ${PAGES}`, PAD);
    if (page === 1) pill(`ఈ రోజు ఫాంట్: ${fontOk ? p.font.label : "నోటో సాన్స్ తెలుగు"}`, PAD + pw + 14);
    const y = Math.max(296, 26 + kH + 20);
    ctx.fillStyle = C.accent;
    ctx.fillRect(PAD, y, W - PAD * 2, 4);
    return y + 28;
  }

  // తెలుగు అంకెలు అయితే కింద పట్టీలో ఇంకో వరుస: ౦=0 ౧=1 … (ఇంగ్లీష్ అంకెలతో తెలుగు అంకెలు నేర్చుకోవడానికి)
  const FOOT = p.teluguDigits ? 158 : 96;
  function footer(ctx: CanvasRenderingContext2D, total: number, page: number) {
    const k = makeKit(ctx, 1);
    ctx.fillStyle = C.band;
    ctx.fillRect(0, total - FOOT, W, FOOT);
    if (p.teluguDigits) {
      const key = Array.from({ length: 10 }, (_, d) => `${toTeluguDigits(String(d))}=${d}`).join("   ");
      k.center(`తెలుగు అంకెలు:  ${key}`, W / 2, total - FOOT + 20, k.F(700, 30), "#ffe7a8", true);
    }
    const s = page < PAGES ? `తర్వాతి పేజీ చూడండి →  ·  ${p.site}` : `చదవండి · వినండి · నేర్చుకోండి — ${p.site}`;
    k.center(s, W / 2, total - 68, k.F(700, 32), "#ffffff", true);
  }

  // ── పేజీల విషయం ──
  type Body = (ctx: CanvasRenderingContext2D, k: Kit, y: number) => number; // చివరి y ఇస్తుంది
  const GAP = 22;

  const page1: Body = (ctx, k, y0) => {
    let y = y0;
    const { z, maxW, F, D, text, center, wrapN, box, drawFit, heading } = k;
    const half = (maxW - GAP) / 2;
    // 1 అక్షరం | 2 అంకె
    const rowH = z(420);
    box(PAD, y, half, rowH);
    let ty = heading(1, "అక్షరం", PAD, y);
    {
      let rx = PAD + 28;
      if (letterPic) {
        drawFit(letterPic, PAD + 18, ty, z(190), rowH - (ty - y) - 18);
        rx = PAD + 18 + z(190) + 18;
      }
      text(L.letter.letter, rx, ty, F(700, 120));
      text(L.letter.kind, rx, ty + z(150), F(700, 34), C.muted);
      const ex = [L.word, ...L.related].slice(0, 2).join(", ");
      wrapN(`ఉదా: ${ex}`, PAD + half - rx - 14, F(700, 32), 2).forEach((l, i) => text(l, rx, ty + z(200) + i * z(44), F(700, 32)));
    }
    const nx = PAD + half + GAP;
    box(nx, y, half, rowH);
    ty = heading(2, "అంకె", nx, y);
    {
      const n = L.number.n;
      center(`${L.number.te} = ${n}`, nx + half / 2, ty + z(6), F(700, 96), C.ink, true);
      center(L.number.word, nx + half / 2, ty + z(140), F(700, 52), C.accent);
      if (n <= 20) {
        const r = z(13);
        const per = 10;
        const rowsN = Math.ceil(n / per);
        for (let i = 0; i < n; i++) {
          const row = Math.floor(i / per);
          const inRow = Math.min(per, n - row * per);
          const cx = nx + half / 2 - ((inRow - 1) * (r * 2 + 8)) / 2 + (i % per) * (r * 2 + 8);
          const cy = y + rowH - z(36) - (rowsN - 1 - row) * (r * 2 + 8);
          ctx.fillStyle = "#e05a2b";
          ctx.beginPath();
          ctx.arc(cx, cy, r, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
    y += rowH + GAP;

    // 3 హల్లుల గుణింతం
    const gH = z(84) + 2 * z(76) + 10;
    box(PAD, y, maxW, gH);
    ty = heading(3, `హల్లుల గుణింతం · ${L.guninta.base}`, PAD, y);
    const cell = (maxW - 48) / 8;
    L.guninta.forms.forEach((f, i) => center(f, PAD + 24 + (i % 8) * cell + cell / 2, ty + Math.floor(i / 8) * z(76), F(700, 52)));
    y += gH + GAP;

    // 4 ఈ రోజు పదం (బొమ్మ) + అదే అక్షరంతో ఇంకొన్ని పదాలు: ఒక్కో పదం ఒక చిన్న కార్డు
    //    (కార్టూన్ బొమ్మ లేదా emoji · పదం · అక్షరాలు ఆ · ట) — అంతా తెలుగే
    const relLabel = L.letter.note && /మధ్యలో|లేవు/.test(L.letter.note) ? `"${L.letter.letter}" ఉన్న ఇంకొన్ని పదాలు` : `"${L.letter.letter}" తో ఇంకొన్ని పదాలు`;
    const EMOJI = '"Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif';
    const parts = (w: string) => {
      try {
        return [...new Intl.Segmenter("te", { granularity: "grapheme" }).segment(w.replace(/\s+/g, ""))].map((g) => g.segment);
      } catch {
        return [w];
      }
    };
    const fitFont = (s: string, w: number, weight: 400 | 700, px: number, min: number) => {
      let n = px;
      while (n > min && k.widthOf(s, F(weight, n)) > w) n -= 2;
      return F(weight, n);
    };
    const mainEmoji = WORD_EMOJI[L.word];
    const pic = z(210);
    const topH = z(84) + (wordPic || mainEmoji ? pic : z(150)) + 16;
    const rel = L.related.slice(0, 5);
    const perRow = Math.max(1, rel.length); // ఒకే వరుసలో 5 కార్డులు (పేజీ ఎత్తు ఆదా → మిగతా అక్షరాలు పెద్దగా)
    const rowsN = Math.ceil(rel.length / perRow);
    const tileH = z(196);
    const relH = rel.length ? z(56) + rowsN * (tileH + 14) : 0;
    const h = topH + relH + 14;
    box(PAD, y, maxW, h);
    ty = heading(4, "ఈ రోజు పదం", PAD, y);
    let tx = PAD + 28;
    if (wordPic) {
      drawFit(wordPic, PAD + 24, ty, pic, pic);
      tx = PAD + 24 + pic + 28;
    } else if (mainEmoji) {
      ctx.textBaseline = "middle";
      center(mainEmoji, PAD + 24 + pic / 2, ty + pic / 2, `${z(150)}px ${EMOJI}`);
      ctx.textBaseline = "top";
      tx = PAD + 24 + pic + 28;
    }
    text(L.word, tx, ty + z(10), D(700, 88));
    if (L.wordParts.length > 1) text(L.wordParts.join(" + "), tx, ty + z(120), F(700, 34), C.muted);
    if (rel.length) {
      const ry = y + topH;
      ctx.fillStyle = C.line;
      ctx.fillRect(PAD + 24, ry - 8, maxW - 48, 2);
      text(relLabel, PAD + 28, ry + 4, F(700, 30), C.muted);
      const gap = 10;
      const tw = (maxW - 48 - gap * (perRow - 1)) / perRow;
      rel.forEach((w, i) => {
        const row = Math.floor(i / perRow);
        const inRow = Math.min(perRow, rel.length - row * perRow);
        const rowW = inRow * tw + (inRow - 1) * gap;
        const x = PAD + 24 + (maxW - 48 - rowW) / 2 + (i % perRow) * (tw + gap);
        const yy = ry + z(56) + row * (tileH + gap);
        const cx = x + tw / 2;
        ctx.fillStyle = C.soft;
        ctx.beginPath();
        ctx.roundRect(x, yy, tw, tileH, 16);
        ctx.fill();
        const emoji = WORD_EMOJI[w];
        const im = relPics[L.related.indexOf(w)];
        const iconH = z(92);
        if (im) drawFit(im, x + 10, yy + z(12), tw - 20, iconH);
        else if (emoji) {
          ctx.textBaseline = "middle";
          center(emoji, cx, yy + z(12) + iconH / 2, `${z(64)}px ${EMOJI}`);
          ctx.textBaseline = "top";
        }
        const inner = tw - 12;
        const top = yy + z(12) + iconH + z(10);
        center(w, cx, top, fitFont(w, inner, 700, 40, 26));
        const sp = parts(w).join(" · ");
        if (parts(w).length > 1) center(sp, cx, top + z(52), fitFont(sp, inner, 700, 30, 20), C.accent);
      });
    }
    return y + h + GAP;
  };

  const page2: Body = (_ctx, k, y0) => {
    let y = y0;
    if (L.sameta)
      y += k.strip(y, 5, "సామెత", [
        { s: L.sameta.text, size: 40, weight: 700, max: 3 },
        { s: `అర్థం: ${L.sameta.meaning}`, size: 34, color: C.muted, max: 3 },
      ]) + GAP;
    if (L.story)
      y += k.strip(y, 6, `కథ · ${L.story.title}`, [
        { s: L.story.text, size: 30, max: 5 },
        ...(L.story.moral ? [{ s: `నీతి: ${L.story.moral}`, size: 34, weight: 700 as const, max: 2 }] : []),
        { s: "పూర్తి కథ: రత్నాలబాల → కథామాల", size: 28, color: C.muted, max: 1 },
      ]) + GAP;
    if (p.poem)
      y += k.strip(y, 7, `పద్యం · ${p.poem.title}`, [
        { s: p.poem.text, size: 34, max: 8 },
        { s: "— మిరియాల వెంకటరత్నం", size: 28, color: C.muted, max: 1 },
      ], poet) + GAP;
    if (L.gita)
      y += k.strip(y, 8, `గీత · ${L.gita.ref}`, [
        ...(L.gita.speaker ? [{ s: L.gita.speaker, size: 32, weight: 700 as const, color: C.accent, max: 1 }] : []),
        { s: L.gita.sloka, size: 34, weight: 700, max: 4 },
        ...(L.gita.meaning ? [{ s: `భావం: ${L.gita.meaning}`, size: 32, color: C.muted, max: 5 }] : []),
      ]) + GAP;
    return y;
  };

  const page3: Body = (ctx, k, y0) => {
    let y = y0;
    y += k.strip(y, 9, `సంధి · ${L.sandhi.name}`, [
      { s: `${L.sandhi.before} = ${L.sandhi.after}`, size: 42, weight: 700, max: 1 },
      ...(L.sandhi.meaning ? [{ s: `అర్థం: ${L.sandhi.meaning}`, size: 34, weight: 700 as const, max: 2 }] : []),
      { s: L.sandhi.rule, size: 30, color: C.muted, max: 3 },
    ]) + GAP;
    y += k.strip(y, 10, `సమాసం · ${L.samasa.name}`, [
      { s: L.samasa.samasa, size: 42, weight: 700, max: 1 },
      { s: `విగ్రహం: ${L.samasa.vigraha}`, size: 34, weight: 700, max: 2 },
      ...(L.samasa.definition ? [{ s: L.samasa.definition, size: 30, color: C.muted, max: 3 }] : []),
    ]) + GAP;
    y += k.strip(y, 11, `పంచాంగం${p.city ? ` · ${p.city}` : ""}`, [
      ...p.panchangLines.map((l) => ({ s: l, size: 32, max: 2 })),
      ...(p.festival ? [{ s: `✨ ${p.festival}`, size: 34, weight: 700 as const, color: C.accent, max: 1 }] : []),
    ]) + GAP;

    // 12 తిథి · 13 నక్షత్రం · 14 వారం · 15 సంవత్సరం · 16 మాసం · 17 ఋతువు · 18 ఆయనం — చిన్న పెట్టెలు (వరుసకు 4)
    const { z, maxW, F, box, center, wrapN, widthOf } = k;
    const tiles: [number, string, string, string][] = [
      [12, "తిథి", p.day.tithi, `${p.day.paksha} · ${p.day.tithiEnd}`],
      [13, "నక్షత్రం", p.day.nak, p.day.nakEnd],
      [14, "వారం", p.day.vara, p.dateLine.split(",")[0]],
      [15, "సంవత్సరం", `శ్రీ ${p.day.samvatsara}`, "నామ సంవత్సరం"],
      [16, "మాసం", p.day.masa, `${p.day.masa} మాసం`],
      [17, "ఋతువు", p.day.ritu, `${p.day.ritu} ఋతువు`],
      [18, "ఆయనం", p.day.ayana, p.day.ayana.startsWith("ఉత్తర") ? "సూర్యుడు ఉత్తరం వైపు" : "సూర్యుడు దక్షిణం వైపు"],
    ];
    const COLS = 4;
    const tw = (maxW - GAP * (COLS - 1)) / COLS;
    const tileH = z(64) + z(52) + 3 * z(30) + 16;
    const fit = (str: string, w: number, weight: 400 | 700, px: number, min: number) => {
      let n = px;
      while (n > min && widthOf(str, F(weight, n)) > w) n -= 2;
      return F(weight, n);
    };
    tiles.forEach(([num, label, big, small], i) => {
      const row = Math.floor(i / COLS);
      const inRow = Math.min(COLS, tiles.length - row * COLS);
      const x = PAD + (maxW - (inRow * tw + (inRow - 1) * GAP)) / 2 + (i % COLS) * (tw + GAP);
      const ty0 = y + row * (tileH + GAP);
      box(x, ty0, tw, tileH);
      // చిన్న శీర్షిక: సంఖ్య వృత్తం + పేరు (పెట్టెలో సరిపోయేలా)
      const r = z(17);
      ctx.fillStyle = C.accent;
      ctx.beginPath();
      ctx.arc(x + 14 + r, ty0 + 14 + r, r, 0, Math.PI * 2);
      ctx.fill();
      center(String(num), x + 14 + r, ty0 + 14 + r - z(11), F(700, 20), "#ffffff");
      const lx = x + 14 + 2 * r + 8;
      k.text(label, lx, ty0 + 14 + r - z(16), fit(label, x + tw - 10 - lx, 700, 30, 20), C.accent);
      const ty = ty0 + 14 + 2 * r + z(12);
      center(big, x + tw / 2, ty, fit(big, tw - 20, 700, 40, 24), C.accent);
      wrapN(small, tw - 16, F(700, 22), 3).forEach((l, j) => center(l, x + tw / 2, ty + z(52) + j * z(30), F(700, 22), C.muted));
    });
    y += Math.ceil(tiles.length / COLS) * (tileH + GAP);
    return y;
  };

  // ── ఒక్కో పేజీ: పెద్ద K నుంచి మొదలు పెట్టి, 1920 లో సరిపోయే వరకు ──
  async function render(page: number, body: Body): Promise<Blob | null> {
    const cv = document.createElement("canvas");
    const MAXH = 2600; // సరిపోకపోతే (అరుదు) పేజీ కొంచెం పొడవు
    cv.width = Math.round(W * S);
    cv.height = Math.round(MAXH * S);
    const ctx = cv.getContext("2d");
    if (!ctx) return null;
    ctx.scale(S, S);
    ctx.imageSmoothingQuality = "high";
    ctx.textBaseline = "top";
    let end = 0;
    for (const K of [1.45, 1.38, 1.3, 1.2, 1.1, 1.0, 0.92, 0.85]) {
      ctx.fillStyle = C.paper;
      ctx.fillRect(0, 0, W, MAXH);
      const top = header(ctx, page);
      end = body(ctx, makeKit(ctx, K), top);
      if (end + FOOT <= H) break;
    }
    const total = Math.min(MAXH, Math.max(H, end + FOOT));
    footer(ctx, total, page);
    const out = document.createElement("canvas");
    out.width = Math.round(W * S);
    out.height = Math.round(total * S);
    out.getContext("2d")?.drawImage(cv, 0, 0);
    return new Promise((res) => out.toBlob((b) => res(b), "image/png"));
  }

  const blobs = await Promise.all([render(1, page1), render(2, page2), render(3, page3)]);
  return blobs.filter((b): b is Blob => !!b);
}

/** ఫోన్‌లో: share sheet (WhatsApp ఎంచుకోవచ్చు) — 3 పేజీలూ ఒకేసారి. లేకపోతే: PNG లు డౌన్‌లోడ్ + WhatsApp లో సందేశం */
export async function sharePoster(blobs: Blob[], text: string, fileName: (i: number) => string): Promise<"shared" | "downloaded" | "cancelled"> {
  const files = blobs.map((b, i) => new File([b], fileName(i), { type: "image/png" }));
  const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean };
  if (nav.share && nav.canShare?.({ files })) {
    try {
      await nav.share({ files, text });
      return "shared";
    } catch (e) {
      if ((e as Error)?.name === "AbortError") return "cancelled";
    }
  }
  downloadAll(blobs, fileName);
  window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank", "noopener,noreferrer");
  return "downloaded";
}

/** అన్ని పేజీలు డౌన్‌లోడ్ (బ్రౌజర్ "ఎక్కువ ఫైళ్ళు" అనుమతి అడగవచ్చు) */
export function downloadAll(blobs: Blob[], fileName: (i: number) => string) {
  blobs.forEach((b, i) => setTimeout(() => downloadBlob(b, fileName(i)), i * 600));
}

export function downloadBlob(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

/* ─────────────────────────────────────────────────────────────────────────
   ఒక్కో అంశానికి ఒక్కటే పోస్టర్ (18 అంశాలు విడివిడిగా): పైన combined 3-పేజీల
   పోస్టర్ పక్కనే — దాన్ని మార్చకుండా. ప్రతి వరుసకూ దాని సొంత చిన్న 📥 బటన్,
   ఆ ఒక్క అంశం పోస్టర్‌ను మాత్రమే దించుకుంటుంది (TodayCard.tsx లో వాడతారు).
   ───────────────────────────────────────────────────────────────────────── */
export const TODAY_ITEM_ORDER = [
  "letter", "number", "guninta", "word", "sameta", "story", "poem", "gita",
  "sandhi", "samasa", "panchang", "tithi", "nakshatra", "vara", "samvatsara", "masa", "ritu", "ayana",
] as const;
export type TodayItemId = (typeof TODAY_ITEM_ORDER)[number];

const TODAY_ITEM_LABEL: Record<TodayItemId, string> = {
  letter: "అక్షరం", number: "అంకె", guninta: "హల్లుల గుణింతం", word: "ఈ రోజు పదం",
  sameta: "సామెత", story: "కథ", poem: "పద్యం", gita: "గీత",
  sandhi: "సంధి", samasa: "సమాసం", panchang: "పంచాంగం",
  tithi: "తిథి", nakshatra: "నక్షత్రం", vara: "వారం", samvatsara: "సంవత్సరం",
  masa: "మాసం", ritu: "ఋతువు", ayana: "ఆయనం",
};

/** ఈ అంశం ఈ రోజు పాఠంలో ఉందా (గీత/సామెత/కథ కొన్ని రోజులు ఉండకపోవచ్చు) */
export function todayItemAvailable(p: TodayPoster, id: TodayItemId): boolean {
  if (id === "sameta") return !!p.learning.sameta;
  if (id === "story") return !!p.learning.story;
  if (id === "poem") return !!p.poem;
  if (id === "gita") return !!p.learning.gita;
  return true;
}

export async function drawTodayItemPoster(p: TodayPoster, id: TodayItemId): Promise<Blob | null> {
  if (!todayItemAvailable(p, id)) return null;
  const fontOk = await loadPosterFont(p.font);
  const L = p.learning;
  const num = TODAY_ITEM_ORDER.indexOf(id) + 1;
  const label = TODAY_ITEM_LABEL[id];
  const lesson = lessonNumber();

  const [kids, logo, letterPic, wordPic, poet] = await Promise.all([
    loadImg("/cartoonkids1.png"),
    loadImg("/icons/icon-192.png"),
    id === "letter" && L.letter.picture ? loadImg(L.letter.picture.src) : Promise.resolve(null),
    id === "word" ? wordImg(L.word) : Promise.resolve(null),
    id === "poem" && p.poem ? loadImg("/CartoonStyle.png") : Promise.resolve(null),
  ]);

  type Kit = ReturnType<typeof makeKit>;
  type Part = { s: string; size: number; weight?: 400 | 700; color?: string; max: number };

  function makeKit(ctx: CanvasRenderingContext2D, K: number) {
    const z = (n: number) => Math.round(n * K);
    const maxW = W - PAD * 2;
    const F = (w: 400 | 700, px: number) => `${w} ${z(px)}px ${BODY}`;
    const D = (w: 400 | 700, px: number) => `${w} ${z(px)}px ${FONT}`;
    const tn = (s: string) => (p.teluguDigits ? toTeluguDigits(s) : s);
    const text = (s: string, x: number, y: number, font: string, color: string = C.ink, raw = false) => {
      if (!raw) s = tn(s);
      ctx.font = font;
      ctx.fillStyle = color;
      ctx.fillText(s, x, y);
    };
    const widthOf = (s: string, font: string, raw = false) => {
      ctx.font = font;
      return ctx.measureText(raw ? s : tn(s)).width;
    };
    const center = (s: string, cx: number, y: number, font: string, color: string = C.ink, raw = false) =>
      text(s, cx - widthOf(s, font, raw) / 2, y, font, color, raw);
    const wrapN = (s: string, w: number, font: string, max: number) => {
      s = tn(s);
      ctx.font = font;
      const ls = wrap(ctx, s, w);
      const shown = ls.slice(0, max);
      if (ls.length > max) shown[max - 1] = `${shown[max - 1]} …`;
      return shown;
    };
    const box = (x: number, y: number, w: number, h: number) => {
      ctx.fillStyle = C.paper;
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, 18);
      ctx.fill();
      ctx.strokeStyle = C.line;
      ctx.lineWidth = 2;
      ctx.stroke();
    };
    const drawFit = (im: HTMLImageElement, x: number, y: number, w: number, h: number) => {
      const r = Math.min(w / im.width, h / im.height);
      const iw = im.width * r;
      const ih = im.height * r;
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(x + (w - iw) / 2, y + (h - ih) / 2, iw, ih, 10);
      ctx.clip();
      ctx.drawImage(im, x + (w - iw) / 2, y + (h - ih) / 2, iw, ih);
      ctx.restore();
    };
    const heading = (hnum: number, hlabel: string, x: number, y: number) => {
      const r = z(26);
      ctx.fillStyle = C.accent;
      ctx.beginPath();
      ctx.arc(x + 22 + r, y + 18 + r, r, 0, Math.PI * 2);
      ctx.fill();
      center(String(hnum), x + 22 + r, y + 18 + r - z(16), F(700, 30), "#ffffff");
      text(hlabel, x + 34 + 2 * r, y + 18 + r - z(24), D(700, 42), C.accent);
      return y + 18 + 2 * r + z(20);
    };
    const strip = (y: number, snum: number, slabel: string, parts: Part[], img?: HTMLImageElement | null) => {
      const imgW = img ? z(240) : 0;
      const rows = parts.map((pt) => ({ ...pt, lines: wrapN(pt.s, maxW - 56 - imgW, F(pt.weight ?? 400, pt.size), pt.max) })).filter((r) => r.lines.length);
      const headH = 18 + z(52) + z(20);
      const bodyH = rows.reduce((k, r) => k + r.lines.length * (z(r.size) + z(16)) + z(10), 0);
      const imgH = img ? Math.round((img.height / img.width) * (imgW - 20)) : 0;
      const h = Math.max(headH + bodyH + 20, imgH ? imgH + 40 : 0);
      box(PAD, y, maxW, h);
      if (img) drawFit(img, PAD + maxW - imgW, y + h - imgH - 16, imgW - 20, imgH);
      let yy = heading(snum, slabel, PAD, y);
      for (const r of rows) {
        r.lines.forEach((l) => {
          text(l, PAD + 28, yy, F(r.weight ?? 400, r.size), r.color ?? C.ink);
          yy += z(r.size) + z(16);
        });
        yy += z(10);
      }
      return h;
    };
    return { z, maxW, F, D, text, widthOf, center, wrapN, box, drawFit, heading, strip };
  }

  function header(ctx: CanvasRenderingContext2D): number {
    const k = makeKit(ctx, 1);
    const kW = 260;
    const kH = kids ? Math.round((kids.height / kids.width) * kW) : 0;
    if (kids) ctx.drawImage(kids, W - kW - 24, 26, kW, kH);
    const title = "ఈ రోజు తెలుగు నేర్చుకుందాం";
    let t = 58;
    while (t > 34 && k.widthOf(title, k.D(700, t)) > W - PAD - kW - 44) t -= 2;
    k.text(title, PAD, 34, k.D(700, t), C.accent);
    let bx = PAD;
    if (logo) {
      ctx.drawImage(logo, PAD, 112, 46, 46);
      bx += 58;
    }
    k.text(`రత్నాలబాల · పాఠం ${lesson}`, bx, 114, k.F(700, 34));
    k.text(p.dateLine, PAD, 170, k.F(700, 32), C.muted);
    const pw = k.widthOf(`${fontOk ? p.font.label : "నోటో సాన్స్ తెలుగు"}`, k.F(700, 26)) + 32;
    ctx.fillStyle = C.soft;
    ctx.beginPath();
    ctx.roundRect(PAD, 226, pw, 48, 24);
    ctx.fill();
    k.text(fontOk ? p.font.label : "నోటో సాన్స్ తెలుగు", PAD + 16, 234, k.F(700, 26), C.accent);
    const y = Math.max(296, 26 + kH + 20);
    ctx.fillStyle = C.accent;
    ctx.fillRect(PAD, y, W - PAD * 2, 4);
    return y + 28;
  }

  const FOOT = p.teluguDigits ? 158 : 96;
  function footer(ctx: CanvasRenderingContext2D, total: number) {
    const k = makeKit(ctx, 1);
    ctx.fillStyle = C.band;
    ctx.fillRect(0, total - FOOT, W, FOOT);
    if (p.teluguDigits) {
      const key = Array.from({ length: 10 }, (_, d) => `${toTeluguDigits(String(d))}=${d}`).join("   ");
      k.center(`తెలుగు అంకెలు:  ${key}`, W / 2, total - FOOT + 20, k.F(700, 30), "#ffe7a8", true);
    }
    k.center(`చదవండి · వినండి · నేర్చుకోండి — ${p.site}`, W / 2, total - 68, k.F(700, 32), "#ffffff", true);
  }

  type Body = (ctx: CanvasRenderingContext2D, k: Kit, y: number) => number;

  const body: Body = (ctx, k, y0) => {
    const { maxW, z, F, D, text, center, wrapN, box, drawFit, heading, strip } = k;
    let y = y0;

    if (id === "letter") {
      const rowH = z(440);
      box(PAD, y, maxW, rowH);
      const ty = heading(num, label, PAD, y);
      let rx = PAD + 28;
      const picW = z(230);
      if (letterPic) {
        drawFit(letterPic, PAD + 24, ty, picW, rowH - (ty - y) - 24);
        rx = PAD + 24 + picW + 24;
      }
      text(L.letter.letter, rx, ty, F(700, 150));
      text(L.letter.kind, rx, ty + z(180), F(700, 38), C.muted);
      if (L.letter.note) wrapN(L.letter.note, maxW - (rx - PAD) - 24, F(400, 32), 3).forEach((l, i) => text(l, rx, ty + z(240) + i * z(44), F(400, 32), C.muted));
      y += rowH;
    } else if (id === "number") {
      const rowH = z(380);
      box(PAD, y, maxW, rowH);
      const ty = heading(num, label, PAD, y);
      const n = L.number.n;
      center(`${L.number.te} = ${n}`, PAD + maxW / 2, ty + z(10), F(700, 110), C.ink, true);
      center(L.number.word, PAD + maxW / 2, ty + z(160), F(700, 56), C.accent);
      if (n <= 20) {
        const r = z(15);
        const per = 10;
        const rowsN = Math.ceil(n / per);
        for (let i = 0; i < n; i++) {
          const row = Math.floor(i / per);
          const inRow = Math.min(per, n - row * per);
          const cx = PAD + maxW / 2 - ((inRow - 1) * (r * 2 + 10)) / 2 + (i % per) * (r * 2 + 10);
          const cy = y + rowH - z(40) - (rowsN - 1 - row) * (r * 2 + 10);
          ctx.fillStyle = "#e05a2b";
          ctx.beginPath();
          ctx.arc(cx, cy, r, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      y += rowH;
    } else if (id === "guninta") {
      const gH = z(100) + 2 * z(90) + 20;
      box(PAD, y, maxW, gH);
      const ty = heading(num, `${label} · ${L.guninta.base}`, PAD, y);
      const cell = (maxW - 48) / 8;
      L.guninta.forms.forEach((f, i) => center(f, PAD + 24 + (i % 8) * cell + cell / 2, ty + Math.floor(i / 8) * z(90), F(700, 60)));
      y += gH;
    } else if (id === "word") {
      const EMOJI = '"Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif';
      const mainEmoji = WORD_EMOJI[L.word];
      const pic = z(260);
      const h = z(100) + Math.max(pic, z(180)) + 30;
      box(PAD, y, maxW, h);
      const ty = heading(num, label, PAD, y);
      let tx = PAD + 28;
      if (wordPic) {
        drawFit(wordPic, PAD + 24, ty, pic, pic);
        tx = PAD + 24 + pic + 28;
      } else if (mainEmoji) {
        ctx.textBaseline = "middle";
        center(mainEmoji, PAD + 24 + pic / 2, ty + pic / 2, `${z(170)}px ${EMOJI}`);
        ctx.textBaseline = "top";
        tx = PAD + 24 + pic + 28;
      }
      text(L.word, tx, ty + z(10), D(700, 100));
      if (L.wordParts.length > 1) text(L.wordParts.join(" + "), tx, ty + z(130), F(700, 36), C.muted);
      y += h;
    } else {
      const parts: Part[] = (() => {
        switch (id) {
          case "sameta":
            return [
              { s: L.sameta!.text, size: 48, weight: 700, max: 3 },
              { s: `అర్థం: ${L.sameta!.meaning}`, size: 36, color: C.muted, max: 4 },
            ];
          case "story":
            return [
              { s: L.story!.title, size: 42, weight: 700, max: 2 },
              { s: L.story!.text, size: 32, max: 8 },
              ...(L.story!.moral ? [{ s: `నీతి: ${L.story!.moral}`, size: 36, weight: 700 as const, max: 3 }] : []),
            ];
          case "poem":
            return [
              { s: p.poem!.title, size: 40, weight: 700, max: 2 },
              { s: p.poem!.text, size: 36, max: 10 },
              { s: "— మిరియాల వెంకటరత్నం", size: 30, color: C.muted, max: 1 },
            ];
          case "gita":
            return [
              ...(L.gita!.speaker ? [{ s: L.gita!.speaker, size: 34, weight: 700 as const, color: C.accent, max: 1 }] : []),
              { s: L.gita!.ref, size: 30, color: C.muted, max: 1 },
              { s: L.gita!.sloka, size: 38, weight: 700, max: 5 },
              ...(L.gita!.meaning ? [{ s: `భావం: ${L.gita!.meaning}`, size: 34, color: C.muted, max: 6 }] : []),
            ];
          case "sandhi":
            return [
              { s: `${L.sandhi.before} = ${L.sandhi.after}`, size: 46, weight: 700, max: 1 },
              ...(L.sandhi.meaning ? [{ s: `అర్థం: ${L.sandhi.meaning}`, size: 36, weight: 700 as const, max: 2 }] : []),
              { s: L.sandhi.rule, size: 32, color: C.muted, max: 4 },
            ];
          case "samasa":
            return [
              { s: L.samasa.samasa, size: 46, weight: 700, max: 1 },
              { s: `విగ్రహం: ${L.samasa.vigraha}`, size: 36, weight: 700, max: 2 },
              ...(L.samasa.definition ? [{ s: L.samasa.definition, size: 32, color: C.muted, max: 4 }] : []),
            ];
          case "panchang":
            return [
              ...p.panchangLines.map((l) => ({ s: l, size: 36, max: 2 })),
              ...(p.festival ? [{ s: `✨ ${p.festival}`, size: 38, weight: 700 as const, color: C.accent, max: 2 }] : []),
            ];
          case "tithi":
            return [{ s: p.day.tithi, size: 70, weight: 700, max: 1 }, { s: `${p.day.paksha} · ${p.day.tithiEnd}`, size: 34, color: C.muted, max: 2 }];
          case "nakshatra":
            return [{ s: p.day.nak, size: 70, weight: 700, max: 1 }, { s: p.day.nakEnd, size: 34, color: C.muted, max: 2 }];
          case "vara":
            return [{ s: p.day.vara, size: 70, weight: 700, max: 1 }, { s: p.dateLine, size: 34, color: C.muted, max: 1 }];
          case "samvatsara":
            return [{ s: `శ్రీ ${p.day.samvatsara}`, size: 60, weight: 700, max: 1 }, { s: "నామ సంవత్సరం", size: 34, color: C.muted, max: 1 }];
          case "masa":
            return [{ s: p.day.masa, size: 70, weight: 700, max: 1 }, { s: `${p.day.masa} మాసం`, size: 34, color: C.muted, max: 1 }];
          case "ritu":
            return [{ s: p.day.ritu, size: 70, weight: 700, max: 1 }, { s: `${p.day.ritu} ఋతువు`, size: 34, color: C.muted, max: 1 }];
          case "ayana":
            return [
              { s: p.day.ayana, size: 60, weight: 700, max: 1 },
              { s: p.day.ayana.startsWith("ఉత్తర") ? "సూర్యుడు ఉత్తరం వైపు" : "సూర్యుడు దక్షిణం వైపు", size: 34, color: C.muted, max: 2 },
            ];
          default:
            return [];
        }
      })();
      const img = id === "poem" ? poet : undefined;
      y += strip(y, num, label, parts, img);
    }
    return y;
  };

  const cv = document.createElement("canvas");
  const MAXH = 2000;
  cv.width = Math.round(W * S);
  cv.height = Math.round(MAXH * S);
  const ctx = cv.getContext("2d");
  if (!ctx) return null;
  ctx.scale(S, S);
  ctx.imageSmoothingQuality = "high";
  ctx.textBaseline = "top";
  let end = 0;
  for (const K of [1.3, 1.2, 1.1, 1.0, 0.92, 0.85, 0.78]) {
    ctx.fillStyle = C.paper;
    ctx.fillRect(0, 0, W, MAXH);
    const top = header(ctx);
    end = body(ctx, makeKit(ctx, K), top);
    if (end + FOOT <= H) break;
  }
  const total = Math.min(MAXH, Math.max(H, end + FOOT));
  footer(ctx, total);
  const out = document.createElement("canvas");
  out.width = Math.round(W * S);
  out.height = Math.round(total * S);
  out.getContext("2d")?.drawImage(cv, 0, 0);
  return new Promise((res) => out.toBlob((b) => res(b), "image/png"));
}
