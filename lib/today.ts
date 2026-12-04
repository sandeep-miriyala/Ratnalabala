"use client";

// ─────────────────────────────────────────────────────────────────────────────
// "ఈ రోజు తెలుగు నేర్చుకుందాం" — ముఖ పేజీలో రోజుకొకటి: పంచాంగం, అక్షరం, గుణింతం,
// పదం, సంధి, సమాసం, సామెత, గీత, కథ, పద్యం (ఏం ఎంచుకోవాలో: lib/todayLearning.ts).
//
// యాదృచ్ఛికం కాదు, వరుస (sequence): రోజు సంఖ్య (1 జనవరి 1970 నుంచి ఎన్నో రోజు)
// ప్రకారం జాబితాలో తర్వాతిది. కాబట్టి:
//   • ఈ రోజు అందరికీ అదే (WhatsApp లో పంపిన పోస్టర్, తెరిచిన పేజీ ఒకటే)
//   • రోజూ కొత్తది; జాబితా అంతా అయిపోయాకే మళ్ళీ మొదటిది — అన్ని మాలల data కవర్ అవుతుంది
// పోస్టర్: HD 2160 px వెడల్పు PNG (WhatsApp, Status), బ్రౌజర్‌లోనే (canvas). ఏదీ server కి వెళ్ళదు.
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
  learning: import("./todayLearning").Learning;
  poem?: { title: string; text: string };
  site: string;
};

// వెడల్పు 1080; ఎత్తు కంటెంట్‌ను బట్టి (కనీసం 1920 = WhatsApp Status) — ఏ భాగమూ వదలకుండా
const W = 1080;
const H = 1920;
const H_MAX = 4200;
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

/** రంగులు: తెల్ల కాగితం, నల్ల అక్షరాలు — మామూలు, స్పష్టమైన పోస్టర్ */
const C = { paper: "#ffffff", ink: "#111111", muted: "#444444", line: "#c9c9c9", soft: "#f5f5f5", slot: "#9a9a9a", band: "#1f1f1f" };

/** బొమ్మ లోడ్ (లేకపోతే null — పోస్టర్ అది లేకుండానే) */
function loadImg(src: string): Promise<HTMLImageElement | null> {
  return new Promise((res) => {
    const im = new Image();
    im.onload = () => res(im);
    im.onerror = () => res(null);
    im.src = src;
  });
}
/** అక్షరం, గుణింతం, అంకె ఎప్పుడూ నోటోలో — పిల్లలు నేర్చుకునే ఆకారం మామూలుగా ఉండాలి */
const BODY = FALLBACK;
/** HD: 2160 px వెడల్పు (లెక్కలన్నీ 1080 లో, గీసేటప్పుడు ×2) */
const S = 2;

/** పదం బొమ్మ: ముందు కార్టూన్ (public/words), లేకపోతే పాత వాచకం బొమ్మ (అరటి, వీణ …) */
async function wordImg(w: string): Promise<HTMLImageElement | null> {
  const v = vachakamPicture(w);
  return (await loadImg(wordPicture(w))) ?? (v ? loadImg(v.src) : null);
}

