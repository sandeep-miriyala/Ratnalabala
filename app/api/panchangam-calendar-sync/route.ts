import { NextResponse } from "next/server";
import { createDecipheriv, createHash, timingSafeEqual } from "node:crypto";
import { neon } from "@neondatabase/serverless";
import { calcForDate } from "@/lib/panchangam/engine";

/* "మన తిథులు" — ప్రతి రోజు ఒక Vercel Cron (vercel.json) దీన్ని పిలుస్తుంది
   (Authorization: Bearer <CRON_SECRET>, Vercel దానంతట అదే పంపుతుంది).

   ఎందుకు ఇది Node/TypeScript లో (Python api/_users.py లో కాదు):
   తిథి/నక్షత్రం లెక్కలు (lib/panchangam/engine.ts, calcForDate) ఇప్పటికే ఇక్కడే
   ఉన్నాయి — ఇది స్వచ్ఛమైన గణితం (DOM/WASM అవసరం లేదు), సర్వర్‌లో అదే ఫలితాలు.
   వాడుకరి + encrypted refresh_token మాత్రం Postgres లో — అదే DB, ఏ భాష నుంచైనా చదవొచ్చు.

   ఒక్కో రన్‌లో ఒక్కో వాడుకరికి ఎంత పని:
     - కొత్తగా కనెక్ట్ అయిన వాడుకరి (synced_until IS NULL): పూర్తి SYNC_WINDOW_DAYS రోజులు
       ఒకేసారి నింపుతాం (ఒకసారే జరిగేది).
     - ఇప్పటికే సింక్ అయిన వాడుకరి: ప్రతి రోజూ విండో అంచున ఒక్క కొత్త రోజు చేరుస్తాం —
       తక్కువ Calendar API కాల్స్, వేగంగా పూర్తవుతుంది. */

export const maxDuration = 60;

const DB_URL = process.env.NEON_DATABASE_URL || "";
const CRON_SECRET = process.env.CRON_SECRET || "";
const ENC_KEY_B64 = process.env.CALENDAR_TOKEN_ENC_KEY || "";
const GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID || "";
const GOOGLE_CLIENT_SECRET = process.env.GOOGLE_CLIENT_SECRET || "";
const SYNC_WINDOW_DAYS = 30;
const MAX_USERS_PER_RUN = 200; // ఒక్కో cron రన్‌కు ఒక పరిమితి — వాడుకరులు పెరిగితే పేజింగ్ కావాలి

let schemaReady = false;

function timingSafeEqualStr(a: string, b: string): boolean {
  // పొడవు వేరైతే timingSafeEqual విసిరేస్తుంది — ముందు hash చేసి ఎప్పుడూ ఒకే పొడవుకు తెచ్చాకే
  // constant-time పోల్చుతాం (SHA-256 సమానమైతే a, b ఆచరణాత్మకంగా సమానమే).
  const bufA = createHash("sha256").update(a).digest();
  const bufB = createHash("sha256").update(b).digest();
  return timingSafeEqual(bufA, bufB);
}

/** AES-256-GCM: api/_users.py (cal_encrypt) రాసిన అదే format — base64(nonce(12) || ciphertext+tag(16)). */
function decryptToken(encoded: string): string {
  const key = Buffer.from(ENC_KEY_B64, "base64");
  const raw = Buffer.from(encoded, "base64");
  const nonce = raw.subarray(0, 12);
  const tag = raw.subarray(raw.length - 16);
  const ciphertext = raw.subarray(12, raw.length - 16);
  const decipher = createDecipheriv("aes-256-gcm", key, nonce);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(ciphertext), decipher.final()]).toString("utf-8");
}

async function refreshAccessToken(refreshToken: string): Promise<string | null> {
  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      refresh_token: refreshToken,
      client_id: GOOGLE_CLIENT_ID,
      client_secret: GOOGLE_CLIENT_SECRET,
      grant_type: "refresh_token",
    }),
  });
  if (!res.ok) {
    console.error(`panchangam-calendar-sync: token refresh failed (${res.status})`);
    return null;
  }
  const data: unknown = await res.json();
  const token = data && typeof data === "object" && "access_token" in data ? (data as { access_token?: unknown }).access_token : null;
  return typeof token === "string" ? token : null;
}

function dateStr(d: Date): string {
  return d.toISOString().slice(0, 10);
}

function addDays(d: Date, n: number): Date {
  const copy = new Date(d);
  copy.setUTCDate(copy.getUTCDate() + n);
  return copy;
}

/** ఒక రోజుకు event id — నిర్ణయాత్మకం (user+date), కాబట్టి మళ్ళీ సింక్ చేస్తే insert కాదు, update అవుతుంది. */
function eventIdFor(userId: number, day: string): string {
  // Google event id: [a-v0-9]{5,1024} మాత్రమే అంగీకరిస్తుంది (base32hex లాంటిది)
  return createHash("sha256").update(`rb-tithi-${userId}-${day}`).digest("hex").replace(/[^a-v0-9]/g, "a").slice(0, 40);
}

function summaryFor(p: ReturnType<typeof calcForDate>): string {
  return `${p.masa} ${p.pakshaFull} ${p.tithi} · ${p.nak} · ${p.varaShort}`;
}

function descriptionFor(p: ReturnType<typeof calcForDate>): string {
  return [
    `తిథి: ${p.tithi} (${p.paksha})`,
    `నక్షత్రం: ${p.nak}`,
    `వారం: ${p.vara}`,
    `మాసం: ${p.masa} · ఋతువు: ${p.ritu} · ${p.ayana}`,
    `సూర్యోదయం: ${p.sunrise} · సూర్యాస్తమయం: ${p.sunset}`,
    "",
    "— రత్నాలబాల (ratnalabala.vercel.app/panchangam)",
  ].join("\n");
}

