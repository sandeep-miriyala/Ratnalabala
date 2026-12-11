/* ═══════════════════════════════════════════════════════════════
   Server లో తెలుగు మాట (app/api/tts, app/api/poem-video రెండూ ఇదే వాడతాయి)

   1. Microsoft Edge గొంతు: స్త్రీ = శ్రుతి (te-IN-ShrutiNeural), పురుషుడు = మోహన్ (te-IN-MohanNeural)
      ఎక్కువసేపు ఆగం (12 సెకన్లు): Vercel లో ఒక function కి సమయ పరిమితి ఉంది.
   2. అదీ రాకపోతే: Google తెలుగు గొంతు, మాట అసలు రాకుండా ఉండకూడదు.
   ఎవరి సమాచారమూ పంపదు: సైట్ వాక్యాలు మాత్రమే.
   ═══════════════════════════════════════════════════════════════ */

import { EdgeTTS } from "@andresaya/edge-tts";
import * as googleTTS from "google-tts-api";
import { speakableForGoogle, speakableTelugu } from "./teluguSpeakable";

export type Gender = "female" | "male";
export type TtsSource = "edge" | "google";

/** Microsoft Edge తెలుగు గొంతులు */
export const EDGE_VOICE: Record<Gender, string> = {
  female: "te-IN-ShrutiNeural",
  male: "te-IN-MohanNeural",
};

/** ఏ గొంతూ చెప్పకపోతే: Microsoft శ్రుతి (స్త్రీ) */
export const DEFAULT_GENDER: Gender = "female";

export const toGender = (v: unknown): Gender => (v === "male" ? "male" : "female");

const MIN_AUDIO_BYTES = 200;

export async function edgeTts(text: string, gender: Gender = DEFAULT_GENDER, tries = 1, timeout = 12_000): Promise<Buffer> {
  let last: unknown;
  for (let i = 0; i < tries; i++) {
    try {
      const tts = new EdgeTTS();
      await tts.synthesize(speakableTelugu(text), EDGE_VOICE[gender], { timeout });
      const buf = await tts.toBuffer();
      if (buf.length > MIN_AUDIO_BYTES) return buf;
      last = new Error("Edge TTS returned no audio");
    } catch (e) {
      last = e;
    }
    if (i + 1 < tries) await new Promise((r) => setTimeout(r, 400 * (i + 1)));
  }
  throw last instanceof Error ? last : new Error(String(last));
}

export async function googleTts(text: string): Promise<Buffer> {
  const chunks = await googleTTS.getAllAudioBase64(speakableForGoogle(text), { lang: "te", slow: false, timeout: 15_000 });
  const buf = Buffer.concat(chunks.map((c) => Buffer.from(c.base64, "base64")));
  if (buf.length <= MIN_AUDIO_BYTES) throw new Error("Google TTS returned no audio");
  return buf;
}

/** ముందు Microsoft Edge (శ్రుతి/మోహన్), రాకపోతే Google. ఏది వచ్చిందో కూడా చెబుతుంది. */
export async function teluguSpeech(
  text: string,
  gender: Gender = DEFAULT_GENDER,
  prefer: TtsSource = "edge",
): Promise<{ audio: Buffer; source: TtsSource }> {
  const order: TtsSource[] = prefer === "google" ? ["google", "edge"] : ["edge", "google"];
  let last: unknown;
  for (const source of order) {
    try {
      // Microsoft ఒక్కోసారి మొదటి ప్రయత్నం తిరస్కరిస్తుంది: రెండుసార్లు (10 సెకన్ల చొప్పున)
      const audio = source === "edge" ? await edgeTts(text, gender, 2, 10_000) : await googleTts(text);
      return { audio, source };
    } catch (e) {
      last = e;
      console.warn(`[tts] ${source} failed:`, e instanceof Error ? e.message : e);
    }
  }
  throw last instanceof Error ? last : new Error("TTS failed");
}
