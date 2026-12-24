"use client";

/* ═══════════════════════════════════════════════════════════════
   పేరు పట్టీ (BrandBanner) — ప్రతి పేజీలో అన్నింటికంటే పైన

   • పైన మామిడాకుల తోరణం: తెలుగు ఇంటి గుమ్మంలా, మొదటి చూపులోనే "తెలుగు" అనిపించాలి
   • రత్నం ఆకారంలో "ర" గుర్తు: పేజీ తెరవగానే తిరుగుతూ వచ్చి, మెరుపు మెరుస్తుంది (కదలిక తగ్గించమన్నవారికి లేదు)
   • పెద్ద పేరు + కింద త్రివర్ణ ఉపశీర్షిక "రత్నాలబాల — పద్యాలవాల — భావాలమాల"
   • "ఈ రోజు" పలక: తెలుగు గడియారం (వారం · తిథి; నొక్కితే పూర్తి పంచాంగం), పాఠం సంఖ్య →,
     పేజీ ఎన్ని సెకన్లలో తెరుచుకుందో చిన్న అక్షరాల్లో. గడియారం పైన ఇక్కడ మాత్రమే.
   • (పిల్లల కార్టూన్ పట్టీ ఇక్కడ నుంచి తీసేశాం — సైట్ అంతటా ప్రతి పేజీలో కనిపించే ఈ
     మొదటి పట్టీ ఎక్కువ "పిల్లల యాప్"లా అనిపించేది, కేవలం ముంగిలిలో మాత్రమే కాదు.)
   • మెనూ పట్టీ (ముదురు నీలం) కి భిన్నంగా లేత పసుపు: రెండు పట్టీలు ఒకటిగా కనిపించవు
   • తేదీ, తిథి browser లోనే (effect లో) లెక్కిస్తాం: server HTML లో ఉండవు, hydration తేడా ఉండదు
   • Styles: globals.css "rb-brand-*"
   ═══════════════════════════════════════════════════════════════ */

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { BookIcon, SpeedIcon } from "@yuktishaalaa/yuktai/icons";
import { lessonNumber } from "@/lib/today";
import { toTeluguDigits } from "@/lib/teluguDigits";
import TeluguClock from "./TeluguClock";
import Diksuchi from "./Diksuchi";

/** ఈ పేజీ ఎన్ని సెకన్లలో తెరుచుకుంది (పరికరంలోనే, ఎక్కడికీ పంపం) */
function useLoadSeconds() {
  const [sec, setSec] = useState<string | null>(null);
  useEffect(() => {
    const read = () => {
      const nav = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
      const ms = nav && nav.domContentLoadedEventEnd > 0 ? nav.domContentLoadedEventEnd : performance.now();
      setSec((ms / 1000).toFixed(1));
    };
    if (document.readyState === "complete") read();
    else window.addEventListener("load", read, { once: true });
    return () => window.removeEventListener("load", read);
  }, []);
  return sec;
}

/** తోరణం: మామిడాకులు, మధ్య మధ్య బంతిపూలు (అలంకారం మాత్రమే) */
function Toran() {
  return (
    <svg className="rb-brand__toran" aria-hidden="true" focusable="false" preserveAspectRatio="xMidYMin slice" viewBox="0 0 1200 34">
      <defs>
        <g id="rb-leaf">
          <path d="M0 0 C-9 9 -8 22 0 30 C8 22 9 9 0 0Z" fill="#2f7a4b" />
          <path d="M0 3 L0 27" stroke="#1d5233" strokeWidth="1.2" />
        </g>
        <g id="rb-flower">
          <circle r="7" fill="#e88a00" />
          <circle r="3" fill="#f6c343" />
        </g>
      </defs>
      <path d="M0 3 Q600 13 1200 3" stroke="#8a5a00" strokeWidth="2" fill="none" />
      {Array.from({ length: 30 }, (_, i) => {
        const x = 20 + i * 40;
        const y = 3 + 10 * (1 - ((x - 600) / 600) ** 2) * 0.9;
        return <use key={i} href={i % 4 === 2 ? "#rb-flower" : "#rb-leaf"} x={x} y={i % 4 === 2 ? y + 8 : y} />;
      })}
    </svg>
  );
}

export default function BrandBanner() {
  const pathname = usePathname();
  const [lesson, setLesson] = useState<number | null>(null);
  const sec = useLoadSeconds();
  const [debug, setDebug] = useState(false);
  useEffect(() => {
    setLesson(lessonNumber());
    try {
      setDebug(new URLSearchParams(window.location.search).has("debug"));
    } catch {
      /* ignore */
    }
  }, []);

  return (
    <div className="rb-brand">
      <Toran />
      <div className="rb-brand__inner">
        <Link href="/" prefetch={false} className="rb-brand__home" aria-label="రత్నాలబాల జ్ఞానమాల, ముంగిలి">
          <span className="rb-brand__mark" aria-hidden="true">
            <span className="rb-brand__ra">ర</span>
            <span className="rb-brand__shine" />
          </span>
          <span className="rb-brand__words" translate="no">
            <span className="rb-brand__name">
              రత్నాలబాల <span className="rb-brand__sub">జ్ఞానమాల</span>
            </span>
            {/* ఉపశీర్షిక: త్రివర్ణంలో (కాషాయం · నీలం · ఆకుపచ్చ) */}
            <span className="rb-brand__tag">
              <span className="rb-brand__tag--s">రత్నాలబాల</span> — <span className="rb-brand__tag--n">పద్యాలవాల</span> — <span className="rb-brand__tag--g">భావాలమాల</span>
            </span>
          </span>
        </Link>

        {/* ఈ రోజు పలక: తెలుగు గడియారం (నొక్కితే పంచాంగం) + దిక్సూచి + పాఠం + పేజీ వేగం */}
        <div className="rb-brand__today">
          <TeluguClock />
          <Diksuchi />
          {lesson !== null && (
            <Link
              href="/#today-h"
              prefetch={false}
              className="rb-brand__lesson"
              onClick={(e) => {
                /* ముంగిలి మీదే ఉంటే "#today-h" id కనిపించకపోవచ్చు (ట్యాబ్‌లలో ఒకటే కనిపిస్తుంది) —
                   అప్పుడు నేరుగా ట్యాబ్ మార్చమని ముంగిలికి చెప్తాం (hero/brand anchor fix, 2026-12) */
                if (pathname === "/") {
                  e.preventDefault();
                  window.dispatchEvent(new CustomEvent("rb:goto-today"));
                }
              }}
            >
              <BookIcon size={18} aria-hidden="true" /> పాఠం {lesson} <span aria-hidden="true">→</span>
            </Link>
          )}
          {/* "ఈ పేజీ n సెకన్లలో తెరుచుకుంది" — పాఠకులకు అక్కర్లేదు: ?debug=1 తో మాత్రమే */}
          {sec && debug && (
            <span className="rb-brand__speed">
              <SpeedIcon size={14} aria-hidden="true" /> ఈ పేజీ {toTeluguDigits(sec)} ({sec}) సెకన్లలో తెరుచుకుంది
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
