
import { NextResponse } from "next/server";
import { createClient } from "redis";

const client = createClient({
  url: process.env.REDIS_URL,
});

client.on("error", (err) => {
  console.error("Redis error:", err);
});

let connecting: Promise<void> | null = null;

async function redis() {
  if (!process.env.REDIS_URL) {
    throw new Error("REDIS_URL is not configured.");
  }
  if (!client.isOpen) {
    if (!connecting) {
      connecting = client.connect()
        .then(() => undefined)
        .finally(() => {
          connecting = null;
        });
    }
    await connecting;
  }
  return client;
}

export async function GET() {
  try {
    const r = await redis();
    const views = Number(await r.get("ratnalabala:views")) || 0;
    return NextResponse.json({ views });
  } catch (error) {
    console.error("Page-view GET failed:", error);
    return NextResponse.json({ error: "View count is temporarily unavailable." }, { status: 503 });
  }
}

export async function POST() {
  try {
    const r = await redis();
    const views = await r.incr("ratnalabala:views");
    return NextResponse.json({ views });
  } catch (error) {
    console.error("Page-view POST failed:", error);
    return NextResponse.json({ error: "View count is temporarily unavailable." }, { status: 503 });
  }
}
