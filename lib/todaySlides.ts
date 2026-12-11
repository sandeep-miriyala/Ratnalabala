"use client";

// ─────────────────────────────────────────────────────────────────────────────
// "ఈ రోజు తెలుగు" వీడియో కోసం మాత్రమే: ప్రతి భాగం ఒక slide (1080 × 1920, 9:16).
//   slide 0  = శీర్షిక (తేదీ, పాఠం, ఫాంట్)
//   1 … 18   = అక్షరం · అంకె · గుణింతం · పదం · సామెత · కథ · పద్యం · గీత · సంధి · సమాసం · పంచాంగం ·
//              తిథి · నక్షత్రం · వారం · సంవత్సరం · మాసం · ఋతువు · ఆయనం (ఆ రోజు లేని భాగం ఉండదు)
//   చివరి    = "చదవండి · వినండి · నేర్చుకోండి"
// ప్రతి slide కి దాని మాట (say) — వీడియోలో ఆ మాట అయ్యేంతసేపే ఆ slide తెరపై.
// పోస్టర్ (share / save) కోసం lib/today.ts లోని drawTodayPosters అలాగే ఉంటుంది.
// JPEG (నాణ్యత 0.8 నుంచి మొదలు): అన్నీ కలిపి Vercel request పరిమితి (4.5 MB) లోపు ఉండేలా.
// ─────────────────────────────────────────────────────────────────────────────

import { BODY_FAMILY, lessonNumber, loadImg, loadPosterFont, posterFamily, wordImg, wrap, type TodayPoster } from "./today";
import { numberToTelugu, toTeluguDigits } from "./teluguNumbers";

export type SlideSpec = {
  kind: "title" | "item" | "end";
  /** 1 … 18 (item లకు) */
  num?: number;
  label?: string;
  /** పెద్ద అక్షరాలతో ముఖ్య విషయం */
  main: string;
  /** కింద వివరం (చిన్న అక్షరాలు) */
  sub?: string;
  /** బొమ్మ (అక్షరం / పదం కార్టూన్) */
  image?: "letter" | "word" | "kids" | "poet";
  /** ఈ slide తెరపై ఉండగా వినిపించే మాట */
  say: string;
  /** "ఇలాంటి పదాలు": ఒక్కో పదం దాని కార్టూన్ బొమ్మతో (పదం slide లో) */
  grid?: string[];
};

const W = 1080;
const H = 1920;
const PAD = 72;
const C = { bg1: "#ffffff", bg2: "#eaf1fb", ink: "#111111", muted: "#3a3a3a", accent: "#1f4e8c", gold: "#ffe7a8", band: "#1f4e8c", chip: "#dfe9f7" };

const cut = (t: string, n: number) => (t.length > n ? `${t.slice(0, n).replace(/\s+\S*$/, "")} …` : t);
const cutSay = (t: string, n: number) => (t.length > n ? `${t.slice(0, n).replace(/\s+\S*$/, "")}.` : t);

/* మాట కోసం: ఒంటరి అక్షరాలు కామాలతో కలిపితే గొంతులు ముద్దగా చదువుతాయి / దాటవేస్తాయి.
   అందుకే ప్రతి అక్షరం ఒక చిన్న వాక్యం (పూర్ణ విరామం), పదంతో పాటు ("అ, అమ్మ లో అ"). */
function sayLetter(letter: string, kind: string, word?: string): string {
  return `ఈ రోజు అక్షరం, ${letter}. ఇది ${kind}.${word ? ` ${letter}. ${word} లో ${letter}.` : ""}`;
}
function sayGuninta(base: string, forms: string[]): string {
  return `${base} గుణింతం. ${forms.join(". ")}.`;
}
/** గుర్తులు గొంతు తప్పుగా చదవకుండా: "·" → కామా, "09:23 - 10:46" → "09:23 నుంచి 10:46 వరకు", "+" → కామా */
function speech(t: string): string {
  return t
    .replace(/(\d{1,2}:\d{2})\s*[-–]\s*((?:ఉదయం|మధ్యాహ్నం|సాయంత్రం|రాత్రి)\s*)?(\d{1,2}:\d{2})/g, "$1 నుంచి $2$3 వరకు")
    .replace(/\s*·\s*/g, ", ")
    .replace(/\s*\+\s*/g, ", ")
    .replace(/\s*=\s*/g, ", ");
}
/** "భగవద్గీత 2.47" → "భగవద్గీత, అధ్యాయం రెండు, శ్లోకం నలభై ఏడు" ("2.47" ను అంకెలా చదవకుండా) */
function sayRef(ref: string): string {
  return ref.replace(/(\d+)\.(\d+)/, (_, c, v) => `, అధ్యాయం ${numberToTelugu(Number(c))}, శ్లోకం ${numberToTelugu(Number(v))}`);
}

