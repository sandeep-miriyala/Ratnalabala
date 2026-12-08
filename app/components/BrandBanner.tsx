"use client";

/* ═══════════════════════════════════════════════════════════════
   పేరు పట్టీ (BrandBanner) — ప్రతి పేజీలో అన్నింటికంటే పైన

   • పైన మామిడాకుల తోరణం: తెలుగు ఇంటి గుమ్మంలా, మొదటి చూపులోనే "తెలుగు" అనిపించాలి
   • రత్నం ఆకారంలో "ర" గుర్తు: పేజీ తెరవగానే తిరుగుతూ వచ్చి, మెరుపు మెరుస్తుంది (కదలిక తగ్గించమన్నవారికి లేదు)
   • పెద్ద పేరు మాత్రమే (ఉప వాక్యం తీసేశాం: పట్టీ చిన్నగా, స్పష్టంగా)
   • "ఈ రోజు" పలక: వారం · తిథి · మీ పాఠం సంఖ్య → ఈ రోజు పాఠానికి ఒక్క నొక్కు (రోజూ మారుతుంది)
   • పిల్లల కార్టూన్ పట్టీ అడుగున "నిలబడి" ఉంటుంది (ఫ్రేమ్ లేదు; లేత నేపథ్యంతో కలిసిపోతుంది)
   • మెనూ పట్టీ (ముదురు నీలం) కి భిన్నంగా లేత పసుపు: రెండు పట్టీలు ఒకటిగా కనిపించవు
   • తేదీ, తిథి browser లోనే (effect లో) లెక్కిస్తాం: server HTML లో ఉండవు, hydration తేడా ఉండదు
   • Styles: globals.css "rb-brand-*"
   ═══════════════════════════════════════════════════════════════ */

import Link from "next/link";
import { useEffect, useState } from "react";
import { todayPanchang } from "@/lib/panchangam/todayCached";
import { lessonNumber } from "@/lib/today";

type Today = { vara: string; tithi: string; lesson: number };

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
  const [today, setToday] = useState<Today | null>(null);

  useEffect(() => {
    try {
      const p = todayPanchang();
      // అమావాస్య, పౌర్ణమి కి పక్షం పేరు అక్కర్లేదు
      const tithi = /అమావాస్య|పౌర్ణమి|పూర్ణిమ/.test(p.tithi) ? p.tithi : `${p.pakshaFull} ${p.tithi}`;
      setToday({ vara: p.vara, tithi, lesson: lessonNumber() });
    } catch {
      /* పలక లేకుండానే పట్టీ */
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
          <span className="rb-brand__words">
            <span className="rb-brand__name">
              రత్నాలబాల <span className="rb-brand__sub">జ్ఞానమాల</span>
            </span>
          </span>
        </Link>

        {today && (
          <Link href="/#today-h" prefetch={false} className="rb-brand__today">
            <span className="rb-brand__today-top">
              ఈ రోజు · {today.vara} · {today.tithi}
            </span>
            <span className="rb-brand__today-go">
              📘 పాఠం {today.lesson} మొదలుపెట్టండి <span aria-hidden="true">→</span>
            </span>
          </Link>
        )}

        <img src="/cartoonkids-banner.webp" alt="" width={240} height={119} className="rb-brand__kids" decoding="async" />
      </div>
    </div>
  );
}
