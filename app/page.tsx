// AGENTS.md → see "Homepage Rules"
"use client";
/* ముఖ పేజీ — రెండు రూపాలు (Navbar లో "చాట్ | క్లాసిక్"):
   చాట్ (మొదటిసారి వచ్చినవారికి): పైన ఖాళీ ప్రశ్న పెట్టె — అడగండి లేదా మెనూ నుంచి ఎంచుకోండి;
   క్లాసిక్: పైన పరిచయం. రెండింటిలోనూ తర్వాత రోజు పద్యం, రేడియో, "మా కవులు", మాలలు.
   Inline styles లేవు — globals.css classes మాత్రమే. */

import HomeChoice from "@/app/components/ask/HomeChoice";
import RatnalabalaBackground from "./components/RatnalabalaBackground";
import MiraIntro from "./components/MiraIntro";

export default function Page() {
  return (
    <HomeChoice
      poets={
        <div className="rb-grid rb-grid--2">
          <RatnalabalaBackground />
          <MiraIntro />
        </div>
      }
    />
  );
}
