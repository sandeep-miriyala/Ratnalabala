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
const C = { paper: "#ffffff", ink: "#111111", muted: "#333333", accent: "#1f4e8c", line: "#c9c9c9", soft: "#eef3fa", band: "#1f4e8c" };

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
/** HD: ప్రతి పేజీ 1620 × 2880 (9:16, లెక్కలన్నీ 1080 × 1920 లో, గీసేటప్పుడు ×1.5) */
const S = 1.5;

/** పదం బొమ్మ: ముందు కార్టూన్ (public/words), లేకపోతే పాత వాచకం బొమ్మ (అరటి, వీణ …) */
async function wordImg(w: string): Promise<HTMLImageElement | null> {
  const v = vachakamPicture(w);
  return (await loadImg(wordPicture(w))) ?? (v ? loadImg(v.src) : null);
}

/**
 * ఫోన్ కోసం 3 నిలువు పేజీలు (WhatsApp Status సైజు 9:16) — ఒక్కో పేజీలో తక్కువ భాగాలు, పెద్ద అక్షరాలు:
 *   పేజీ 1: 1 అక్షరం · 2 అంకె · 3 గుణింతం · 4 పదం
 *   పేజీ 2: 5 సామెత · 6 కథ · 7 పద్యం · 8 గీత
 *   పేజీ 3: 9 సంధి · 10 సమాసం · 11 పంచాంగం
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
  const lesson = dayNumber() - LESSON_START_DAY + 1;
  const PAGES = 3;

  /** ఒక పేజీ: sections(ctx helpers) గీసి, చివరి y ఇస్తుంది */
  type Kit = ReturnType<typeof makeKit>;
  function makeKit(ctx: CanvasRenderingContext2D, K: number) {
    const z = (n: number) => Math.round(n * K);
    const maxW = W - PAD * 2;
    const F = (w: 400 | 700, px: number) => `${w} ${z(px)}px ${BODY}`;
    const D = (w: 400 | 700, px: number) => `${w} ${z(px)}px ${FONT}`;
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

  const FOOT = 96;
  function footer(ctx: CanvasRenderingContext2D, total: number, page: number) {
    const k = makeKit(ctx, 1);
    ctx.fillStyle = C.band;
    ctx.fillRect(0, total - FOOT, W, FOOT);
    const s = page < PAGES ? `తర్వాతి పేజీ చూడండి →  ·  ${p.site}` : `చదవండి · వినండి · నేర్చుకోండి — ${p.site}`;
    k.center(s, W / 2, total - FOOT + 28, k.F(700, 32), "#ffffff");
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
      center(`${L.number.te} = ${n}`, nx + half / 2, ty + z(6), F(700, 96));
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

    // 4 ఈ రోజు పదం — బొమ్మ ఉంటేనే బొమ్మ
    const relLabel = L.letter.note && /మధ్యలో|లేవు/.test(L.letter.note) ? `"${L.letter.letter}" ఉన్న ఇంకొన్ని పదాలు` : `"${L.letter.letter}" తో ఇంకొన్ని పదాలు`;
    const anyRel = relPics.some(Boolean);
    const pic = z(210);
    const topH = z(84) + (wordPic ? pic : z(150)) + 16;
    const relLines = anyRel ? [] : wrapN(L.related.join("  ·  "), maxW - 56, F(700, 38), 2);
    const relH = !L.related.length ? 0 : anyRel ? z(52) + z(160) + z(64) : z(52) + relLines.length * z(54);
    const h = topH + relH + 14;
    box(PAD, y, maxW, h);
    ty = heading(4, "ఈ రోజు పదం", PAD, y);
    let tx = PAD + 28;
    if (wordPic) {
      drawFit(wordPic, PAD + 24, ty, pic, pic);
      tx = PAD + 24 + pic + 28;
    }
    text(L.word, tx, ty + z(10), D(700, 88));
    if (L.wordParts.length > 1) text(L.wordParts.join(" + "), tx, ty + z(120), F(700, 34), C.muted);
    if (L.related.length) {
      const ry = y + topH;
      ctx.fillStyle = C.line;
      ctx.fillRect(PAD + 24, ry - 8, maxW - 48, 2);
      text(relLabel, PAD + 28, ry + 4, F(700, 30), C.muted);
      if (anyRel) {
        const cw = (maxW - 48) / L.related.length;
        L.related.forEach((w, i) => {
          const cx = PAD + 24 + i * cw;
          const im = relPics[i];
          const fs = k.widthOf(w, F(700, 34)) > cw - 8 ? 28 : 34;
          if (im) {
            drawFit(im, cx + 8, ry + z(52), cw - 16, z(160));
            center(w, cx + cw / 2, ry + z(52) + z(168), F(700, fs));
          } else center(w, cx + cw / 2, ry + z(110), F(700, fs + 4));
        });
      } else relLines.forEach((l, i) => text(l, PAD + 28, ry + z(52) + i * z(54), F(700, 38)));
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
        ...(L.story.moral ? [{ s: `నీతి: ${L.story.moral}`, size: 36, weight: 700 as const, max: 2 }] : [{ s: L.story.text, size: 32, max: 3 }]),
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

  const page3: Body = (_ctx, k, y0) => {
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
