"use client";

// ─────────────────────────────────────────────────────────────────────────────
// "ఈ రోజు తెలుగు నేర్చుకుందాం" — ముఖ పేజీలో రోజుకొకటి: పంచాంగం, అక్షరం, గుణింతం,
// పదం, సంధి, సమాసం, సామెత, గీత, కథ, పద్యం (ఏం ఎంచుకోవాలో: lib/todayLearning.ts).
//
// యాదృచ్ఛికం కాదు, వరుస (sequence): రోజు సంఖ్య (1 జనవరి 1970 నుంచి ఎన్నో రోజు)
// ప్రకారం జాబితాలో తర్వాతిది. కాబట్టి:
//   • ఈ రోజు అందరికీ అదే (WhatsApp లో పంపిన పోస్టర్, తెరిచిన పేజీ ఒకటే)
//   • రోజూ కొత్తది; జాబితా అంతా అయిపోయాకే మళ్ళీ మొదటిది — అన్ని మాలల data కవర్ అవుతుంది
// పోస్టర్: 1080×1920 PNG (WhatsApp, Status), బ్రౌజర్‌లోనే (canvas). ఏదీ server కి వెళ్ళదు.
// ─────────────────────────────────────────────────────────────────────────────
import { POSTER_FONTS, type PosterFont } from "./posterFonts";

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

/** రంగులు: సైట్ బ్రాండ్ (నీలం, పసుపు), తెల్ల కాగితం — ఫోన్‌లో చదవడానికి పెద్ద అక్షరాలు */
const C = { paper: "#ffffff", ink: "#1c2433", muted: "#4a5466", blue: "#1f4e8c", navy: "#173d6e", gold: "#e0a100", goldSoft: "#fdf3d7", tint: "#eef3fa", line: "#dde3ea" };

