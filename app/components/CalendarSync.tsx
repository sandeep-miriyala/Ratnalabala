"use client";

/* ═══════════════════════════════════════════════════════════════
   "మన తిథులు" — Google Calendar ఏకీకరణ (ఐచ్ఛికం, ప్రవేశించిన వారికే)

   • ప్రవేశించని వారికి ఏమీ చూపించదు (మొదలు ఏర్పాటు కాకపోయినా అంతే — cal_enabled false వస్తే)
   • కనెక్ట్ కాకపోతే: ఒక బటన్ → /api/auth/calendar/start (అక్కడి నుంచి Google consent పేజీ)
   • కనెక్ట్ అయితే: ఊరు (dropdown, మార్చితే POST /api/calendar/set-city), ఎంతవరకు సింక్ అయిందో,
     "డిస్కనెక్ట్" బటన్ (POST /api/calendar/disconnect)
   • /panchangam?calendar=ok|failed|expired|off తిరిగి వచ్చినప్పుడు ఒక్కసారి సందేశం
     (lib/useUser.ts లోని takeLoginResult అదే పద్ధతి — query param తీసేసి history.replaceState)
   ═══════════════════════════════════════════════════════════════ */

import { useEffect, useState } from "react";
import { Button, Select, MenuItem } from "@yuktishaalaa/yuktai/ui";
import { CalendarIcon } from "@yuktishaalaa/yuktai/icons";
import { useUser } from "@/lib/useUser";
import { ALL_PLACES } from "@/lib/panchangam/places";
import { savedLocation } from "@/lib/tithulu/tithulu";

type Status = { connected: boolean; city?: string; synced_until?: string | null; error?: string | null };

function takeCalendarResult(): "ok" | "failed" | "expired" | "off" | null {
  if (typeof window === "undefined") return null;
  const u = new URL(window.location.href);
  const v = u.searchParams.get("calendar");
  if (!v || !["ok", "failed", "expired", "off"].includes(v)) return null;
  u.searchParams.delete("calendar");
  window.history.replaceState(window.history.state, "", u.pathname + u.search + u.hash);
  return v as "ok" | "failed" | "expired" | "off";
}

const RESULT_TEXT: Record<string, string> = {
  ok: "మీ Google Calendar లో తిథులు చేరడం మొదలైంది — ఈ రాత్రి మొదటి 30 రోజులు కనిపిస్తాయి.",
  failed: "కనెక్ట్ కాలేదు. మళ్ళీ ప్రయత్నించండి.",
  expired: "సమయం మించింది. మళ్ళీ ప్రయత్నించండి.",
  off: "ఈ సేవ ఇంకా ఏర్పాటు కాలేదు.",
};

export default function CalendarSync() {
  const { enabled, user } = useUser();
  const [status, setStatus] = useState<Status | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  useEffect(() => {
    const r = takeCalendarResult();
    if (r) setMsg(RESULT_TEXT[r]);
  }, []);

  useEffect(() => {
    if (!user) return;
    let alive = true;
    fetch("/api/calendar/status", { credentials: "same-origin", cache: "no-store" })
      .then((r) => (r.ok ? r.json() : { connected: false }))
      .then((d: Status) => alive && setStatus(d))
      .catch(() => alive && setStatus({ connected: false }));
    return () => {
      alive = false;
    };
  }, [user, msg]);

  if (!enabled || !user) return null; // ప్రవేశించని వారికి చూపించం — వాళ్ళకు ముందు "Google తో ప్రవేశించండి" కావాలి

  const connect = () => {
    window.location.href = `/api/auth/calendar/start?next=${encodeURIComponent("/panchangam")}`;
  };

  const changeCity = async (value: string) => {
    const place = ALL_PLACES.find((p) => p.city === value);
    if (!place) return;
    setBusy(true);
    try {
      const res = await fetch("/api/calendar/set-city", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ city: place.city, lat: place.lat, lng: place.lng, tz: place.tz }),
      });
      if (res.ok) setStatus((s) => (s ? { ...s, city: place.city } : s));
    } finally {
      setBusy(false);
    }
  };

  const disconnect = async () => {
    setBusy(true);
    try {
      const res = await fetch("/api/calendar/disconnect", { method: "POST", credentials: "same-origin" });
      if (res.ok) setStatus({ connected: false });
    } finally {
      setBusy(false);
    }
  };

  const here = savedLocation();

  return (
    <div className="rb-panel rb-calsync">
      <h3 className="rb-calsync__h">
        <CalendarIcon size={20} aria-hidden="true" /> మన తిథులు — Google Calendar లో
      </h3>
      {msg && <p role="status" className="rb-calsync__msg">{msg}</p>}

      {!status ? (
        <p className="rb-calsync__hint">…</p>
      ) : !status.connected ? (
        <>
          <p className="rb-calsync__hint">
            ప్రతి రోజు తిథి, నక్షత్రం, వారం — మీ సొంత Google Calendar లో ఒక విడి క్యాలెండర్‌గా ("రత్నాలబాల పంచాంగం")
            కనిపిస్తాయి. ఎప్పుడైనా డిస్కనెక్ట్ చేసుకోవచ్చు.
          </p>
          <Button onClick={connect} variant="contained" className="rb-btn rb-btn--ink">
            <CalendarIcon size={18} aria-hidden="true" /> నా Google Calendar లో తిథులు చేర్చండి
          </Button>
        </>
      ) : (
        <>
          <p className="rb-calsync__hint">
            కనెక్ట్ అయింది — {status.city || here?.city || "హైదరాబాద్"} ప్రకారం.
            {status.synced_until ? ` ${status.synced_until} వరకు నింపాం.` : " మొదటిసారి నింపుతున్నాం…"}
          </p>
          {status.error && <p role="alert" className="rb-calsync__err">{status.error}</p>}
          <div className="rb-row rb-row--stack-xs">
            <Select
              size="small"
              value={status.city || "హైదరాబాద్"}
              onChange={(e: { target: { value: string } }) => void changeCity(e.target.value)}
              disabled={busy}
              aria-label="ఊరు మార్చండి"
            >
              {ALL_PLACES.map((p) => (
                <MenuItem key={p.city} value={p.city}>{p.city}</MenuItem>
              ))}
            </Select>
            <Button onClick={() => void disconnect()} disabled={busy} variant="outlined" className="rb-btn rb-btn--outline rb-btn--sm">
              డిస్కనెక్ట్
            </Button>
          </div>
        </>
      )}
    </div>
  );
}
