/* సందర్శనల లెక్క (Redis). REDIS_URL లేకపోయినా, Redis పడిపోయినా పేజీ ఆగకూడదు — 200 + views: null.
   ముందు: రెండు పిలుపులు ఒకేసారి వస్తే రెండుసార్లు connect() → "Socket already opened" 500.
   ఇప్పుడు: ఒకే connect promise; విఫలమైతే తర్వాతి పిలుపులో మళ్ళీ ప్రయత్నం. */

import { NextResponse } from "next/server";
import { createClient } from "redis";

type Client = ReturnType<typeof createClient>;
let connecting: Promise<Client> | null = null;

function redis(): Promise<Client> | null {
  if (!process.env.REDIS_URL) return null;
  if (!connecting) {
    const client = createClient({ url: process.env.REDIS_URL, socket: { connectTimeout: 3000, reconnectStrategy: false } });
    client.on("error", (err) => console.warn("Redis:", err instanceof Error ? err.message : err));
    connecting = client.connect().then(() => client as Client);
    connecting.catch(() => {
      connecting = null; // తర్వాతి పిలుపులో మళ్ళీ
    });
  }
  return connecting;
}

const none = () => NextResponse.json({ views: null }, { headers: { "Cache-Control": "no-store" } });

export async function GET() {
  try {
    const c = redis();
    if (!c) return none();
    const views = Number(await (await c).get("ratnalabala:views")) || 0;
    return NextResponse.json({ views }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return none();
  }
}

/** ఒక్క పిలుపులో: ఈ సందర్శన లెక్కించి, మొత్తం సంఖ్య తిరిగి ఇస్తుంది */
export async function POST() {
  try {
    const c = redis();
    if (!c) return none();
    const views = await (await c).incr("ratnalabala:views");
    return NextResponse.json({ ok: true, views }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return none();
  }
}
