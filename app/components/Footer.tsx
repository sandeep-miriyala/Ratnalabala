"use client";

/* ═══════════════════════════════════════════════════════════════
   FOOTER — ప్రతి పేజీ చివర, ఒకే చిన్న వరుస:
   ఎడమ ఖాళీ (సమతుల్యత కోసం) · మధ్యలో © year యుక్తిశాల AI · సందర్శనలు ·
   కుడివైపు ఈ రోజు తేదీ/సమయం (IST) + పంచాంగం, మరియు చివరి మార్పు (IST)

   • తేలే బటన్లు (⚙, సహాయం) కప్పకుండా కింద ఖాళీ (bottomSpace)
   • Year, visits, today, deployed — అన్నీ effects లోనే — render లో new Date() లేదు (Cache Components)
   • Styles: globals.css "rb-foot-*"
   ═══════════════════════════════════════════════════════════════ */

import { useEffect, useState } from "react";
import { CalendarIcon, UsersIcon } from "@yuktishaalaa/yuktai/icons";
import { todayPanchang } from "@/lib/panchangam/todayCached";

/* ఫుటర్ సరళీకరణ (2026-12): లింకుల వరుస (వ్యాకరణం/చదువు/జ్ఞానమాల/నా పేజీ), APK, గోప్యత,
   గురించి, అభిప్రాయం — అన్నీ తీసేశాం (అనవసరం అని). గమనిక: /privacy, /gurinchi పేజీలకు ఇప్పుడు
   సైట్‌లో ఎక్కడా లింకు లేదు — అవసరమైతే మళ్ళీ చేర్చవచ్చు. బదులుగా కుడివైపు ఈ రోజు తేదీ/సమయం +
   పంచాంగం, మరియు చివరి మార్పు (IST) చూపిస్తున్నాం. */
function formatIST(d: Date) {
  const date = d.toLocaleDateString("te-IN", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Kolkata" });
  const time = d.toLocaleTimeString("te-IN", { hour: "2-digit", minute: "2-digit", hour12: true, timeZone: "Asia/Kolkata" });
  return `${date}, ${time}`;
}

function FooterToday() {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    setNow(new Date());
    const id = window.setInterval(() => setNow(new Date()), 30000);
    return () => window.clearInterval(id);
  }, []);
  if (!now) return null;
  let p: ReturnType<typeof todayPanchang> | null = null;
  try {
    p = todayPanchang(now);
  } catch {
    p = null;
  }
  const tithi = p ? (/అమావాస్య|పౌర్ణమి/.test(p.tithi) ? p.tithi : `${p.pakshaFull} ${p.tithi}`) : "";
  return (
    <p className="rb-foot__today">
      <CalendarIcon size={14} aria-hidden="true" /> {formatIST(now)} IST
      {p && <> · {p.vara} · {tithi}</>}
    </p>
  );
}

function FooterDeployed() {
  const [iso, setIso] = useState<string | null>(null);
  useEffect(() => {
    setIso(process.env.NEXT_PUBLIC_DEPLOYED_AT ?? null);
  }, []);
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  return <p className="rb-foot__deployed">చివరి మార్పు: {formatIST(d)} IST</p>;
}

export default function Footer({ bottomSpace = "0px" }: { bottomSpace?: string }) {
  const [year, setYear] = useState<number | null>(null);
  const [views, setViews] = useState<number | null>(null);

  /* Year — in the browser only */
  useEffect(() => {
    setYear(new Date().getFullYear());
  }, []);

  /* Visits: count this visit, then read the total (a number only, nothing about the reader) */
  useEffect(() => {
    let alive = true;
    // ఒక్క పిలుపు (లెక్కించి + మొత్తం), పేజీ తెరుచుకున్నాక తీరికగా — మొదటి లోడ్‌తో పోటీ పడకుండా
    const run = async () => {
      try {
        const res = await fetch("/api/pageview", { method: "POST" });
        const data = await res.json();
        if (alive && typeof data.views === "number") setViews(data.views);
      } catch {
        /* the line just shows without the count */
      }
    };
    const hasIdle = "requestIdleCallback" in window;
    const id = hasIdle ? window.requestIdleCallback(() => void run(), { timeout: 4000 }) : window.setTimeout(() => void run(), 1500);
    return () => {
      alive = false;
      if (hasIdle) window.cancelIdleCallback(id);
      else window.clearTimeout(id);
    };
  }, []);

  return (
    <footer className="rb-foot" style={{ paddingBottom: `calc(20px + ${bottomSpace})` }}>
      <div className="rb-foot__bottom">
        <span className="rb-foot__left">
          <FooterDeployed />
        </span>
        <span className="rb-foot__today-center">
          <FooterToday />
        </span>
        <span className="rb-foot__meta">
          <span>© {year ?? ""} యుక్తిశాల AI</span>
          {views !== null && (
            <span>
              <UsersIcon size={16} aria-hidden="true" /> {views.toLocaleString("en-IN")} సందర్శనలు
            </span>
          )}
        </span>
      </div>
    </footer>
  );
}
