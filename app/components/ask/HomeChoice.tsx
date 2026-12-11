"use client";

import Link from "next/link";

/* ముఖ పేజీ: "చాట్" అయితే పైన ఖాళీ ప్రశ్న పెట్టె, కింద మాలలు; "క్లాసిక్" అయితే ఎప్పటి పేజీ.
   కింది భాగాలు రెండింటిలోనూ ఒకటే, Google కూడా అవే చూస్తుంది. */

import RatnalabalaHighlights from "@/app/components/Ratnalabala";
import RatnaChat from "@/app/components/ask/RatnaChat";
import HomeHero from "@/app/components/HomeHero";
import { useSiteStyle } from "@/lib/ask/style";

export default function HomeChoice({ poets }: { poets: React.ReactNode }) {
  const { style } = useSiteStyle();
  if (style === "classic")
    return (
      <>
        <HomeHero asH1 />
        <RatnalabalaHighlights poets={poets} />
      </>
    );
  return (
    <>
      {/* మొదట అసలు పని: అడిగే పెట్టె. తర్వాత బొమ్మల పట్టీ (HomeHero) */}
      <div className="rb-container rb-ask-wrap rb-ask-wrap--first">
        <RatnaChat />
        {/* త్వరగా: పిల్లలకు, కొత్తవారికి నాలుగు పెద్ద దారులు */}
        <nav className="rb-quick" aria-label="త్వరగా మొదలుపెట్టండి">
          <Link href="/aatalu" className="rb-quick__item is-play"><b>ఆటలమాల</b><span>బొమ్మలు, అక్షరాలు, అంకెలతో ఆటలు</span></Link>
          <Link href="/ankelamala" className="rb-quick__item is-num"><b>అంకెలమాల</b><span>1 → ౧ ఒకటి</span></Link>
          <Link href="/guninta" className="rb-quick__item is-gun"><b>గుణింతాలు</b><span>అన్నీ పూర్తిగా వినండి</span></Link>
          <Link href="/pustakamala" className="rb-quick__item is-book"><b>పుస్తకమాల</b><span>పుస్తకం మొత్తం వినండి</span></Link>
        </nav>
      </div>
      <HomeHero />
      <RatnalabalaHighlights poets={poets} hideHero />
    </>
  );
}
