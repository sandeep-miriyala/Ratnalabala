/* రోజువారీ పరిమితి — Next.js API routes కోసం (TTS, PDF అక్షరాలు, లిపిమాల ఫైల్ విశ్లేషణ).
   ఒక పరికరం (IP) నుంచి ఒక రోజులో ఎన్ని requests: Neon లో ఒక చిన్న లెక్క (api_daily_counts).
     const gate = await dailyLimit(req, "tts", 600);
     if (!gate.ok) return NextResponse.json({ error: gate.message }, { status: 429, headers: gate.headers });
   గోప్యత: IP ను నేరుగా దాచము — (రోజు + IP + secret) నుంచి 32 అక్షరాల hash మాత్రమే; రోజు మారితే అదే IP కి వేరే hash.
   2 రోజుల కంటే పాత వరుసలు తనంతట తామే తొలగుతాయి.
   Database అందకపోతే (లేదా NEON_DATABASE_URL లేకపోతే): ఈ server instance memory లో లెక్క — site ఆగదు. */

import { createHash } from "node:crypto";
import { neon } from "@neondatabase/serverless";

type Result = { ok: boolean; count: number; limit: number; message: string; headers: Record<string, string> };

const DB_URL = process.env.NEON_DATABASE_URL || "";
const SALT = process.env.CRON_SECRET || process.env.ADMIN_INITIAL_PASSWORD || "ratnalabala";
let schemaReady = false;
const memory = new Map<string, number>(); // ఒకే instance లో (database లేనప్పుడు)

function today(): string {
  // భారత కాలమానం ప్రకారం రోజు (అర్ధరాత్రి IST కి మళ్ళీ మొదలు)
  return new Date(Date.now() + 5.5 * 3600_000).toISOString().slice(0, 10);
}

export function clientKey(req: Request, day = today()): string {
  const fwd = req.headers.get("x-forwarded-for") || "";
  const ip = fwd.split(",")[0].trim() || req.headers.get("x-real-ip") || "local";
  return createHash("sha256").update(`${day}|${ip}|${SALT}`).digest("hex").slice(0, 32);
}

function result(count: number, limit: number): Result {
  const ok = count <= limit;
  return {
    ok,
    count,
    limit,
    message: ok ? "" : "ఈ రోజుకు పరిమితి అయిపోయింది. రేపు మళ్ళీ ప్రయత్నించండి.",
    headers: { "X-RateLimit-Limit": String(limit), "X-RateLimit-Remaining": String(Math.max(0, limit - count)) },
  };
}

function inMemory(bucket: string, key: string, day: string, limit: number): Result {
  const k = `${day}|${bucket}|${key}`;
  const n = (memory.get(k) ?? 0) + 1;
  memory.set(k, n);
  if (memory.size > 20_000) {
    for (const old of memory.keys()) if (!old.startsWith(day)) memory.delete(old);
  }
  return result(n, limit);
}

export async function dailyLimit(req: Request, bucket: string, limit: number): Promise<Result> {
  const day = today();
  const key = clientKey(req, day);
  if (!DB_URL || process.env.RB_API_EMULATOR) return inMemory(bucket, key, day, limit);
  try {
    const sql = neon(DB_URL);
    if (!schemaReady) {
      await sql`CREATE TABLE IF NOT EXISTS api_daily_counts (
        day DATE NOT NULL, bucket VARCHAR(20) NOT NULL, client CHAR(32) NOT NULL, n INTEGER NOT NULL DEFAULT 0,
        PRIMARY KEY (day, bucket, client))`;
      schemaReady = true;
    }
    const rows = (await sql`
      INSERT INTO api_daily_counts (day, bucket, client, n) VALUES (${day}::date, ${bucket}, ${key}, 1)
      ON CONFLICT (day, bucket, client) DO UPDATE SET n = api_daily_counts.n + 1
      RETURNING n`) as { n: number }[];
    if (Math.random() < 0.01) {
      // అప్పుడప్పుడు పాతవి తీసేయడం (వేరే cron అక్కర్లేదు)
      void sql`DELETE FROM api_daily_counts WHERE day < ${day}::date - 1`.catch(() => {});
    }
    return result(Number(rows[0]?.n ?? 1), limit);
  } catch (e) {
    console.warn("dailyLimit: database unavailable, counting in memory:", e instanceof Error ? e.message : e);
    return inMemory(bucket, key, day, limit);
  }
}

/** env నుంచి పరిమితి (లేకపోతే default) */
export function limitFromEnv(name: string, fallback: number): number {
  const n = Number(process.env[name]);
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : fallback;
}