/** ఈ రోజు భాగాలు → slides (వరుస పోస్టర్‌లాగే). లేని భాగం (సామెత / కథ / గీత / పద్యం) దాటవేస్తాం, సంఖ్యలు వరుసగా. */
export function todaySlides(d: TodayPoster): SlideSpec[] {
  const l = d.learning;
  const items: Omit<SlideSpec, "kind" | "num">[] = [
    { label: "అక్షరం", main: l.letter.letter, sub: `${l.letter.kind}${l.letter.picture ? ` · బొమ్మ: ${l.letter.picture.word}` : ""}`, image: l.letter.picture ? "letter" : undefined, say: sayLetter(l.letter.letter, l.letter.kind, l.letter.picture?.word || l.word) },
    { label: "అంకె", main: `${l.number.te}`, sub: `${l.number.n} · ${l.number.word}`, say: `ఈ రోజు అంకె ${l.number.word}.` },
    { label: "గుణింతం", main: l.guninta.base, sub: l.guninta.forms.join("  "), say: sayGuninta(l.guninta.base, l.guninta.forms) },
    { label: "పదం", main: l.word, sub: l.wordParts.length > 1 ? l.wordParts.join(" + ") : undefined, image: "word", grid: l.related.slice(0, 6), say: `ఈ రోజు పదం, ${l.word}. ${l.word}.${l.related.length ? ` ఇలాంటి పదాలు. ${l.related.slice(0, 6).join(". ")}.` : ""}` },
    ...(l.sameta ? [{ label: "సామెత", main: l.sameta.text, sub: `అర్థం: ${l.sameta.meaning}`, say: `సామెత: ${l.sameta.text}. అర్థం: ${l.sameta.meaning}` }] : []),
    ...(l.story ? [{ label: "కథ", main: l.story.title, sub: [l.story.text, l.story.moral ? `నీతి: ${l.story.moral}` : ""].filter(Boolean).join("\n"), image: l.story.text.length < 200 ? ("kids" as const) : undefined, say: `కథ, ${l.story.title}. ${l.story.text}${l.story.moral ? ` నీతి: ${l.story.moral}` : ""}` }] : []),
    ...(d.poem ? [{ label: "పద్యం", main: d.poem.title, sub: `${cut(d.poem.text, 380)}\n— మిరియాల వెంకటరత్నం`, image: "poet" as const, say: `పద్యం, ${d.poem.title}. ${cutSay(d.poem.text, 380)}` }] : []),
    ...(l.gita ? [{ label: "గీత", main: l.gita.ref, sub: [cut(l.gita.sloka, 240), l.gita.meaning ? `భావం: ${cut(l.gita.meaning, 220)}` : ""].filter(Boolean).join("\n"), say: `గీత, ${sayRef(l.gita.ref)}. ${cutSay(l.gita.sloka, 220)}${l.gita.meaning ? ` భావం: ${cutSay(l.gita.meaning, 220)}` : ""}` }] : []),
    { label: "సంధి", main: `${l.sandhi.before} = ${l.sandhi.after}`, sub: [l.sandhi.name, l.sandhi.meaning ? `అర్థం: ${l.sandhi.meaning}` : ""].filter(Boolean).join("\n"), say: `సంధి, ${l.sandhi.name}. ${l.sandhi.before.replace(/\s*\+\s*/g, ", ")} కలిస్తే ${l.sandhi.after}.${l.sandhi.meaning ? ` అర్థం: ${l.sandhi.meaning}` : ""}` },
    { label: "సమాసం", main: l.samasa.samasa, sub: `విగ్రహం: ${l.samasa.vigraha}\n${l.samasa.name}`, say: `సమాసం, ${l.samasa.name}. ${l.samasa.samasa}. విగ్రహం: ${l.samasa.vigraha}.` },
    { label: "పంచాంగం", main: d.city || "పంచాంగం", sub: [...d.panchangLines, d.festival ? `ఈ రోజు: ${d.festival}` : ""].filter(Boolean).join("\n"), say: `పంచాంగం${d.city ? `, ${d.city}` : ""}. ${d.panchangLines.join(". ")}.${d.festival ? ` ఈ రోజు ${d.festival}.` : ""}` },
    { label: "తిథి", main: d.day.tithi, sub: `${d.day.paksha}\n${d.day.tithiEnd}`, say: `తిథి ${d.day.tithi}, ${d.day.paksha}.` },
    { label: "నక్షత్రం", main: d.day.nak, sub: d.day.nakEnd, say: `నక్షత్రం ${d.day.nak}.` },
    { label: "వారం", main: d.day.vara, say: `${d.day.vara}.` },
    { label: "సంవత్సరం", main: `శ్రీ ${d.day.samvatsara}`, sub: "నామ సంవత్సరం", say: `శ్రీ ${d.day.samvatsara} నామ సంవత్సరం.` },
    { label: "మాసం", main: d.day.masa, sub: "మాసం", say: `${d.day.masa} మాసం.` },
    { label: "ఋతువు", main: d.day.ritu, sub: "ఋతువు", say: `${d.day.ritu} ఋతువు.` },
    { label: "ఆయనం", main: d.day.ayana, sub: `సూర్యుడు ${d.day.ayana.startsWith("ఉత్తర") ? "ఉత్తరం" : "దక్షిణం"} వైపు`, say: `${d.day.ayana}.` },
  ];
  const numbered: SlideSpec[] = items.map((it, i) => ({ ...it, kind: "item", num: i + 1, say: speech(`${numberToTelugu(i + 1)}. ${it.say}`) }));
  return [
    { kind: "title", main: "ఈ రోజు తెలుగు నేర్చుకుందాం", sub: d.dateLine, image: "kids", say: `ఈ రోజు తెలుగు నేర్చుకుందాం. ${d.dateLine}.` },
    ...numbered,
    { kind: "end", main: "చదవండి · వినండి · నేర్చుకోండి", sub: d.site, image: "kids", say: "రత్నాలబాల. చదవండి, వినండి, నేర్చుకోండి." },
  ];
}