export async function drawTodayPoster(p: TodayPoster): Promise<Blob | null> {
  const fontOk = await loadPosterFont(p.font);
  // పొడవైన కాన్వాస్ మీద గీసి, చివరికి కంటెంట్ ఎత్తుకు కత్తిరిస్తాం
  const cv = document.createElement("canvas");
  cv.width = W;
  cv.height = H_MAX;
  const ctx = cv.getContext("2d");
  if (!ctx) return null;
  ctx.textBaseline = "top";
  const L = p.learning;
  const maxW = W - PAD * 2;
  const F = (w: 400 | 700, px: number) => `${w} ${px}px ${FONT}`;
  const text = (s: string, x: number, y: number, font: string, color: string) => {
    ctx.font = font;
    ctx.fillStyle = color;
    ctx.fillText(s, x, y);
  };
  const wrapN = (s: string, w: number, font: string, max: number) => {
    ctx.font = font;
    const ls = wrap(ctx, s, w);
    const shown = ls.slice(0, max);
    if (ls.length > max) shown[max - 1] = `${shown[max - 1]} …`;
    return shown;
  };
  const box = (x: number, y: number, w: number, h: number, fill: string, stroke?: string) => {
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 18);
    ctx.fill();
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  };

  ctx.fillStyle = C.paper;
  ctx.fillRect(0, 0, W, H_MAX);

  // ── పై పట్టీ ──
  ctx.fillStyle = C.navy;
  ctx.fillRect(0, 0, W, 170);
  ctx.fillStyle = C.gold;
  ctx.fillRect(0, 170, W, 8);
  text("ఈ రోజు తెలుగు నేర్చుకుందాం", PAD, 28, F(700, 52), "#ffffff");
  text(`రత్నాలబాల · ${p.dateLine}`, PAD, 100, F(400, 30), "#ffe9a8");
  // ఈ పోస్టర్ ఫాంట్ పేరు (పై పట్టీ కుడి మూల)
  {
    const label = `ఫాంట్: ${fontOk ? p.font.label : "నోటో సాన్స్ తెలుగు"}`;
    ctx.font = F(700, 26);
    const lw = ctx.measureText(label).width + 32;
    ctx.fillStyle = C.gold;
    ctx.beginPath();
    ctx.roundRect(W - PAD - lw, 106, lw, 44, 22);
    ctx.fill();
    text(label, W - PAD - lw + 16, 112, F(700, 26), C.navy);
  }

  let y = 204;
  const GAP = 18;

  // వరుస (పిల్లల నుంచి పెద్దల వరకు, సులభం నుంచి లోతుకు):
  // 1 అక్షరం → 2 పదం + ఇలాంటి పదాలు → 3 గుణింతం → 4 పంచాంగం → 5 గీత → 6 సంధి → 7 సమాసం → 8 సామెత → 9 కథ → 10 పద్యం
  const num = (n: number, x: number, yy: number) => {
    ctx.fillStyle = C.navy;
    ctx.beginPath();
    ctx.arc(x + 18, yy + 18, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.font = F(700, 22);
    const w = ctx.measureText(String(n)).width;
    text(String(n), x + 18 - w / 2, yy + 6, F(700, 22), "#ffffff");
  };

  // ── 1 అక్షరం | 2 పదం ──
  const half = (maxW - GAP) / 2;
  const rowH = 200;
  box(PAD, y, half, rowH, C.tint);
  num(1, PAD + 20, y + 14);
  text("అక్షరం", PAD + 66, y + 16, F(700, 28), C.blue);
  text(L.letter.letter, PAD + 24, y + 62, F(700, 88), C.navy);
  ctx.font = F(700, 88);
  const lx = PAD + 48 + ctx.measureText(L.letter.letter).width;
  text(L.letter.kind, lx, y + 78, F(700, 30), C.muted);
  const wx = PAD + half + GAP;
  box(wx, y, half, rowH, C.tint);
  num(2, wx + 20, y + 14);
  text("ఈ రోజు పదం", wx + 66, y + 16, F(700, 28), C.blue);
  text(L.word, wx + 24, y + 60, F(700, 68), C.navy);
  if (L.wordParts.length > 1) text(L.wordParts.join(" + "), wx + 24, y + 150, F(400, 28), C.muted);
  y += rowH + 10;

  // ఇలాంటి పదాలు (అదే అక్షరంతో)
  if (L.related.length) {
    const label = L.letter.note && /మధ్యలో|లేవు/.test(L.letter.note) ? `"${L.letter.letter}" ఉన్న ఇంకొన్ని పదాలు` : `"${L.letter.letter}" తో ఇంకొన్ని పదాలు`;
    const rl = wrapN(L.related.join("  ·  "), maxW - 56, F(700, 34), 3);
    const rH = 58 + rl.length * 48 + 10;
    box(PAD, y, maxW, rH, C.tint);
    text(label, PAD + 28, y + 14, F(700, 26), C.muted);
    rl.forEach((l, i) => text(l, PAD + 28, y + 54 + i * 48, F(700, 34), C.ink));
    y += rH + GAP;
  } else y += GAP - 10;

  // ── 3 గుణింతం: 16 రూపాలు, 2 వరుసలు ──
  const gH = 214;
  box(PAD, y, maxW, gH, C.tint);
  num(3, PAD + 20, y + 14);
  text(`గుణింతం · ${L.guninta.base}`, PAD + 66, y + 16, F(700, 28), C.blue);
  const cell = (maxW - 48) / 8;
  L.guninta.forms.forEach((f, i) => {
    ctx.font = F(700, 46);
    const fw = ctx.measureText(f).width;
    text(f, PAD + 24 + (i % 8) * cell + (cell - fw) / 2, y + 66 + Math.floor(i / 8) * 68, F(700, 46), C.ink);
  });
  y += gH + GAP;

  // ── 4 పంచాంగం ──
  const pLines = p.panchangLines.flatMap((l) => wrapN(l, maxW - 56, F(400, 28), 3));
  const pH = 62 + pLines.length * 40 + (p.festival ? 50 : 0) + 14;
  box(PAD, y, maxW, pH, C.goldSoft);
  num(4, PAD + 20, y + 14);
  text("పంచాంగం", PAD + 66, y + 16, F(700, 30), C.blue);
  pLines.forEach((l, i) => text(l, PAD + 28, y + 60 + i * 40, F(400, 28), C.ink));
  if (p.festival) text(`✨ ${p.festival}`, PAD + 28, y + 60 + pLines.length * 40 + 8, F(700, 30), C.navy);
  y += pH + GAP;

  // ── పట్టీ: సంఖ్య + శీర్షిక + ప్రధాన వాక్యం + వివరణ ──
  type Part = { s: string; size: number; weight?: 400 | 700; color?: string; max: number };
  let n = 5;
  const strip = (label: string, parts: Part[]) => {
    const rows = parts.map((pt) => ({ ...pt, lines: wrapN(pt.s, maxW - 56, F(pt.weight ?? 400, pt.size), pt.max) })).filter((r) => r.lines.length);
    const h = 62 + rows.reduce((k, r) => k + r.lines.length * (r.size + 12) + 6, 0) + 12;
    box(PAD, y, maxW, h, "#ffffff", C.line);
    num(n++, PAD + 20, y + 14);
    text(label, PAD + 66, y + 16, F(700, 28), C.blue);
    let yy = y + 60;
    for (const r of rows) {
      r.lines.forEach((l) => {
        text(l, PAD + 28, yy, F(r.weight ?? 400, r.size), r.color ?? C.ink);
        yy += r.size + 12;
      });
      yy += 6;
    }
    y += h + GAP;
  };

  if (L.gita)
    strip(`గీత · ${L.gita.ref}`, [
      { s: L.gita.sloka, size: 30, weight: 700, max: 4 },
      ...(L.gita.meaning ? [{ s: `భావం: ${L.gita.meaning}`, size: 27, color: C.muted, max: 4 }] : []),
    ]);
  strip(`సంధి · ${L.sandhi.name} (${L.sandhi.category})`, [
    { s: `${L.sandhi.before} = ${L.sandhi.after}`, size: 36, weight: 700, color: C.navy, max: 1 },
    { s: L.sandhi.rule, size: 26, color: C.muted, max: 2 },
  ]);
  strip(`సమాసం · ${L.samasa.name}`, [
    { s: `${L.samasa.samasa} — ${L.samasa.vigraha}`, size: 34, weight: 700, color: C.navy, max: 2 },
    ...(L.samasa.definition ? [{ s: L.samasa.definition, size: 26, color: C.muted, max: 2 }] : []),
  ]);
  if (L.sameta) strip("సామెత", [{ s: L.sameta, size: 32, weight: 700, max: 3 }]);
  if (L.story)
    strip(`కథ · ${L.story.title}`, [
      { s: L.story.text, size: 27, max: 4 },
      ...(L.story.moral ? [{ s: `నీతి: ${L.story.moral}`, size: 28, weight: 700 as const, color: C.navy, max: 2 }] : []),
    ]);
  if (p.poem)
    strip(`పద్యం · ${p.poem.title}`, [
      { s: p.poem.text, size: 30, max: 8 },
      { s: "— మిరియాల వెంకటరత్నం", size: 26, color: C.muted, max: 1 },
    ]);

  // ── అడుగు పట్టీ ──
  const total = Math.min(H_MAX, Math.max(H, y + 110));
  ctx.fillStyle = C.paper;
  ctx.fillRect(0, y, W, total - y);
  ctx.fillStyle = C.navy;
  ctx.fillRect(0, total - 100, W, 100);
  text(`చదవండి · వినండి · నేర్చుకోండి — ${p.site}`, PAD, total - 72, F(700, 32), "#ffffff");

  const out = document.createElement("canvas");
  out.width = W;
  out.height = total;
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
