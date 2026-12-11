import { NextRequest, NextResponse } from "next/server";
import { teluguSpeech, toGender } from "@/lib/ttsServer";
import { dailyLimit, limitFromEnv } from "@/lib/dailyLimit";

/* No `export const runtime = "nodejs"`: with cacheComponents it fails the build
   ("Route segment config runtime is not compatible"). Node.js is already the
   default and the only runtime Cache Components supports, so nothing changes. */

const MAX_TEXT_LENGTH = 5000; // sanity cap against abuse via giant payloads
// ఒక పరికరం నుంచి రోజుకు ఎన్ని గొంతు requests. ఒక పెద్ద పుస్తకం మొత్తం వినడానికి సుమారు 300–400 సరిపోతాయి.
const TTS_DAILY_LIMIT = limitFromEnv("TTS_DAILY_LIMIT", 1500);

// గొంతు: ఏదీ చెప్పకపోతే Microsoft శ్రుతి (స్త్రీ). Edge రాకపోతే Google: మాట ఎప్పుడూ వస్తుంది.
// ఏ గొంతు వచ్చిందో X-TTS-Source header లో (edge / google / svara).

// ── Svara: handled entirely in Python (api/main), which calls
// kenpath/svara-tts-v1's free Hugging Face Space. ఆ ఉచిత Space తరచూ నిద్రపోతుంది / quota
// అయిపోతుంది — అందుకే 25 సెకన్లలో రాకపోతే అదే గొంతు రకం (స్త్రీ / మగ) Microsoft గొంతుతో
// చెబుతాం: వినేవారికి ఎప్పుడూ మాట వస్తుంది. X-TTS-Fallback header లో ఏం జరిగిందో.
const SVARA_TIMEOUT_MS = 25_000;

async function generateSvara(text: string, voiceChoice: string, origin: string): Promise<{ audio: Buffer; type: string }> {
  const res = await fetch(`${origin}/api/main?endpoint=svara`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ text, voice: voiceChoice }),
    signal: AbortSignal.timeout(SVARA_TIMEOUT_MS),
  });

  if (!res.ok) {
    const errBody = await res.json().catch(() => ({}));
    throw new Error(errBody.error ?? `Svara TTS failed: ${res.status}`);
  }

  const type = res.headers.get("content-type")?.split(";")[0] || "audio/wav";
  const audio = Buffer.from(await res.arrayBuffer());
  if (audio.length < 1000) throw new Error("Svara returned no audio");
  return { audio, type };
}

export async function POST(req: NextRequest) {
  let payload: { text?: string; source?: string; voice?: string };

  try {
    payload = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const text = (payload.text ?? "").trim();
  const source = payload.source ?? "edge";
  const voiceChoice = toGender(payload.voice);

  if (!text) {
    return NextResponse.json({ error: "Missing 'text' field." }, { status: 400 });
  }

  if (text.length > MAX_TEXT_LENGTH) {
    return NextResponse.json(
      { error: `Text too long (max ${MAX_TEXT_LENGTH} characters).` },
      { status: 400 }
    );
  }

  const gate = await dailyLimit(req, "tts", TTS_DAILY_LIMIT);
  if (!gate.ok) {
    return NextResponse.json({ error: "ఈ రోజు గొంతు పరిమితి అయిపోయింది. రేపు మళ్ళీ వినండి." }, { status: 429, headers: gate.headers });
  }

  try {
    let audioBuffer: Buffer;
    let used: string = source;
    let type = "audio/mpeg";
    let fallback = "";

    if (source === "svara") {
      try {
        const r = await generateSvara(text, voiceChoice, req.nextUrl.origin);
        audioBuffer = r.audio;
        type = r.type;
      } catch (e) {
        console.warn("Svara unavailable, using Microsoft voice:", e instanceof Error ? e.message : e);
        const r = await teluguSpeech(text, voiceChoice, "edge");
        audioBuffer = r.audio;
        used = r.source;
        fallback = "svara-unavailable";
      }
    } else {
      const r = await teluguSpeech(text, voiceChoice, source === "google" ? "google" : "edge");
      audioBuffer = r.audio;
      used = r.source;
    }

    const headers: Record<string, string> = {
      "Content-Type": type,
      "Cache-Control": "no-store",
      "X-TTS-Source": used,
      "Access-Control-Expose-Headers": "X-TTS-Source, X-TTS-Fallback",
    };
    if (fallback) headers["X-TTS-Fallback"] = fallback;
    return new NextResponse(new Uint8Array(audioBuffer), { status: 200, headers });
  } catch (err) {
    console.error("TTS generation failed:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "TTS generation failed." },
      { status: 500 }
    );
  }
}