"use client";

// ─────────────────────────────────────────────────────────────────────────────
// "ఈ రోజు తెలుగు నేర్చుకుందాం" — ముఖ పేజీలో రోజుకొకటి: పంచాంగం, అక్షరం, గుణింతం,
// పదం, సంధి, సమాసం, సామెత, గీత, కథ, పద్యం (ఏం ఎంచుకోవాలో: lib/todayLearning.ts).
//
// యాదృచ్ఛికం కాదు, వరుస (sequence): రోజు సంఖ్య (1 జనవరి 1970 నుంచి ఎన్నో రోజు)
// ప్రకారం జాబితాలో తర్వాతిది. కాబట్టి:
//   • ఈ రోజు అందరికీ అదే (WhatsApp లో పంపిన పోస్టర్, తెరిచిన పేజీ ఒకటే)
//   • రోజూ కొత్తది; జాబితా అంతా అయిపోయాకే మళ్ళీ మొదటిది — అన్ని మాలల data కవర్ అవుతుంది
// పోస్టర్: HD 1890 px వెడల్పు PNG (WhatsApp, Status), బ్రౌజర్‌లోనే (canvas). ఏదీ server కి వెళ్ళదు.
// ─────────────────────────────────────────────────────────────────────────────
import { POSTER_FONTS, type PosterFont } from "./posterFonts";
import { wordPicture, vachakamPicture } from "./letterWords";

/** స్థానిక తేదీ ప్రకారం రోజు సంఖ్య (అర్ధరాత్రి మారుతుంది) */
export function dayNumber(d = new Date()): number {
  return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86_400_000);
}

/** పాఠాల మొదటి రోజు: 4 డిసెంబర్ 2026 — ఆ రోజు అక్షరమాల "అ", మొదటి పదం, గీత 1.1 …
 *  అక్కడి నుంచి రోజుకొకటి ముందుకు. */
export const LESSON_START_DAY = dayNumber(new Date(2026, 11, 4));

/** జాబితాలో ఈ రోజుది (వరుసగా, పాఠాల మొదటి రోజు నుంచి) */
export function pickForDay<T>(list: readonly T[], day: number, offset = 0): T | undefined {
  if (!list.length) return undefined;
  const n = day - LESSON_START_DAY + offset;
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
  panchangLines: string[]; // శ్రీ పరాభవ … / తిథి … / సూర్యోదయం …
  festival?: string;
  /** పంచాంగం ఏ ఊరికి (సూర్యోదయం, రాహుకాలం ఊరిని బట్టి మారతాయి) */
  city?: string;
  learning: import("./todayLearning").Learning;
  poem?: { title: string; text: string };
  site: string;
};

// వెడల్పు 1080; ఎత్తు కంటెంట్‌ను బట్టి (కనీసం 1920 = WhatsApp Status) — ఏ భాగమూ వదలకుండా
const W = 1080;
const H = 1920;
// iPhone Safari: canvas ≤ 16.7M pixels → 1890 × (4700×1.75) = 15.5M సరిపోతుంది
const H_MAX = 4700;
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
async function loadPosterFont(f: PosterFont) {
  await loadFace("RB Poster Telugu", "NotoSansTelugu-Regular.woff2");
  const ok = await loadFace(`RB Poster ${f.value}`, f.file);
  FONT = ok ? `"RB Poster ${f.value}", ${FALLBACK}` : FALLBACK;
  return ok;
}

