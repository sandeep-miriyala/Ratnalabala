"use client";

/* ═══════════════════════════════════════════════════════════════
   FOOTER — ప్రతి పేజీ చివర (ఇంతకు ముందులా తెరపై అంటుకుని ఉండదు: చదివే అక్షరాలను కప్పదు)

   పై భాగం : పిల్లల కార్టూన్ + రత్నాలబాల + ఒక సరళ వాక్యం
   మధ్య    : మూడు గుంపుల లింకులు — నేర్చుకోండి · చదవండి · ఇంకా
   కింద    : © year యుక్తిశాల AI · సందర్శనలు · ఫాంట్ రూపకర్తలకు ధన్యవాదాలు · చివరి మార్పు

   • తేలే బటన్లు (⚙, సహాయం) కప్పకుండా కింద ఖాళీ (bottomSpace)
   • Year, visits, deploy time effects లోనే — render లో new Date() లేదు (Cache Components)
   • Deploy time: NEXT_PUBLIC_DEPLOYED_AT (next.config.ts), India time, తెలుగు నెల పేర్లు
   • Styles: globals.css "rb-foot-*"
   ═══════════════════════════════════════════════════════════════ */

import { useEffect, useState } from "react";
import Link from "next/link";

/** Set at build time in next.config.ts → env.NEXT_PUBLIC_DEPLOYED_AT */
const DEPLOYED_AT = process.env.NEXT_PUBLIC_DEPLOYED_AT ?? "";

type Deployed = { iso: string; date: string; time: string };

/** "11 అక్టో 2026" and "6:29 PM", always in India time */
function formatDeployed(iso: string): Deployed | null {
  const d = new Date(iso);
  if (!iso || Number.isNaN(d.getTime())) return null;
  const zone = { timeZone: "Asia/Kolkata" } as const;
  // te-IN prints "11, అక్టో 2026" — build "11 అక్టో 2026" from the parts instead
  const parts = new Intl.DateTimeFormat("te-IN", { ...zone, day: "numeric", month: "short", year: "numeric" }).formatToParts(d);
  const part = (type: Intl.DateTimeFormatPartTypes) => parts.find((p) => p.type === type)?.value ?? "";
  return {
    iso,
    date: `${part("day")} ${part("month")} ${part("year")}`,
    time: new Intl.DateTimeFormat("en-IN", { ...zone, hour: "numeric", minute: "2-digit", hour12: true }).format(d).toUpperCase(),
  };
}

const FEEDBACK_URL = "https://forms.gle/neSAQEpdRrQZPCCQ8";

const COLUMNS: { title: string; links: [string, string][] }[] = [
  { title: "నేర్చుకోండి", links: [["అక్షరాలు", "/aksharamala"], ["గుణింతాలు", "/guninta"], ["పదాలు", "/padalamala"], ["సంధి", "/sandhi"], ["సమాసం", "/samasa"]] },
  { title: "చదవండి", links: [["పద్యాలు", "/poems"], ["కథలు", "/kathamala"], ["సామెతలు", "/sametalu"], ["భగవద్గీత", "/geeta"], ["శతకాలు", "/shatakamu"]] },
  { title: "ఇంకా", links: [["పంచాంగం", "/panchangam"], ["సహాయ వీడియోలు", "/video"], ["ఫాంట్లు, యాప్", "/shailimala"], ["మా కవులు", "/mira"]] },
];

export default function Footer({ bottomSpace = "0px" }: { bottomSpace?: string }) {
  const [year, setYear] = useState<number | null>(null);
  const [views, setViews] = useState<number | null>(null);
  const [deployed, setDeployed] = useState<Deployed | null>(null);

  /* Year + deploy time — in the browser only */
  useEffect(() => {
    setYear(new Date().getFullYear());
    setDeployed(formatDeployed(DEPLOYED_AT));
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
      <div className="rb-foot__inner">
        <div className="rb-foot__brand">
          <img src="/cartoonkids-banner.webp" alt="" width={200} height={99} className="rb-foot__kids" loading="lazy" decoding="async" />
          <p className="rb-foot__name">రత్నాలబాల <span>జ్ఞానమాల</span></p>
          <p className="rb-foot__line">తెలుగు నేర్చుకోవడానికి ఉచిత వెబ్‌సైట్. చదవండి · వినండి · నేర్చుకోండి · పంచుకోండి.</p>
          <a href={FEEDBACK_URL} target="_blank" rel="noopener noreferrer" className="rb-foot__feedback">
            💬 మీ అభిప్రాయం చెప్పండి<span className="rb-sr-only"> (కొత్త ట్యాబ్‌లో)</span>
          </a>
        </div>
        <nav aria-label="అడుగు భాగం లింకులు" className="rb-foot__cols">
          {COLUMNS.map((c) => (
            <div key={c.title} className="rb-foot__col">
              <h2 className="rb-foot__h">{c.title}</h2>
              <ul>
                {c.links.map(([label, href]) => (
                  <li key={href}>
                    <Link href={href}>{label}</Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
      </div>
      <div className="rb-foot__bottom">
        <span>© {year ?? ""} యుక్తిశాల AI</span>
        {views !== null && <span>{views.toLocaleString("en-IN")} సందర్శనలు</span>}
        <Link
          href="/shailimala"
          title="సిలికానాంధ్ర, FreeTeluguFonts.com, telugufonts.in, శ్రీ అప్పాజీ అంబరీష దర్భ గారు, శ్రీ పురుషోత్ కుమార్ గుత్తుల గారు మరియు ఇతర రూపకర్తలు. ఫాంట్లన్నీ శైలిమాలలో."
        >
          🙏 తెలుగు ఫాంట్ రూపకర్తలందరికీ ధన్యవాదాలు
        </Link>
        {deployed && (
          <time dateTime={deployed.iso} title="ఈ సైట్ చివరిసారి నవీకరించిన సమయం (IST)">
            🔄 చివరి మార్పు: {deployed.date}, {deployed.time}
          </time>
        )}
      </div>
    </footer>
  );
}
