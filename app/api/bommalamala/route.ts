import { NextResponse } from "next/server";

export const maxDuration = 120;

const MAX_IMAGE_BYTES = 12 * 1024 * 1024;
const IMAGE_TYPES = new Set(["image/png", "image/jpeg", "image/webp"]);

export async function POST(request: Request) {
  try {
    const endpointUrl = process.env.HF_INFERENCE_ENDPOINT_URL;
    const token = process.env.HF_TOKEN;
    if (!endpointUrl || !token) {
      console.error("POST /api/bommalamala: inference endpoint configuration is missing");
      return NextResponse.json({ error: "image_service_unavailable" }, { status: 503 });
    }
    let endpoint: URL;
    try {
      endpoint = new URL(endpointUrl);
    } catch {
      console.error("POST /api/bommalamala: inference endpoint URL is invalid");
      return NextResponse.json({ error: "image_service_unavailable" }, { status: 503 });
    }
    if (endpoint.protocol !== "https:" || !endpoint.hostname.endsWith(".endpoints.huggingface.cloud")) {
      console.error("POST /api/bommalamala: inference endpoint must be a Hugging Face HTTPS endpoint");
      return NextResponse.json({ error: "image_service_unavailable" }, { status: 503 });
    }

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      console.error("POST /api/bommalamala: request body was not valid JSON");
      return NextResponse.json({ error: "invalid_request" }, { status: 400 });
    }

    if (!body || typeof body !== "object" || !("word" in body) || typeof body.word !== "string") {
      console.error("POST /api/bommalamala: request did not contain a string word");
      return NextResponse.json({ error: "invalid_word" }, { status: 400 });
    }

    const word = body.word.trim();
    if (word.length < 1 || word.length > 40 || !/^[\u0C00-\u0C7F\s]+$/u.test(word)) {
      console.error("POST /api/bommalamala: word failed Telugu input validation");
      return NextResponse.json({ error: "invalid_word" }, { status: 400 });
    }

    const prompt = `Cute flat children's book cartoon illustration of the Telugu word "${word}", simple shapes, bright colors, clean white background, centered subject, no text, square composition`;
    const upstream = await fetch(endpointUrl, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        inputs: prompt,
        parameters: {
          num_inference_steps: 2,
          guidance_scale: 0,
          width: 512,
          height: 512,
        },
      }),
      signal: AbortSignal.timeout(110_000),
      cache: "no-store",
    });

    if (!upstream.ok) {
      console.error(`POST /api/bommalamala: inference endpoint returned HTTP ${upstream.status}`);
      return NextResponse.json({ error: "image_generation_failed" }, { status: 502 });
    }

    const contentType = upstream.headers.get("content-type")?.split(";")[0].trim().toLowerCase();
    if (!contentType || !IMAGE_TYPES.has(contentType)) {
      console.error("POST /api/bommalamala: inference endpoint returned a non-image response");
      return NextResponse.json({ error: "invalid_image_response" }, { status: 502 });
    }

    const image = await upstream.arrayBuffer();
    if (image.byteLength === 0 || image.byteLength > MAX_IMAGE_BYTES) {
      console.error("POST /api/bommalamala: inference endpoint returned an invalid image size");
      return NextResponse.json({ error: "invalid_image_response" }, { status: 502 });
    }

    return new Response(image, {
      headers: {
        "Content-Type": contentType,
        "Cache-Control": "no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    console.error("POST /api/bommalamala: image generation request failed", error);
    return NextResponse.json({ error: "image_generation_failed" }, { status: 502 });
  }
}
