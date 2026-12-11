"use client";

/* తెలుగు మాట — ఒకే చోట (గుణింతాలు, పుస్తకాలు, ఆటలు).
   Microsoft శ్రుతి (స్త్రీ) / మోహన్ (మగ) — /api/tts ద్వారా; ఫోన్‌లో తెలుగు గొంతు లేకపోయినా పనిచేస్తుంది.
   ఒకేసారి ఒక్కటే మాట్లాడుతుంది: కొత్తది మొదలైతే పాతది ఆగుతుంది.

     await say("క")                       — ఒక్కటి, అయిపోయే వరకు ఆగుతుంది
     await sayAll(["క","కా"], {onIndex})   — వరుసగా; stopSpeaking() తో ఆపవచ్చు
*/

export type Voice = "female" | "male";

const cache = new Map<string, string>(); // text|voice → blob URL (ఒకే పదం మళ్ళీ అడగకుండా)
let audio: HTMLAudioElement | null = null;
let runId = 0;

async function urlFor(text: string, voice: Voice): Promise<string> {
  const key = `${voice}|${text}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const res = await fetch("/api/tts", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ text, voice, source: "edge" }),
  });
  if (!res.ok) throw new Error("మాట రాలేదు. ఇంటర్నెట్ చూసి మళ్ళీ నొక్కండి.");
  const url = URL.createObjectURL(await res.blob());
  if (cache.size > 300) {
    const first = cache.keys().next().value as string;
    URL.revokeObjectURL(cache.get(first)!);
    cache.delete(first);
  }
  cache.set(key, url);
  return url;
}

function play(url: string, id: number, rate = 1): Promise<void> {
  return new Promise((resolve) => {
    if (id !== runId) return resolve();
    audio?.pause();
    audio = new Audio(url);
    audio.playbackRate = rate;
    audio.onended = () => resolve();
    audio.onerror = () => resolve();
    audio.onpause = () => resolve();
    audio.play().catch(() => resolve());
  });
}

export function stopSpeaking() {
  runId++;
  audio?.pause();
  audio = null;
}

export async function say(text: string, opts: { voice?: Voice; rate?: number } = {}): Promise<void> {
  const id = ++runId;
  audio?.pause();
  const t = text.trim();
  if (!t) return;
  const url = await urlFor(t, opts.voice ?? "female");
  await play(url, id, opts.rate);
}

/** వరుసగా చదవడం. తర్వాతి మాటను ముందే తెచ్చుకుంటుంది (మధ్యలో ఆగకుండా). */
export async function sayAll(
  texts: string[],
  opts: { voice?: Voice; rate?: number; gapMs?: number; onIndex?: (i: number) => void } = {},
): Promise<boolean> {
  const id = ++runId;
  audio?.pause();
  const voice = opts.voice ?? "female";
  const list = texts.map((t) => t.trim()).filter(Boolean);
  let next: Promise<string> | null = list.length ? urlFor(list[0], voice) : null;
  for (let i = 0; i < list.length; i++) {
    if (id !== runId) return false;
    const url = await next!;
    next = i + 1 < list.length ? urlFor(list[i + 1], voice).catch(() => "") : null;
    opts.onIndex?.(i);
    if (url) await play(url, id, opts.rate);
    if (opts.gapMs) await new Promise((r) => setTimeout(r, opts.gapMs));
  }
  return id === runId;
}

/** పొడవైన పాఠాన్ని మాటకు తగిన ముక్కలుగా (వాక్యాలు, ~220 అక్షరాలు) */
export function chunkText(text: string, max = 220): string[] {
  const parts = text
    .replace(/\s+/g, " ")
    .split(/(?<=[.!?।॥|])\s+|\n/)
    .map((s) => s.trim())
    .filter(Boolean);
  const out: string[] = [];
  let cur = "";
  for (const p of parts) {
    if ((cur + " " + p).trim().length > max && cur) {
      out.push(cur);
      cur = p;
    } else cur = (cur + " " + p).trim();
    while (cur.length > max * 1.6) {
      const cut = cur.lastIndexOf(" ", max) > 40 ? cur.lastIndexOf(" ", max) : max;
      out.push(cur.slice(0, cut));
      cur = cur.slice(cut).trim();
    }
  }
  if (cur) out.push(cur);
  return out;
}