/** slides గీయడం → JPEG Blobs (అదే వరుస). onEach: ఒక్కొక్కటి అయినప్పుడు (ప్రగతి కోసం). */
export async function drawTodaySlides(d: TodayPoster, specs: SlideSpec[], onEach?: (done: number, total: number) => void, quality = 0.8): Promise<Blob[]> {
  const fontOk = await loadPosterFont(d.font);
  const HEAD = posterFamily();
  const l = d.learning;
  const [kids, poet, logo, letterPic, wordPic] = await Promise.all([
    loadImg("/cartoonkids1.png"),
    d.poem ? loadImg("/CartoonStyle.png") : Promise.resolve(null),
    loadImg("/icons/icon-192.png"),
    l.letter.picture ? loadImg(l.letter.picture.src) : Promise.resolve(null),
    wordImg(l.word),
  ]);
  const pics = { kids, poet, letter: letterPic, word: wordPic } as const;
  const gridWords = [...new Set(specs.flatMap((sp) => sp.grid ?? []))];
  const gridPics = new Map(await Promise.all(gridWords.map(async (w) => [w, await wordImg(w)] as const)));
  const items = specs.filter((s) => s.kind === "item").length;
  const digits = (n: number | string) => (d.teluguDigits ? toTeluguDigits(n) : String(n));

  const cv = document.createElement("canvas");
  cv.width = W;
  cv.height = H;
  const ctx = cv.getContext("2d")!;
  ctx.textBaseline = "top";
  ctx.imageSmoothingQuality = "high";

  const font = (w: 400 | 700, px: number, fam = BODY_FAMILY) => `${w} ${Math.round(px)}px ${fam}`;
  const center = (t: string, y: number, f: string, color: string) => {
    ctx.font = f;
    ctx.fillStyle = color;
    ctx.fillText(t, (W - ctx.measureText(t).width) / 2, y);
  };
  /** పెట్టెలో సరిపోయే అతి పెద్ద అక్షరాలు: px నుంచి min వరకు తగ్గిస్తూ, maxLines లోపు */
  const fit = (t: string, maxW: number, maxH: number, px: number, min: number, w: 400 | 700, fam: string, lh = 1.3) => {
    let size = px;
    let lines: string[] = [];
    for (; size >= min; size -= 4) {
      ctx.font = font(w, size, fam);
      lines = wrap(ctx, t, maxW);
      if (lines.length * size * lh <= maxH && lines.every((x) => ctx.measureText(x).width <= maxW)) break;
    }
    size = Math.max(size, min);
    ctx.font = font(w, size, fam);
    return { size, lines: wrap(ctx, t, maxW), lh: size * lh };
  };
  const drawImage = (im: HTMLImageElement | null, x: number, y: number, w: number, h: number) => {
    if (!im) return 0;
    const r = Math.min(w / im.width, h / im.height);
    const iw = im.width * r;
    const ih = im.height * r;
    ctx.drawImage(im, x + (w - iw) / 2, y, iw, ih);
    return ih;
  };

  const out: Blob[] = [];
  for (const [i, s] of specs.entries()) {
    // నేపథ్యం: తెలుపు నుంచి లేత నీలం
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, C.bg1);
    g.addColorStop(1, C.bg2);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);

    // పై పట్టీ: రత్నాలబాల · పాఠం · తేదీ
    let bx = PAD;
    if (logo) {
      ctx.drawImage(logo, PAD, 64, 64, 64);
      bx += 82;
    }
    ctx.font = font(700, 40);
    ctx.fillStyle = C.accent;
    ctx.fillText("రత్నాలబాల", bx, 66);
    ctx.font = font(400, 30);
    ctx.fillStyle = C.muted;
    ctx.fillText(d.dateLine, bx, 118);

    // కింద పట్టీ: ప్రగతి చుక్కలు + site
    ctx.fillStyle = C.band;
    ctx.fillRect(0, H - 150, W, 150);
    if (s.kind === "item" && s.num) {
      const dotW = Math.min(36, (W - PAD * 2) / items);
      const startX = (W - dotW * items) / 2;
      for (let k = 1; k <= items; k++) {
        ctx.fillStyle = k === s.num ? C.gold : k < s.num ? "#9fb8dd" : "#355f9b";
        ctx.beginPath();
        ctx.arc(startX + dotW * (k - 0.5), H - 112, k === s.num ? 11 : 7, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    center(d.site, H - 76, font(700, 34), "#ffffff");

    if (s.kind === "title" || s.kind === "end") {
      const top = 300;
      const ih = s.image === "kids" ? drawImage(pics.kids, PAD, top, W - PAD * 2, 620) : 0;
      let y = top + (ih ? ih + 70 : 160);
      const t = fit(s.main, W - PAD * 2, 420, 110, 56, 700, HEAD, 1.25);
      ctx.fillStyle = C.accent;
      for (const line of t.lines) {
        center(line, y, font(700, t.size, HEAD), C.accent);
        y += t.lh;
      }
      y += 30;
      if (s.sub) {
        center(s.sub, y, font(700, 44), C.ink);
        y += 80;
      }
      if (s.kind === "title") {
        center(`పాఠం ${digits(lessonNumber())} · ${digits(items)} భాగాలు`, y, font(400, 36), C.muted);
        center(`ఈ రోజు ఫాంట్: ${fontOk ? d.font.label : "నోటో సాన్స్ తెలుగు"}`, y + 60, font(400, 32), C.muted);
      }
    } else {
      // సంఖ్య + పేరు (చిప్)
      const chip = `${digits(s.num ?? 0)} · ${s.label}`;
      ctx.font = font(700, 54);
      const cw = ctx.measureText(chip).width + 64;
      ctx.fillStyle = C.chip;
      ctx.beginPath();
      ctx.roundRect((W - cw) / 2, 220, cw, 92, 46);
      ctx.fill();
      center(chip, 236, font(700, 54), C.accent);
      ctx.fillStyle = C.accent;
      ctx.fillRect(PAD, 350, W - PAD * 2, 5);

      // ముందు కొలిచి (బొమ్మ, ముఖ్య మాట, వివరం), తర్వాత ఖాళీ మధ్యలో గీస్తాం — పై భాగంలో గుమిగూడకుండా
      const top = 400;
      const bottom = H - 190;
      const room = bottom - top;
      const im = s.image ? pics[s.image] : null;
      const hasSub = !!s.sub;
      // ఇలాంటి పదాలు: 3 వరుసలో, ఒక్కో పదం బొమ్మ + పేరు
      const grid = s.grid ?? [];
      const cols = 3;
      const rows = Math.ceil(grid.length / cols);
      const cellW = (W - PAD * 2) / cols;
      const cellImg = 200;
      const cellH = cellImg + 90;
      const gridH = rows ? 70 + rows * cellH : 0;
      const imgBox = im ? (grid.length ? 380 : hasSub ? 520 : 680) : 0;
      const imgH = im ? Math.min(imgBox, (im.height / im.width) * (W - PAD * 2)) : 0;
      const afterImg = imgH ? 40 : 0;
      const free = room - gridH;
      const mainMax = hasSub ? Math.min((free - imgH - afterImg) * 0.55, 620) : free - imgH - afterImg;
      const m = fit(s.main, W - PAD * 2, mainMax, im ? (grid.length ? 130 : 160) : 220, 56, 700, HEAD, 1.22);
      const mainH = m.lines.length * m.lh;
      const subGap = hasSub ? 44 : 0;
      const sub = hasSub ? fit(s.sub!, W - PAD * 2, free - imgH - afterImg - mainH - subGap, s.sub!.length < 90 ? 66 : 56, 30, 400, BODY_FAMILY, 1.45) : null;
      const subH = sub ? Math.min(sub.lines.length * sub.lh, free - imgH - afterImg - mainH - subGap) : 0;
      const block = imgH + afterImg + mainH + subGap + subH + gridH;
      let y = top + Math.max(0, (room - block) / 2.2);
      if (im) {
        drawImage(im, PAD, y, W - PAD * 2, imgH);
        y += imgH + afterImg;
      }
      for (const line of m.lines) {
        center(line, y, font(700, m.size, HEAD), C.ink);
        y += m.lh;
      }
      if (sub) {
        y += subGap;
        for (const line of sub.lines) {
          if (y + sub.lh > bottom - gridH + 4) break;
          center(line, y, font(400, sub.size), C.muted);
          y += sub.lh;
        }
      }
      if (grid.length) {
        y += 30;
        center("ఇలాంటి పదాలు", y, font(700, 40), C.accent);
        y += 70;
        grid.forEach((w, k) => {
          const cx = PAD + (k % cols) * cellW;
          const cy = y + Math.floor(k / cols) * cellH;
          ctx.fillStyle = "#ffffff";
          ctx.beginPath();
          ctx.roundRect(cx + 10, cy, cellW - 20, cellH - 14, 24);
          ctx.fill();
          const pic = gridPics.get(w) ?? null;
          if (pic) drawImage(pic, cx + 20, cy + 10, cellW - 40, cellImg - 10);
          const f = fit(w, cellW - 40, 70, pic ? 48 : 64, 28, 700, HEAD, 1.1);
          const ty = pic ? cy + cellImg + 8 : cy + (cellH - 14 - f.lh) / 2;
          ctx.font = font(700, f.size, HEAD);
          ctx.fillStyle = C.ink;
          const t = f.lines[0] ?? w;
          ctx.fillText(t, cx + (cellW - ctx.measureText(t).width) / 2, ty);
        });
      }
    }
    out.push(await new Promise<Blob>((ok, bad) => cv.toBlob((b) => (b ? ok(b) : bad(new Error("jpeg"))), "image/jpeg", quality)));
    onEach?.(i + 1, specs.length);
  }
  return out;
}
