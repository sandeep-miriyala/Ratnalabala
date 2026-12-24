"use client";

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
      {/* మొదట అసలు పని: అడిగే పెట్టె. తర్వాత బొమ్మల పట్టీ (HomeHero)
          ఒక్క వాక్యం: ఈ సైట్ ఏమిటో చాట్ రూపంలో కూడా మొదటి చూపులోనే తెలియాలి */}
      <div className="rb-container rb-ask-wrap rb-ask-wrap--first">
        <p className="rb-ask-intro">తెలుగు నేర్చుకోవడానికి ఉచిత వేదిక — ఇక్కడ ప్రశ్న అడగండి, లేదా కింద మాలలు/ఆటలు ఎంచుకోండి.</p>
        <RatnaChat />
      </div>
      <HomeHero />
      <RatnalabalaHighlights poets={poets} hideHero />
    </>
  );
}