function wrap(ctx: CanvasRenderingContext2D, text: string, maxW: number): string[] {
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
const C = { paper: "#ffffff", ink: "#111111", muted: "#333333", accent: "#1f4e8c", line: "#c9c9c9", soft: "#f3f6fa", band: "#1f4e8c" };

/** బొమ్మ లోడ్ (లేకపోతే null — పోస్టర్ అది లేకుండానే) */
function loadImg(src: string): Promise<HTMLImageElement | null> {
  return new Promise((res) => {
    const im = new Image();
    im.onload = () => res(im);
    im.onerror = () => res(null);
    im.src = src;
  });
}
/** మిగతా అక్షరాలన్నీ నోటో — స్పష్టంగా, అందరూ చదవగలిగేలా */
const BODY = FALLBACK;
/** HD: 1890 px వెడల్పు (లెక్కలన్నీ 1080 లో, గీసేటప్పుడు ×1.75) */
const S = 1.75;

/** పదం బొమ్మ: ముందు కార్టూన్ (public/words), లేకపోతే పాత వాచకం బొమ్మ (అరటి, వీణ …) */
async function wordImg(w: string): Promise<HTMLImageElement | null> {
  const v = vachakamPicture(w);
  return (await loadImg(wordPicture(w))) ?? (v ? loadImg(v.src) : null);
}

export async function drawTodayPoster(p: TodayPoster): Promise<Blob | null> {
  // రెండు ఫాంట్లు మాత్రమే: ఈ రోజు ఫాంట్ (పెద్ద శీర్షిక, ఈ రోజు పదం), మిగతాదంతా నోటో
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

  const cv = document.createElement("canvas");
  cv.width = Math.round(W * S);
  cv.height = Math.round(H_MAX * S);
  const ctx = cv.getContext("2d");
  if (!ctx) return null;
  ctx.scale(S, S);
  ctx.imageSmoothingQuality = "high";
  ctx.textBaseline = "top";
  const maxW = W - PAD * 2;
  const F = (w: 400 | 700, px: number) => `${w} ${px}px ${BODY}`;
  const D = (w: 400 | 700, px: number) => `${w} ${px}px ${FONT}`;
  const text = (s: string, x: number, y: number, font: string, color: string = C.ink) => {
    ctx.font = font;
    ctx.fillStyle = color;
    ctx.fillText(s, x, y);
  };
  const widthOf = (s: string, font: string) => {
    ctx.font = font;
    return ctx.measureText(s).width;
  };
  const center = (s: string, cx: number, y: number, font: string, color: string = C.ink) => text(s, cx - widthOf(s, font) / 2, y, font, color);
  const wrapN = (s: string, w: number, font: string, max: number) => {
    ctx.font = font;
    const ls = wrap(ctx, s, w);
    const shown = ls.slice(0, max);
    if (ls.length > max) shown[max - 1] = `${shown[max - 1]} …`;
    return shown;
  };
  const box = (x: number, y: number, w: number, h: number) => {
    ctx.fillStyle = C.paper;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 16);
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
  let n = 1;
  const heading = (label: string, x: number, y: number) => {
    ctx.fillStyle = C.accent;
    ctx.beginPath();
    ctx.arc(x + 40, y + 34, 20, 0, Math.PI * 2);
    ctx.fill();
    center(String(n++), x + 40, y + 20, F(700, 24), "#ffffff");
    text(label, x + 72, y + 16, F(700, 32), C.accent);
  };

  ctx.fillStyle = C.paper;
  ctx.fillRect(0, 0, W, H_MAX);

  // ── పై భాగం: శీర్షిక (ఒకే line), పేరు + పాఠం సంఖ్య + తేదీ; కార్టూన్ కుడి మూల ──
  const kW = 300;
  const kH = kids ? Math.round((kids.height / kids.width) * kW) : 0;
  if (kids) ctx.drawImage(kids, W - kW - 20, 22, kW, kH);
  const titleW = W - PAD - kW - 40;
  const title = "ఈ రోజు తెలుగు నేర్చుకుందాం";
  let tSize = 56;
  while (tSize > 34 && widthOf(title, D(700, tSize)) > titleW) tSize -= 2;
  text(title, PAD, 34, D(700, tSize), C.accent);
  const lesson = dayNumber() - LESSON_START_DAY + 1;
  let bx = PAD;
  if (logo) {
    ctx.drawImage(logo, PAD, 110, 44, 44);
    bx += 56;
  }
  text(`రత్నాలబాల · పాఠం ${lesson}`, bx, 112, F(700, 32));
  text(p.dateLine, PAD, 166, F(700, 32), C.muted);
  {
    const fl = `ఈ రోజు ఫాంట్: ${fontOk ? p.font.label : "నోటో సాన్స్ తెలుగు"}`;
    const lw = widthOf(fl, F(700, 26)) + 32;
    ctx.fillStyle = C.soft;
    ctx.beginPath();
    ctx.roundRect(PAD, 222, lw, 46, 23);
    ctx.fill();
    text(fl, PAD + 16, 230, F(700, 26), C.accent);
  }
  let y = Math.max(290, kH + 50);
  ctx.fillStyle = C.accent;
  ctx.fillRect(PAD, y, maxW, 4);
  y += 26;
  const GAP = 20;
  const half = (maxW - GAP) / 2;

  // వరుస: 1 అక్షరం → 2 అంకె → 3 గుణింతం → 4 పదం → 5 సామెత → 6 కథ → 7 పద్యం → 8 గీత → 9 సంధి → 10 సమాసం → 11 పంచాంగం

  // ── 1 అక్షరం | 2 అంకె ──
  const rowH = 400;
  box(PAD, y, half, rowH);
  heading("అక్షరం", PAD, y);
  {
    let rx = PAD + 28;
    if (letterPic) {
      drawFit(letterPic, PAD + 20, y + 74, 200, rowH - 94);
      rx = PAD + 240;
    }
    text(L.letter.letter, rx, y + 76, F(700, 120));
    text(L.letter.kind, rx, y + 230, F(700, 32), C.muted);
    const ex = [L.word, ...L.related].slice(0, 2).join(", ");
    wrapN(`ఉదా: ${ex}`, PAD + half - rx - 14, F(700, 30), 2).forEach((l, i) => text(l, rx, y + 280 + i * 44, F(700, 30)));
  }
  const nx = PAD + half + GAP;
  box(nx, y, half, rowH);
  heading("అంకె", nx, y);
  {
    const k = L.number.n;
    center(`${L.number.te} = ${k}`, nx + half / 2, y + 78, F(700, 96));
    center(L.number.word, nx + half / 2, y + 210, F(700, 50), C.accent);
    // లెక్కపెట్టడానికి చుక్కలు (20 వరకు, వరుసకు 10)
    if (k <= 20) {
      const r = 13;
      const per = 10;
      const rowsN = Math.ceil(k / per);
      for (let i = 0; i < k; i++) {
        const row = Math.floor(i / per);
        const inRow = Math.min(per, k - row * per);
        const cx = nx + half / 2 - ((inRow - 1) * (r * 2 + 8)) / 2 + (i % per) * (r * 2 + 8);
        const cy = y + rowH - 40 - (rowsN - 1 - row) * (r * 2 + 8);
        ctx.fillStyle = "#e05a2b";
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  y += rowH + GAP;

  // ── 3 గుణింతం ──
  const gH = 230;
  box(PAD, y, maxW, gH);
  heading(`హల్లుల గుణింతం · ${L.guninta.base}`, PAD, y);
  const cell = (maxW - 48) / 8;
  L.guninta.forms.forEach((f, i) => center(f, PAD + 24 + (i % 8) * cell + cell / 2, y + 76 + Math.floor(i / 8) * 72, F(700, 50)));
  y += gH + GAP;

  // ── పట్టీ: సంఖ్య + శీర్షిక + వాక్యాలు (+ కుడివైపు బొమ్మ) ──
  type Part = { s: string; size: number; weight?: 400 | 700; color?: string; max: number };
  const strip = (label: string, parts: Part[], img?: HTMLImageElement | null) => {
    const imgW = img ? 220 : 0;
    const rows = parts.map((pt) => ({ ...pt, lines: wrapN(pt.s, maxW - 56 - imgW, F(pt.weight ?? 400, pt.size), pt.max) })).filter((r) => r.lines.length);
    const imgH = img ? Math.round((img.height / img.width) * (imgW - 20)) : 0;
    const h = Math.max(74 + rows.reduce((k, r) => k + r.lines.length * (r.size + 14) + 8, 0) + 12, imgH ? imgH + 30 : 0);
    box(PAD, y, maxW, h);
    if (img) ctx.drawImage(img, PAD + maxW - imgW, y + h - imgH - 10, imgW - 20, imgH);
    heading(label, PAD, y);
    let yy = y + 74;
    for (const r of rows) {
      r.lines.forEach((l) => {
        text(l, PAD + 28, yy, F(r.weight ?? 400, r.size), r.color ?? C.ink);
        yy += r.size + 14;
      });
      yy += 8;
    }
    y += h + GAP;
  };

  // ── 4 పదం: బొమ్మ ఉంటేనే బొమ్మ (ఖాళీ పెట్టెలు లేవు) ──
  {
    const relLabel = L.letter.note && /మధ్యలో|లేవు/.test(L.letter.note) ? `"${L.letter.letter}" ఉన్న ఇంకొన్ని పదాలు` : `"${L.letter.letter}" తో ఇంకొన్ని పదాలు`;
    const anyRel = relPics.some(Boolean);
    const topH = wordPic ? 74 + 200 + 16 : 74 + 150;
    const relLines = anyRel ? [] : wrapN(L.related.join("  ·  "), maxW - 56, F(700, 36), 2);
    const relH = !L.related.length ? 0 : anyRel ? 50 + 150 + 60 : 50 + relLines.length * 52;
    const h = topH + relH + 12;
    box(PAD, y, maxW, h);
    heading("ఈ రోజు పదం", PAD, y);
    let tx = PAD + 28;
    if (wordPic) {
      drawFit(wordPic, PAD + 24, y + 74, 200, 200);
      tx = PAD + 252;
    }
    text(L.word, tx, y + 80, D(700, 84));
    if (L.wordParts.length > 1) text(L.wordParts.join(" + "), tx, y + (wordPic ? 200 : 180), F(700, 32), C.muted);
    if (L.related.length) {
      const ry = y + topH;
      ctx.fillStyle = C.line;
      ctx.fillRect(PAD + 24, ry - 8, maxW - 48, 2);
      text(relLabel, PAD + 28, ry + 4, F(700, 28), C.muted);
      if (anyRel) {
        const cw = (maxW - 48) / L.related.length;
        L.related.forEach((w, i) => {
          const cx = PAD + 24 + i * cw;
          const im = relPics[i];
          const fs = widthOf(w, F(700, 32)) > cw - 8 ? 26 : 32;
          if (im) {
            drawFit(im, cx + 8, ry + 50, cw - 16, 150);
            center(w, cx + cw / 2, ry + 210, F(700, fs));
          } else center(w, cx + cw / 2, ry + 110, F(700, fs + 4));
        });
      } else relLines.forEach((l, i) => text(l, PAD + 28, ry + 50 + i * 52, F(700, 36)));
    }
    y += h + GAP;
  }

  // ── 5 సామెత (అర్థంతో) ──
  if (L.sameta)
    strip("సామెత", [
      { s: L.sameta.text, size: 36, weight: 700, max: 3 },
      { s: `అర్థం: ${L.sameta.meaning}`, size: 30, color: C.muted, max: 2 },
    ]);

  // ── 6 కథ: శీర్షిక + నీతి (పూర్తి కథ సైట్‌లో) ──
  if (L.story)
    strip(`కథ · ${L.story.title}`, [
      ...(L.story.moral ? [{ s: `నీతి: ${L.story.moral}`, size: 34, weight: 700 as const, max: 2 }] : [{ s: L.story.text, size: 30, max: 2 }]),
      { s: "పూర్తి కథ: రత్నాలబాల → కథామాల", size: 26, color: C.muted, max: 1 },
    ]);

  // ── 7 పద్యం ──
  if (p.poem)
    strip(`పద్యం · ${p.poem.title}`, [
      { s: p.poem.text, size: 32, max: 8 },
      { s: "— మిరియాల వెంకటరత్నం", size: 28, color: C.muted, max: 1 },
    ], poet);

  // ── 8 గీత ──
  if (L.gita)
    strip(`గీత · ${L.gita.ref}`, [
      ...(L.gita.speaker ? [{ s: L.gita.speaker, size: 30, weight: 700 as const, color: C.accent, max: 1 }] : []),
      { s: L.gita.sloka, size: 32, weight: 700, max: 4 },
      ...(L.gita.meaning ? [{ s: `భావం: ${L.gita.meaning}`, size: 30, color: C.muted, max: 4 }] : []),
    ]);

  // ── 9 సంధి, 10 సమాసం ──
  strip(`సంధి · ${L.sandhi.name}`, [
    { s: `${L.sandhi.before} = ${L.sandhi.after}`, size: 38, weight: 700, max: 1 },
    ...(L.sandhi.meaning ? [{ s: `అర్థం: ${L.sandhi.meaning}`, size: 30, weight: 700 as const, max: 1 }] : []),
    { s: L.sandhi.rule, size: 28, color: C.muted, max: 2 },
  ]);
  strip(`సమాసం · ${L.samasa.name}`, [
    { s: L.samasa.samasa, size: 38, weight: 700, max: 1 },
    { s: `విగ్రహం: ${L.samasa.vigraha}`, size: 30, weight: 700, max: 2 },
    ...(L.samasa.definition ? [{ s: L.samasa.definition, size: 28, color: C.muted, max: 2 }] : []),
  ]);

  // ── 11 పంచాంగం (చివర, ఊరి పేరుతో) ──
  strip(`పంచాంగం${p.city ? ` · ${p.city}` : ""}`, [
    ...p.panchangLines.map((l) => ({ s: l, size: 30, max: 2 })),
    ...(p.festival ? [{ s: `✨ ${p.festival}`, size: 32, weight: 700 as const, color: C.accent, max: 1 }] : []),
  ]);

  // ── అడుగు పట్టీ ──
  const total = Math.min(H_MAX, Math.max(H, y + 100));
  ctx.fillStyle = C.paper;
  ctx.fillRect(0, y, W, total - y);
  ctx.fillStyle = C.band;
  ctx.fillRect(0, total - 90, W, 90);
  center(`చదవండి · వినండి · నేర్చుకోండి — ${p.site}`, W / 2, total - 66, F(700, 32), "#ffffff");

  const out = document.createElement("canvas");
  out.width = Math.round(W * S);
  out.height = Math.round(total * S);
  out.getContext("2d")?.drawImage(cv, 0, 0);
  return new Promise((res) => out.toBlob((b) => res(b), "image/png"));
}

/** ఫోన్‌లో: share sheet (WhatsApp ఎంచుకోవచ్చు). లేకపోతే: PNG డౌన్‌లోడ్ + WhatsApp లో సందేశం */
export async function sharePoster(blob: Blob, text: string, fileName: string): Promise<"shared" | "downloaded" | "cancelled"> {
  const file = new File([blob], fileName, { type: "image/png" });
  const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean };
  if (nav.share && nav.canShare?.({ files: [file] })) {
    try {
      await nav.share({ files: [file], text });
      return "shared";
    } catch (e) {
      if ((e as Error)?.name === "AbortError") return "cancelled";
    }
  }
  downloadBlob(blob, fileName);
  window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank", "noopener,noreferrer");
  return "downloaded";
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