export async function drawTodayPoster(p: TodayPoster): Promise<Blob | null> {
  // శీర్షికలు రామభద్ర, మామూలు అక్షరాలు మండలి, ఈ రోజు ఫాంట్ పెద్ద శీర్షిక / పదానికి మాత్రమే
  const [fontOk, bodyOk, headOk] = await Promise.all([
    loadPosterFont(p.font),
    loadFace("RB Poster Mandali", "Mandali-Regular.otf"),
    loadFace("RB Poster Ramabhadra", "Ramabhadra.otf"),
  ]);
  const L = p.learning;
  const [kids, poet, letterPic, wordPic, ...relPics] = await Promise.all([
    loadImg("/cartoonkids1.png"),
    p.poem ? loadImg("/CartoonStyle.png") : Promise.resolve(null),
    L.letter.picture ? loadImg(L.letter.picture.src) : Promise.resolve(null),
    wordImg(L.word),
    ...L.related.map(wordImg),
  ]);

  // పొడవైన కాన్వాస్ మీద గీసి, చివరికి కంటెంట్ ఎత్తుకు కత్తిరిస్తాం
  const cv = document.createElement("canvas");
  cv.width = W * S;
  cv.height = H_MAX * S;
  const ctx = cv.getContext("2d");
  if (!ctx) return null;
  ctx.scale(S, S);
  ctx.imageSmoothingQuality = "high";
  ctx.textBaseline = "top";
  const maxW = W - PAD * 2;
  const BODYF = bodyOk ? `"RB Poster Mandali", ${FALLBACK}` : FALLBACK;
  const F = (w: 400 | 700, px: number) => `${w} ${px}px ${BODYF}`;
  const D = (w: 400 | 700, px: number) => `${w} ${px}px ${FONT}`;
  const Hd = (px: number) => `400 ${px}px ${headOk ? `"RB Poster Ramabhadra", ${FALLBACK}` : FALLBACK}`;
  const N = (px: number) => `700 ${px}px ${BODY}`;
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
  /** బొమ్మ (పెట్టెలో సరిపోయేలా) లేదా ఖాళీ బొమ్మ స్థానం (చుక్కల గీత) */
  const picSlot = (im: HTMLImageElement | null, x: number, y: number, w: number, h: number, hint: string) => {
    if (im) {
      const r = Math.min(w / im.width, h / im.height);
      const iw = im.width * r;
      const ih = im.height * r;
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(x + (w - iw) / 2, y + (h - ih) / 2, iw, ih, 10);
      ctx.clip();
      ctx.drawImage(im, x + (w - iw) / 2, y + (h - ih) / 2, iw, ih);
      ctx.restore();
      return;
    }
    ctx.fillStyle = C.soft;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 10);
    ctx.fill();
    ctx.setLineDash([8, 8]);
    ctx.strokeStyle = C.slot;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.setLineDash([]);
    center(hint, x + w / 2, y + h / 2 - 40, N(54), "#bdbdbd");
    center("బొమ్మ", x + w / 2, y + h - 34, F(400, 20), C.slot);
  };
  let n = 1;
  const num = (x: number, yy: number) => {
    ctx.fillStyle = C.ink;
    ctx.beginPath();
    ctx.arc(x + 18, yy + 18, 18, 0, Math.PI * 2);
    ctx.fill();
    center(String(n++), x + 18, yy + 6, N(22), "#ffffff");
  };
  const heading = (label: string, x: number, y: number) => {
    num(x + 20, y + 14);
    text(label, x + 66, y + 14, Hd(30));
  };
  const first = (w: string) => w.match(/^\S్\S|^\S[ా-ౖఁ-ః]*/)?.[0] ?? w[0];

  ctx.fillStyle = C.paper;
  ctx.fillRect(0, 0, W, H_MAX);

  // ── పై భాగం: శీర్షిక ఎడమ, కార్టూన్ కుడి మూల ──
  const kW = 330;
  const kH = kids ? Math.round((kids.height / kids.width) * kW) : 0;
  if (kids) ctx.drawImage(kids, W - kW - 24, 20, kW, kH);
  text("ఈ రోజు తెలుగు", PAD, 28, D(700, 58));
  text("నేర్చుకుందాం", PAD, 100, D(700, 58));
  text(`రత్నాలబాల · ${p.dateLine}`, PAD, 180, F(700, 28), C.muted);
  const fontLabel = `ఫాంట్: ${fontOk ? p.font.label : "నోటో సాన్స్ తెలుగు"}`;
  {
    const lw = widthOf(fontLabel, F(700, 24)) + 28;
    ctx.fillStyle = C.soft;
    ctx.beginPath();
    ctx.roundRect(PAD, 224, lw, 40, 20);
    ctx.fill();
    ctx.strokeStyle = C.line;
    ctx.stroke();
    text(fontLabel, PAD + 14, 230, F(700, 24));
  }
  let y = Math.max(284, kH + 40);
  ctx.fillStyle = C.ink;
  ctx.fillRect(PAD, y, maxW, 3);
  y += 24;
  const GAP = 18;
  const half = (maxW - GAP) / 2;

  // వరుస: 1 అక్షరం → 2 అంకె → 3 గుణింతం → 4 పదం → 5 సామెత → 6 కథ → 7 పద్యం → 8 గీత → 9 సంధి → 10 సమాసం → 11 పంచాంగం

  // ── 1 అక్షరం (వాచకం బొమ్మతో) | 2 ఈ రోజు అంకె ──
  const rowH = 380;
  box(PAD, y, half, rowH);
  heading("అక్షరం", PAD, y);
  {
    const pw = 210;
    picSlot(letterPic, PAD + 20, y + 64, pw, rowH - 84, L.letter.letter);
    const rx = PAD + 20 + pw + 20;
    text(L.letter.letter, rx, y + 70, N(110));
    text(L.letter.kind, rx, y + 214, F(700, 30), C.muted);
    if (L.letter.picture) wrapN(`బొమ్మ: ${L.letter.picture.word}`, PAD + half - rx - 12, F(700, 28), 2).forEach((l, i) => text(l, rx, y + 260 + i * 38, F(700, 28)));
  }
  const nx = PAD + half + GAP;
  box(nx, y, half, rowH);
  heading("ఈ రోజు అంకె", nx, y);
  center(L.number.te, nx + half / 2, y + 70, N(150));
  center(`${L.number.n}  ·  ${L.number.word}`, nx + half / 2, y + 270, F(700, 40));
  y += rowH + GAP;

  // ── 3 గుణింతం ──
  const gH = 214;
  box(PAD, y, maxW, gH);
  heading(`గుణింతం · ${L.guninta.base}`, PAD, y);
  const cell = (maxW - 48) / 8;
  L.guninta.forms.forEach((f, i) => center(f, PAD + 24 + (i % 8) * cell + cell / 2, y + 66 + Math.floor(i / 8) * 68, N(46)));
  y += gH + GAP;

  // ── పట్టీ: సంఖ్య + శీర్షిక + వాక్యాలు (+ కుడివైపు బొమ్మ) ──
  type Part = { s: string; size: number; weight?: 400 | 700; color?: string; max: number };
  const strip = (label: string, parts: Part[], img?: HTMLImageElement | null) => {
    const imgW = img ? 220 : 0;
    const rows = parts.map((pt) => ({ ...pt, lines: wrapN(pt.s, maxW - 56 - imgW, F(pt.weight ?? 400, pt.size), pt.max) })).filter((r) => r.lines.length);
    const imgH = img ? Math.round((img.height / img.width) * (imgW - 20)) : 0;
    const h = Math.max(62 + rows.reduce((k, r) => k + r.lines.length * (r.size + 12) + 6, 0) + 12, imgH ? imgH + 30 : 0);
    box(PAD, y, maxW, h);
    if (img) ctx.drawImage(img, PAD + maxW - imgW, y + h - imgH - 10, imgW - 20, imgH);
    heading(label, PAD, y);
    let yy = y + 62;
    for (const r of rows) {
      r.lines.forEach((l) => {
        text(l, PAD + 28, yy, F(r.weight ?? 400, r.size), r.color ?? C.ink);
        yy += r.size + 12;
      });
      yy += 6;
    }
    y += h + GAP;
  };

  // ── 4 పదం: పెద్ద బొమ్మ స్థానం + పదం, కింద ఇలాంటి పదాలు బొమ్మ స్థానాలతో ──
  {
    const relLabel = L.letter.note && /మధ్యలో|లేవు/.test(L.letter.note) ? `"${L.letter.letter}" ఉన్న ఇంకొన్ని పదాలు` : `"${L.letter.letter}" తో ఇంకొన్ని పదాలు`;
    const slot = 140;
    const topH = 64 + 200 + 16;
    const relH = L.related.length ? 44 + slot + 54 : 0;
    const h = topH + relH + 10;
    box(PAD, y, maxW, h);
    heading("ఈ రోజు పదం", PAD, y);
    picSlot(wordPic, PAD + 24, y + 64, 200, 200, first(L.word));
    const tx = PAD + 24 + 200 + 28;
    text(L.word, tx, y + 90, D(700, 76));
    if (L.wordParts.length > 1) text(L.wordParts.join(" + "), tx, y + 190, F(700, 30), C.muted);
    if (L.related.length) {
      const ry = y + topH;
      text(relLabel, PAD + 28, ry, F(700, 26), C.muted);
      const cw = (maxW - 48) / L.related.length;
      L.related.forEach((w, i) => {
        const cx = PAD + 24 + i * cw;
        const sw = Math.min(slot, cw - 16);
        picSlot(relPics[i] ?? null, cx + (cw - sw) / 2, ry + 42, sw, slot, first(w));
        const fs = widthOf(w, F(700, 28)) > cw - 8 ? 22 : 28;
        center(w, cx + cw / 2, ry + 42 + slot + 10, F(700, fs));
      });
    }
    y += h + GAP;
  }

  // ── 5 సామెత ──
  if (L.sameta) strip("సామెత", [{ s: L.sameta, size: 32, weight: 700, max: 3 }]);

  // ── 6 కథ ──
  if (L.story)
    strip(`కథ · ${L.story.title}`, [
      { s: L.story.text, size: 27, max: 4 },
      ...(L.story.moral ? [{ s: `నీతి: ${L.story.moral}`, size: 28, weight: 700 as const, max: 2 }] : []),
    ]);
  // ── 7 పద్యం ──
  if (p.poem)
    strip(`పద్యం · ${p.poem.title}`, [
      { s: p.poem.text, size: 30, max: 8 },
      { s: "— మిరియాల వెంకటరత్నం", size: 26, color: C.muted, max: 1 },
    ], poet);

  // ── 8 గీత ──
  if (L.gita)
    strip(`గీత · ${L.gita.ref}`, [
      { s: L.gita.sloka, size: 30, weight: 700, max: 4 },
      ...(L.gita.meaning ? [{ s: `భావం: ${L.gita.meaning}`, size: 27, color: C.muted, max: 4 }] : []),
    ]);
  // ── 9 సంధి, 10 సమాసం ──
  strip(`సంధి · ${L.sandhi.name} (${L.sandhi.category})`, [
    { s: `${L.sandhi.before} = ${L.sandhi.after}`, size: 36, weight: 700, max: 1 },
    { s: L.sandhi.rule, size: 26, color: C.muted, max: 2 },
  ]);
  strip(`సమాసం · ${L.samasa.name}`, [
    { s: `${L.samasa.samasa} — ${L.samasa.vigraha}`, size: 34, weight: 700, max: 2 },
    ...(L.samasa.definition ? [{ s: L.samasa.definition, size: 26, color: C.muted, max: 2 }] : []),
  ]);
  // ── 11 పంచాంగం (చివర) ──
  strip("పంచాంగం", [
    ...p.panchangLines.map((l) => ({ s: l, size: 28, max: 3 })),
    ...(p.festival ? [{ s: `✨ ${p.festival}`, size: 30, weight: 700 as const, max: 1 }] : []),
  ]);

  // ── అడుగు పట్టీ ──
  const total = Math.min(H_MAX, Math.max(H, y + 100));
  ctx.fillStyle = C.paper;
  ctx.fillRect(0, y, W, total - y);
  ctx.fillStyle = C.band;
  ctx.fillRect(0, total - 90, W, 90);
  center(`చదవండి · వినండి · నేర్చుకోండి — ${p.site}`, W / 2, total - 64, F(700, 32), "#ffffff");

  const out = document.createElement("canvas");
  out.width = W * S;
  out.height = total * S;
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
