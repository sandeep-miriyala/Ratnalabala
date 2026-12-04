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

/** స్థానిక తేదీ ప్రకారం రోజు సంఖ్య (అర్ధరాత్రి మారుతుంది) */
export function dayNumber(d = new Date()): number {
  return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86_400_000);
}

/** జాబితాలో ఈ రోజుది (వరుసగా) */
export function pickForDay<T>(list: readonly T[], day: number, offset = 0): T | undefined {
  if (!list.length) return undefined;
  return list[(((day + offset) % list.length) + list.length) % list.length];
}

export type TodayPoster = {
  dateLine: string;        // 4 డిసెంబర్ 2026, శుక్రవారం
  panchangLines: string[]; // శ్రీ పరాభవ … / తిథి … / సూర్యోదయం …
  festival?: string;
  learning: import("./todayLearning").Learning;
  poem?: { title: string; text: string };
  site: string;
};

// 1080×1920: WhatsApp లో, Status లో పూర్తిగా కనిపించే నిలువు పోస్టర్
const W = 1080;
const H = 1920;
const PAD = 56;
const FONT = '"RB Poster Telugu", "Noto Sans Telugu", "Nirmala UI", "Gautami", sans-serif';

let fontReady: Promise<void> | null = null;
/** పోస్టర్ కోసం Noto Sans Telugu — సైట్ ఫాంట్ జాబితా రాకపోయినా */
function loadPosterFont() {
  fontReady ??= (async () => {
    try {
      const face = new FontFace("RB Poster Telugu", "url(/Fonts/NotoSansTelugu-Regular.woff2)");
      await face.load();
      document.fonts.add(face);
    } catch {
      /* పరికరంలోని తెలుగు ఫాంట్ వాడతాం */
    }
  })();
  return fontReady;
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
  await loadPosterFont();
  const cv = document.createElement("canvas");
  cv.width = W;
  cv.height = H;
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
  const lines = (s: string, x: number, y: number, w: number, font: string, color: string, max: number, lh: number) => {
    ctx.font = font;
    const ls = wrap(ctx, s, w);
    const shown = ls.slice(0, max);
    if (ls.length > max) shown[max - 1] = `${shown[max - 1]} …`;
    ctx.fillStyle = color;
    shown.forEach((l, i) => ctx.fillText(l, x, y + i * lh));
    return shown.length * lh;
  };
  const box = (x: number, y: number, w: number, h: number, fill: string, bar?: string) => {
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 18);
    ctx.fill();
    if (bar) {
      ctx.fillStyle = bar;
      ctx.fillRect(x, y + 14, 6, h - 28);
    }
  };

  // ── కాగితం + పై పట్టీ ──
  ctx.fillStyle = C.paper;
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = C.navy;
  ctx.fillRect(0, 0, W, 170);
  ctx.fillStyle = C.gold;
  ctx.fillRect(0, 170, W, 8);
  text("ఈ రోజు తెలుగు నేర్చుకుందాం", PAD, 28, F(700, 52), "#ffffff");
  text(`రత్నాలబాల · ${p.dateLine}`, PAD, 104, F(400, 32), "#ffe9a8");

  let y = 200;

  // ── పంచాంగం ──
  ctx.font = F(400, 28);
  const pLines = p.panchangLines.flatMap((l) => wrap(ctx, l, maxW - 48)).slice(0, 4);
  const pH = 64 + pLines.length * 40 + (p.festival ? 48 : 0) + 12;
  box(PAD, y, maxW, pH, C.goldSoft, C.gold);
  text("🌅 పంచాంగం", PAD + 28, y + 16, F(700, 30), C.blue);
  pLines.forEach((l, i) => text(l, PAD + 28, y + 60 + i * 40, F(400, 28), C.ink));
  if (p.festival) text(`✨ ${p.festival}`, PAD + 28, y + 60 + pLines.length * 40 + 6, F(700, 30), C.navy);
  y += pH + 20;

  // ── అక్షరం | పదం (రెండు పెట్టెలు) ──
  const half = (maxW - 20) / 2;
  const rowH = 190;
  box(PAD, y, half, rowH, C.tint);
  text("🔤 అక్షరమాల", PAD + 24, y + 16, F(700, 28), C.blue);
  text(L.letter.letter, PAD + 24, y + 58, F(700, 84), C.navy);
  ctx.font = F(700, 84);
  const lw = ctx.measureText(L.letter.letter).width;
  text(L.letter.kind, PAD + 48 + lw, y + 70, F(700, 28), C.muted);
  if (L.letter.word) text(`ఉదా: ${L.letter.word}`, PAD + 48 + lw, y + 112, F(400, 28), C.ink);
  box(PAD + half + 20, y, half, rowH, C.tint);
  text("📝 ఈ రోజు పదం", PAD + half + 44, y + 16, F(700, 28), C.blue);
  text(L.word, PAD + half + 44, y + 64, F(700, 72), C.navy);
  y += rowH + 20;

  // ── గుణింతం (16 రూపాలు, 2 వరుసలు) ──
  const gH = 210;
  box(PAD, y, maxW, gH, C.tint);
  text(`🔡 గుణింతం · ${L.guninta.base}`, PAD + 24, y + 16, F(700, 28), C.blue);
  const cell = (maxW - 48) / 8;
  L.guninta.forms.forEach((f, i) => {
    ctx.font = F(700, 44);
    const fw = ctx.measureText(f).width;
    text(f, PAD + 24 + (i % 8) * cell + (cell - fw) / 2, y + 66 + Math.floor(i / 8) * 66, F(700, 44), C.ink);
  });
  y += gH + 20;

  // ── మిగతావి: ఒక్కొక్కటి ఒక పట్టీ ──
  const strip = (label: string, body: string, maxLines: number, size = 30, bodyColor = C.ink) => {
    if (y > H - 200) return;
    ctx.font = F(400, size);
    const n = Math.min(maxLines, wrap(ctx, body, maxW - 48).length);
    const h = 60 + n * (size + 12) + 10;
    if (y + h > H - 120) return;
    box(PAD, y, maxW, h, "#ffffff", C.blue);
    ctx.strokeStyle = C.line;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(PAD, y, maxW, h, 18);
    ctx.stroke();
    text(label, PAD + 28, y + 14, F(700, 28), C.blue);
    lines(body, PAD + 28, y + 56, maxW - 48, F(400, size), bodyColor, maxLines, size + 12);
    y += h + 16;
  };

  strip(`🔗 సంధి · ${L.sandhi.name}`, `${L.sandhi.before} = ${L.sandhi.after}`, 1, 34);
  strip(`🧩 సమాసం · ${L.samasa.name}`, `${L.samasa.samasa} — ${L.samasa.vigraha}`, 2, 32);
  if (L.sameta) strip("💬 సామెత", L.sameta, 2, 32);
  if (L.gita) strip(`🕉️ ${L.gita.ref}`, L.gita.sloka, 4, 30);
  if (L.story) strip(`📚 కథ · ${L.story.title}`, L.story.moral ? `నీతి: ${L.story.moral}` : L.story.text, 2, 30);
  if (p.poem) strip(`📖 పద్యం · ${p.poem.title}`, p.poem.text, 4, 28);

  // ── అడుగు పట్టీ ──
  ctx.fillStyle = C.navy;
  ctx.fillRect(0, H - 100, W, 100);
  text(`చదవండి · వినండి · నేర్చుకోండి — ${p.site}`, PAD, H - 72, F(700, 32), "#ffffff");

  return new Promise((res) => cv.toBlob((b) => res(b), "image/png"));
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