async function upsertEvent(
  accessToken: string,
  calendarId: string,
  eventId: string,
  day: string,
  summary: string,
  description: string,
): Promise<boolean> {
  const base = `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(calendarId)}/events`;
  const body = {
    id: eventId,
    summary,
    description,
    start: { date: day },
    end: { date: dateStr(addDays(new Date(day), 1)) },
    reminders: { useDefault: false },
  };
  let res = await fetch(`${base}/${eventId}`, {
    method: "PUT",
    headers: { Authorization: `Bearer ${accessToken}`, "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (res.status === 404) {
    // ఇంకా లేదు — మొదటిసారి సృష్టించాలి
    res = await fetch(base, {
      method: "POST",
      headers: { Authorization: `Bearer ${accessToken}`, "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
  }
  if (!res.ok) {
    console.error(`panchangam-calendar-sync: event upsert failed (${res.status}) for ${day}`);
    return false;
  }
  return true;
}

type LinkRow = {
  user_id: number;
  google_calendar_id: string;
  refresh_token_enc: string;
  lat: number;
  lng: number;
  synced_until: string | null;
};

export async function GET(request: Request) {
  const auth = request.headers.get("authorization") || "";
  const provided = auth.startsWith("Bearer ") ? auth.slice(7) : "";
  if (!CRON_SECRET || !timingSafeEqualStr(provided, CRON_SECRET)) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  if (!DB_URL || !ENC_KEY_B64 || !GOOGLE_CLIENT_ID || !GOOGLE_CLIENT_SECRET) {
    return NextResponse.json({ error: "calendar sync is not configured" }, { status: 503 });
  }

  const sql = neon(DB_URL);
  if (!schemaReady) {
    // api/_users.py (CAL_SCHEMA_SQL) లోనే మొదట తయారవుతుంది సాధారణంగా — ఇక్కడ కూడా (idempotent) భద్రత కోసం
    await sql`
      CREATE TABLE IF NOT EXISTS app_calendar_links (
        link_id           BIGSERIAL PRIMARY KEY,
        user_id           BIGINT NOT NULL UNIQUE,
        google_calendar_id VARCHAR(300) NOT NULL,
        refresh_token_enc TEXT NOT NULL,
        city              VARCHAR(100) NOT NULL DEFAULT 'హైదరాబాద్',
        lat               DOUBLE PRECISION NOT NULL DEFAULT 17.385,
        lng               DOUBLE PRECISION NOT NULL DEFAULT 78.486,
        tz                VARCHAR(60) NOT NULL DEFAULT 'Asia/Kolkata',
        synced_until      DATE,
        last_sync_error   TEXT,
        created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )`;
    schemaReady = true;
  }

  const links = (await sql`
    SELECT user_id, google_calendar_id, refresh_token_enc, lat, lng, synced_until::text AS synced_until
    FROM app_calendar_links ORDER BY updated_at ASC LIMIT ${MAX_USERS_PER_RUN}
  `) as LinkRow[];

  const today = new Date(new Date().toISOString().slice(0, 10)); // UTC midnight of today's date
  let okCount = 0;
  let errCount = 0;

  for (const link of links) {
    try {
      const accessToken = await refreshAccessToken(decryptToken(link.refresh_token_enc));
      if (!accessToken) {
        await sql`UPDATE app_calendar_links SET last_sync_error = ${"Google token refresh failed — reconnect needed"}, updated_at = NOW() WHERE user_id = ${link.user_id}`;
        errCount++;
        continue;
      }
      // ఎప్పుడూ ఈరోజు నుంచే (లేదా తర్వాతే) కొనసాగాలి — synced_until ఎంత పాతదైనా గతంలోకి వెళ్ళొద్దు,
      // లేకపోతే చాలా రోజులు sync విఫలమైన వాడుకరి ఎప్పటికీ ఈరోజుకు చేరుకోడు.
      const afterSynced = link.synced_until ? addDays(new Date(link.synced_until), 1) : today;
      const windowStart = afterSynced < today ? today : afterSynced;
      const windowEnd = link.synced_until ? windowStart : addDays(today, SYNC_WINDOW_DAYS - 1);
      const dayCount = Math.max(1, Math.round((windowEnd.getTime() - windowStart.getTime()) / 86_400_000) + 1);

      let allOk = true;
      let newestSynced = link.synced_until ? new Date(link.synced_until) : null;
      for (let i = 0; i < dayCount; i++) {
        const day = addDays(windowStart, i);
        const p = calcForDate(day, link.lat, link.lng);
        const ok = await upsertEvent(accessToken, link.google_calendar_id, eventIdFor(link.user_id, dateStr(day)), dateStr(day), summaryFor(p), descriptionFor(p));
        if (!ok) {
          allOk = false;
          break;
        }
        newestSynced = day;
      }
      if (allOk && newestSynced) {
        await sql`UPDATE app_calendar_links SET synced_until = ${dateStr(newestSynced)}::date, last_sync_error = NULL, updated_at = NOW() WHERE user_id = ${link.user_id}`;
        okCount++;
      } else {
        await sql`UPDATE app_calendar_links SET last_sync_error = ${"Calendar API error — will retry tomorrow"}, updated_at = NOW() WHERE user_id = ${link.user_id}`;
        errCount++;
      }
    } catch (error) {
      console.error("panchangam-calendar-sync: user sync failed", error);
      await sql`UPDATE app_calendar_links SET last_sync_error = ${"Sync failed — will retry tomorrow"}, updated_at = NOW() WHERE user_id = ${link.user_id}`.catch(() => {});
      errCount++;
    }
  }

  return NextResponse.json({ ok: true, users: links.length, synced: okCount, failed: errCount });
}
