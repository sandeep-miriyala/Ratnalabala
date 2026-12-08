import { NextRequest, NextResponse } from "next/server";
import { teluguSpeech, toGender } from "@/lib/ttsServer";

/* No `export const runtime = "nodejs"`: with cacheComponents it fails the build
   ("Route segment config runtime is not compatible"). Node.js is already the
   default and the only runtime Cache Components supports, so nothing changes. */

const MAX_TEXT_LENGTH = 5000; // sanity cap against abuse via giant payloads

// గొంతు: ఏదీ చెప్పకపోతే Microsoft శ్రుతి (స్త్రీ). Edge రాకపోతే Google: మాట ఎప్పుడూ వస్తుంది.
// ఏ గొంతు వచ్చిందో X-TTS-Source header లో (edge / google / svara).

// ── Svara: handled entirely in Python (api/main), which calls
// kenpath/svara-tts-v1's free Hugging Face Space via gradio_client.
// This route just forwards the request.
async function generateSvara(text: string, voiceChoice: string, origin: string): Promise<Buffer> {
  const res = await fetch(`${origin}/api/main?endpoint=svara`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ text, voice: voiceChoice }),
  });

  if (!res.ok) {
    const errBody = await res.json().catch(() => ({}));
    throw new Error(errBody.error ?? `Svara TTS failed: ${res.status}`);
  }

  const arrayBuffer = await res.arrayBuffer();
  return Buffer.from(arrayBuffer);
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

  try {
    let audioBuffer: Buffer;
    let used: string = source;

    if (source === "svara") {
      audioBuffer = await generateSvara(text, voiceChoice, req.nextUrl.origin);
    } else {
      const r = await teluguSpeech(text, voiceChoice, source === "google" ? "google" : "edge");
      audioBuffer = r.audio;
      used = r.source;
    }

    return new NextResponse(new Uint8Array(audioBuffer), {
      status: 200,
      headers: {
        "Content-Type": "audio/mpeg",
        "Cache-Control": "no-store",
        "X-TTS-Source": used,
      },
    });
  } catch (err) {
    console.error("TTS generation failed:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "TTS generation failed." },
      { status: 500 }
    );
  }
}