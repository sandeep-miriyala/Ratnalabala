"use client";

/* ═══════════════════════════════════════════════════════════════
   FOOTER — ప్రతి పేజీ చివర (ఇంతకు ముందులా తెరపై అంటుకుని ఉండదు: చదివే అక్షరాలను కప్పదు)

   చిన్నగా, రెండు వరుసలే (పేరు, కార్టూన్, వాక్యం పైన పేరు పట్టీలో ఇప్పటికే ఉన్నాయి):
   వరుస 1 : ముఖ్యమైన 7 లింకులు (yuktai icons తో)
   వరుస 2 : © year యుక్తిశాల AI · సందర్శనలు · అభిప్రాయం · ఫాంట్ రూపకర్తలకు ధన్యవాదాలు · చివరి మార్పు

   • తేలే బటన్లు (⚙, సహాయం) కప్పకుండా కింద ఖాళీ (bottomSpace)
   • Year, visits, deploy time effects లోనే — render లో new Date() లేదు (Cache Components)
   • Deploy time: NEXT_PUBLIC_DEPLOYED_AT (next.config.ts), India time, తెలుగు నెల పేర్లు
   • Styles: globals.css "rb-foot-*"
   ═══════════════════════════════════════════════════════════════ */

import { useEffect, useState } from "react";
import Link from "next/link";
import { BookIcon, CalendarIcon, ChatIcon, ClockIcon, DownloadIcon, NamaskarIcon, PenIcon, PlayIcon, QuoteIcon, TextIcon, UsersIcon } from "@yuktishaalaa/yuktai/icons";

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

/* ముంగిలి పైన "బొమ్మల పలకలు" (HERO_TILES, Ratnalabala.tsx) ఇప్పటికే అక్షరాలు/పద్యాలు/కథలు/సామెతలు/పంచాంగం
   చూపిస్తాయి కాబట్టి ఇక్కడ అవే మళ్ళీ ఇవ్వం — పైన కనిపించని వర్గాలు (వ్యాకరణం, చదువు, కళలు) + అన్ని మాలల
   సూచిక + ఉపయోగకర లింకులు మాత్రమే (duplicate footer link review, 2026-12) */
const LINKS: { label: string; href: string; Icon: typeof BookIcon }[] = [
  { label: "వ్యాకరణం", href: "/sandhi", Icon: TextIcon },
  { label: "చదువు", href: "/pustakamala", Icon: BookIcon },
  { label: "కళలు", href: "/khatiMala", Icon: QuoteIcon },
  { label: "జ్ఞానమాల — అన్ని మాలలు", href: "/gnanamala", Icon: CalendarIcon },
  { label: "సహాయ వీడియోలు", href: "/video", Icon: PlayIcon },
  { label: "మా కవులు", href: "/mira", Icon: PenIcon },
  { label: "పిల్లల ఆటలు", href: "/aatalu", Icon: PlayIcon },
  { label: "నా పేజీ", href: "/naa-peji", Icon: UsersIcon },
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
      {/* ప్రాజెక్టు గురించి — ప్రతి పేజీ చివర, చిన్నగా; పూర్తి వివరాలు /gurinchi */}
      <section className="rb-foot__about" aria-labelledby="foot-about-h">
        <h2 id="foot-about-h">రత్నాలబాల – జ్ఞానమాల గురించి</h2>
        <p>
          తెలుగు నేర్చుకోవడానికి, చదవడానికి, వినడానికి ఉచిత వేదిక: అక్షరాలు, గుణింతాలు, పద్యాలు, కథలు, సామెతలు, పంచాంగం, పిల్లల ఆటలు, పుస్తకాలు — అన్నీ
          ఒకే చోట. శ్రీ మిరియాల వెంకటరత్నం గారి &ldquo;రత్నాల బాల&rdquo; పద్యాల స్ఫూర్తితో, మూడు తరాల కుటుంబం కలిసి చేస్తున్న ప్రయత్నం. ప్రకటనలు లేవు, ఖాతా అక్కర్లేదు.
        </p>
        <Link href="/gurinchi" prefetch={false} className="rb-foot__more">
          పూర్తి ప్రాజెక్టు వివరాలు →
        </Link>
      </section>
      <nav aria-label="అడుగు భాగం లింకులు" className="rb-foot__nav">
        <ul>
          {LINKS.map(({ label, href, Icon }) => (
            <li key={href}>
              <Link href={href} prefetch={false}>
                <Icon size={18} aria-hidden="true" /> {label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      <div className="rb-foot__bottom">
        <span>© {year ?? ""} యుక్తిశాల AI</span>
        {views !== null && (
          <span>
            <UsersIcon size={16} aria-hidden="true" /> {views.toLocaleString("en-IN")} సందర్శనలు
          </span>
        )}
        {/* Android యాప్: నేరుగా డౌన్‌లోడ్ (GitHub Action ప్రతి build తర్వాత ఈ ఫైల్ మారుస్తుంది) */}
        <a href="/app-release-signed.apk" download="ratnalabala.apk" className="rb-foot__apk" title="Android ఫోన్‌కు రత్నాలబాల యాప్ (APK, సుమారు 1 MB). డౌన్‌లోడ్ అయ్యాక తెరిచి Install నొక్కండి.">
          <DownloadIcon size={16} aria-hidden="true" /> Android యాప్ (APK)
        </a>
        <Link href="/privacy" prefetch={false}>గోప్యత</Link>
        <Link href="/gurinchi" prefetch={false}>గురించి</Link>
        {/* Admin లింకు ఇక్కడ నుంచి తీసేశాం — పిల్లల సైట్ footer లో ప్రతి పేజీలో కనిపించడం అనవసరం;
            నిర్వాహకులకు నేరుగా /admin URL తెలుసు (duplicate/clutter review, 2026-12) */}
        <a href={FEEDBACK_URL} target="_blank" rel="noopener noreferrer">
          <ChatIcon size={16} aria-hidden="true" /> అభిప్రాయం<span className="rb-sr-only"> (కొత్త ట్యాబ్‌లో)</span>
        </a>
        <Link
          href="/shailimala"
          title="సిలికానాంధ్ర, FreeTeluguFonts.com, telugufonts.in, శ్రీ అప్పాజీ అంబరీష దర్భ గారు, శ్రీ పురుషోత్ కుమార్ గుత్తుల గారు మరియు ఇతర రూపకర్తలు. ఫాంట్లన్నీ శైలిమాలలో."
        >
          <NamaskarIcon size={16} aria-hidden="true" /> ఫాంట్ రూపకర్తలకు ధన్యవాదాలు
        </Link>
        {deployed && (
          <time dateTime={deployed.iso} title="ఈ సైట్ చివరిసారి నవీకరించిన సమయం (IST)">
            <ClockIcon size={16} aria-hidden="true" /> చివరి మార్పు: {deployed.date}, {deployed.time}
          </time>
        )}
      </div>
    </footer>
  );
}
