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
      <HomeHero />
      <div className="rb-container rb-ask-wrap">
        <RatnaChat />
      </div>
      <RatnalabalaHighlights poets={poets} hideHero />
    </>
  );
}
