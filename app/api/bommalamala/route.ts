import { NextResponse } from "next/server";

export const maxDuration = 60;

const HORDE_API = "https://stablehorde.net/api/v2";
const HORDE_HEADERS = {
  apikey: "0000000000",
  "Client-Agent": "Ratnalabala:3.0.0",
};
const MAX_IMAGE_BYTES = 12 * 1024 * 1024;
const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

export async function POST(request: Request) {
  try {
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      console.error("POST /api/bommalamala: request body was not valid JSON");
      return NextResponse.json({ error: "invalid_request" }, { status: 400 });
    }

    if (!isRecord(body) || typeof body.word !== "string") {
      console.error("POST /api/bommalamala: request did not contain a string word");
      return NextResponse.json({ error: "invalid_word" }, { status: 400 });
    }

    const word = body.word.trim();
    if (word.length < 1 || word.length > 40 || !/^[\u0C00-\u0C7F\s]+$/u.test(word)) {
      console.error("POST /api/bommalamala: word failed Telugu input validation");
      return NextResponse.json({ error: "invalid_word" }, { status: 400 });
    }

    const prompt = `Cute flat children's book cartoon illustration of the Telugu word "${word}", simple shapes, bright colors, clean white background, centered subject, no text, square composition`;
    const upstream = await fetch(`${HORDE_API}/generate/async`, {
      method: "POST",
      headers: { ...HORDE_HEADERS, "Content-Type": "application/json" },
      body: JSON.stringify({
        prompt,
        params: { n: 1, width: 512, height: 512, steps: 20 },
        models: ["Dreamshaper"],
        nsfw: false,
        censor_nsfw: true,
        r2: false,
      }),
      signal: AbortSignal.timeout(20_000),
      cache: "no-store",
    });

    if (!upstream.ok) {
      console.error(`POST /api/bommalamala: AI Horde returned HTTP ${upstream.status}`);
      return NextResponse.json({ error: "image_generation_unavailable" }, { status: 502 });
    }

    const result: unknown = await upstream.json();
    if (!isRecord(result) || typeof result.id !== "string" || !/^[\da-f-]{36}$/i.test(result.id)) {
      console.error("POST /api/bommalamala: AI Horde returned an invalid job id");
      return NextResponse.json({ error: "image_generation_unavailable" }, { status: 502 });
    }

    return NextResponse.json({ id: result.id }, { status: 202 });
  } catch (error) {
    console.error("POST /api/bommalamala: image job submission failed", error);
    return NextResponse.json({ error: "image_generation_unavailable" }, { status: 502 });
  }
}

export async function GET(request: Request) {
  try {
    const jobId = new URL(request.url).searchParams.get("id");
    if (!jobId || !/^[\da-f-]{36}$/i.test(jobId)) {
      console.error("GET /api/bommalamala: invalid or missing job id");
      return NextResponse.json({ error: "invalid_job_id" }, { status: 400 });
    }

    const checkResponse = await fetch(`${HORDE_API}/generate/check/${jobId}`, {
      headers: HORDE_HEADERS,
      signal: AbortSignal.timeout(20_000),
      cache: "no-store",
    });
    if (!checkResponse.ok) {
      console.error(`GET /api/bommalamala: AI Horde status check returned HTTP ${checkResponse.status}`);
      return NextResponse.json({ error: "image_generation_unavailable" }, { status: 502 });
    }

    const check: unknown = await checkResponse.json();
    if (!isRecord(check)) {
      console.error("GET /api/bommalamala: AI Horde returned an invalid status response");
      return NextResponse.json({ error: "image_generation_unavailable" }, { status: 502 });
    }
    if (check.faulted === true || check.is_possible === false) {
      console.error("GET /api/bommalamala: AI Horde could not complete the image job");
      return NextResponse.json({ error: "image_generation_unavailable" }, { status: 502 });
    }
    if (check.done !== true) {
      const retryAfter = typeof check.wait_time === "number" ? Math.max(2, Math.min(10, check.wait_time)) : 4;
      return NextResponse.json({ status: "pending", retryAfter }, { status: 202 });
    }

    const resultResponse = await fetch(`${HORDE_API}/generate/status/${jobId}`, {
      headers: HORDE_HEADERS,
      signal: AbortSignal.timeout(20_000),
      cache: "no-store",
    });
    if (!resultResponse.ok) {
      console.error(`GET /api/bommalamala: AI Horde image fetch returned HTTP ${resultResponse.status}`);
      return NextResponse.json({ error: "image_generation_unavailable" }, { status: 502 });
    }

    const result: unknown = await resultResponse.json();
    if (!isRecord(result) || !Array.isArray(result.generations) || !isRecord(result.generations[0])) {
      console.error("GET /api/bommalamala: AI Horde returned no image generations");
      return NextResponse.json({ error: "invalid_image_response" }, { status: 502 });
    }

    const imageData = result.generations[0].img;
    const match =
      typeof imageData === "string"
        ? /^data:(image\/(?:png|jpeg|webp));base64,([A-Za-z0-9+/=\r\n]+)$/i.exec(imageData)
        : null;
    if (!match || match[2].length > Math.ceil((MAX_IMAGE_BYTES * 4) / 3)) {
      console.error("GET /api/bommalamala: AI Horde returned an unsupported image payload");
      return NextResponse.json({ error: "invalid_image_response" }, { status: 502 });
    }

    const binary = atob(match[2].replace(/\s/g, ""));
    if (binary.length === 0 || binary.length > MAX_IMAGE_BYTES) {
      console.error("GET /api/bommalamala: AI Horde returned an invalid image size");
      return NextResponse.json({ error: "invalid_image_response" }, { status: 502 });
    }
    const image = Uint8Array.from(binary, (character) => character.charCodeAt(0));
    const contentType = match[1].toLowerCase();

    return new Response(image, {
      headers: {
        "Content-Type": contentType,
        "Cache-Control": "no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    console.error("GET /api/bommalamala: image job polling failed", error);
    return NextResponse.json({ error: "image_generation_unavailable" }, { status: 502 });
  }
}
