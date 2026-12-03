"use client";

// ─────────────────────────────────────────────────────────────────────────────
// "ఈ రోజు" — ముఖ పేజీలో రోజుకొకటి: పంచాంగం, పద్యం, కథ, సామెత, పదం.
//
// యాదృచ్ఛికం కాదు, వరుస (sequence): రోజు సంఖ్య (1 జనవరి 1970 నుంచి ఎన్నో రోజు)
// ప్రకారం జాబితాలో తర్వాతిది. కాబట్టి:
//   • ఈ రోజు అందరికీ అదే (WhatsApp లో పంపిన పోస్టర్, తెరిచిన పేజీ ఒకటే)
//   • రోజూ కొత్తది; జాబితా అంతా అయిపోయాకే మళ్ళీ మొదటిది — అన్ని మాలల data కవర్ అవుతుంది
// పోస్టర్: 1080×1350 PNG, బ్రౌజర్‌లోనే (canvas). ఏదీ server కి వెళ్ళదు.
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
  dateLine: string;       // 4 డిసెంబర్ 2026, శుక్రవారం
  panchangLines: string[]; // శ్రీ పరాభవ … / తిథి … / నక్షత్రం …
  festival?: string;
  poem?: { title: string; text: string };
  story?: { title: string; text: string; moral?: string };
  sameta?: string;
  word?: string;
  site: string;
};

const W = 1080;
const H = 1350;
const PAD = 64;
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
const C = { paper: "#ffffff", ink: "#1c2433", muted: "#434c5c", blue: "#1f4e8c", navy: "#173d6e", gold: "#e0a100", goldSoft: "#fdf3d7", line: "#dde3ea" };

export async function drawTodayPoster(p: TodayPoster): Promise<Blob | null> {
  await loadPosterFont();
  const cv = document.createElement("canvas");
  cv.width = W;
  cv.height = H;
  const ctx = cv.getContext("2d");
  if (!ctx) return null;
  ctx.textBaseline = "top";

  // కాగితం + పై పట్టీ
  ctx.fillStyle = C.paper;
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = C.navy;
  ctx.fillRect(0, 0, W, 210);
  ctx.fillStyle = C.gold;
  ctx.fillRect(0, 210, W, 8);

  ctx.fillStyle = "#ffffff";
  ctx.font = `700 54px ${FONT}`;
  ctx.fillText("రత్నాలబాల · ఈ రోజు", PAD, 40);
  ctx.font = `400 34px ${FONT}`;
  ctx.fillText(p.dateLine, PAD, 120);

  let y = 250;
  const maxW = W - PAD * 2;

  // పంచాంగం పెట్టె
  ctx.font = `400 30px ${FONT}`;
  const pLines = p.panchangLines.flatMap((l) => wrap(ctx, l, maxW - 40));
  const boxH = 70 + pLines.length * 44 + (p.festival ? 54 : 0);
  ctx.fillStyle = C.goldSoft;
  ctx.fillRect(PAD, y, maxW, boxH);
  ctx.fillStyle = C.gold;
  ctx.fillRect(PAD, y, 8, boxH);
  ctx.fillStyle = C.blue;
  ctx.font = `700 32px ${FONT}`;
  ctx.fillText("🌅 పంచాంగం", PAD + 28, y + 18);
  ctx.fillStyle = C.ink;
  ctx.font = `400 30px ${FONT}`;
  pLines.forEach((l, i) => ctx.fillText(l, PAD + 28, y + 66 + i * 44));
  if (p.festival) {
    ctx.fillStyle = C.navy;
    ctx.font = `700 32px ${FONT}`;
    ctx.fillText(`✨ ${p.festival}`, PAD + 28, y + 66 + pLines.length * 44 + 8);
  }
  y += boxH + 28;

  const block = (label: string, title: string | undefined, body: string, maxLines: number, bodySize = 32) => {
    if (y > H - 220) return;
    ctx.fillStyle = C.blue;
    ctx.font = `700 30px ${FONT}`;
    ctx.fillText(label, PAD, y);
    y += 44;
    if (title) {
      ctx.fillStyle = C.ink;
      ctx.font = `700 36px ${FONT}`;
      for (const l of wrap(ctx, title, maxW).slice(0, 2)) {
        ctx.fillText(l, PAD, y);
        y += 48;
      }
    }
    ctx.fillStyle = C.ink;
    ctx.font = `400 ${bodySize}px ${FONT}`;
    const lines = wrap(ctx, body, maxW);
    const shown = lines.slice(0, maxLines);
    if (lines.length > maxLines) shown[maxLines - 1] = `${shown[maxLines - 1]} …`;
    for (const l of shown) {
      ctx.fillText(l, PAD, y);
      y += bodySize + 14;
    }
    y += 14;
    ctx.fillStyle = C.line;
    ctx.fillRect(PAD, y, maxW, 2);
    y += 24;
  };

  if (p.poem) block("📖 ఈ రోజు పద్యం", p.poem.title, p.poem.text, 6);
  if (p.story) block("📚 ఈ రోజు కథ", p.story.title, p.story.moral ? `${p.story.text}\nనీతి: ${p.story.moral}` : p.story.text, 3, 30);
  if (p.sameta) block("💬 ఈ రోజు సామెత", undefined, p.sameta, 2);
  if (p.word) block("🔤 ఈ రోజు పదం", undefined, p.word, 1, 40);

  // అడుగు పట్టీ
  ctx.fillStyle = C.navy;
  ctx.fillRect(0, H - 96, W, 96);
  ctx.fillStyle = "#ffffff";
  ctx.font = `700 32px ${FONT}`;
  ctx.fillText(`చదవండి · వినండి · నేర్చుకోండి — ${p.site}`, PAD, H - 72);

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
