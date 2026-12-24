"use client";

/* ═══════════════════════════════════════════════════════════════
   ముంగిలి పై భాగం (మెనూ కిందే, చాట్ / క్లాసిక్ రెండింటిలోనూ)

   ┌ తాతగారు ┐  చదవండి · వినండి · నేర్చుకోండి · పంచుకోండి  [♪ సంగీతం]
   │ (ఎడమ    │  ━━━ కాషాయం ☸ ఆకుపచ్చ ━━━
   │  మాత్రమే)│
   └─────────┘
   (త్రివర్ణ "రత్నాలబాల — పద్యాలవాల — భావాలమాల", గడియారం: పేరు పట్టీలో)
   [ గమనిక: "బొమ్మలతో తెలుగు" కదిలే బొమ్మల పట్టీ ఇక్కడ నుంచి Ratnalabala.tsx
     లోని దాని సొంత విభాగానికి మార్చాం — మొదటి చూపులో కనిపించేది ఎక్కువ
     "పిల్లల ఆట"లా కాకుండా ఉండటానికి.
     పద్యం కదిలే పట్టీ (marquee) తీసేశాం — అనవసరం అని అభిప్రాయం (2026-12). ]

   • శీర్షిక మూడు మాటలు త్రివర్ణంలో (కాషాయం · నీలం చక్రం · ఆకుపచ్చ)
   ═══════════════════════════════════════════════════════════════ */

import { useEffect, useRef, useState } from "react";
import { Button } from "@yuktishaalaa/yuktai/ui";
import { MusicIcon, MusicOffIcon } from "@yuktishaalaa/yuktai/icons";

/** అశోక చక్రం: 24 ఆకులు */
function Chakra({ size = 22 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="-12 -12 24 24" aria-hidden="true" focusable="false" className="rb-hh__chakra">
      <circle r="10.5" fill="none" stroke="#0b3a8c" strokeWidth="1.6" />
      <circle r="1.8" fill="#0b3a8c" />
      {Array.from({ length: 24 }, (_, i) => (
        <line key={i} x1="0" y1="0" x2="0" y2="-10" stroke="#0b3a8c" strokeWidth=".7" transform={`rotate(${i * 15})`} />
      ))}
    </svg>
  );
}

const MUSIC_URL = "/MusicPlayer/Style1.mp3";

/** నేపథ్య సంగీతం: నొక్కితేనే మొదలవుతుంది (తనంతట తాను ఎప్పుడూ కాదు), పేజీ వదిలితే ఆగుతుంది */
function MusicButton() {
  const ref = useRef<HTMLAudioElement>(null);
  const [on, setOn] = useState(false);
  useEffect(() => {
    const a = ref.current;
    return () => a?.pause();
  }, []);
  const toggle = async () => {
    const a = ref.current;
    if (!a) return;
    if (on) {
      a.pause();
      setOn(false);
      return;
    }
    try {
      a.volume = 0.6;
      await a.play();
      setOn(true);
    } catch {
      setOn(false);
    }
  };
  return (
    <>
      <audio ref={ref} src={MUSIC_URL} loop preload="none" onEnded={() => setOn(false)} />
      <Button
        size="small"
        variant={on ? "contained" : "outlined"}
        onClick={() => void toggle()}
        aria-pressed={on}
        startIcon={on ? <MusicOffIcon size={18} /> : <MusicIcon size={18} />}
        className="rb-hh__music"
      >
        {on ? "సంగీతం ఆపండి" : "సంగీతం వినండి"}
      </Button>
    </>
  );
}

/** asH1: క్లాసిక్ రూపంలో పేజీ శీర్షిక (h1) ఇక్కడ — కనిపించేది పేరు పట్టీలో, ఇది screen reader కోసం */
export default function HomeHero({ asH1 = false }: { asH1?: boolean }) {
  return (
    <section className="rb-hh" aria-label="రత్నాలబాల పరిచయం">
      {asH1 && <h1 className="rb-sr-only">రత్నాలబాల జ్ఞానమాల — రత్నాలబాల, పద్యాలవాల, భావాలమాల</h1>}
      {/* తాతగారి బొమ్మ ఇక్కడ నుంచి మెనూ పట్టీ ఎడమవైపుకు తరలించాం — Navbar.tsx/.rb-nav__kavi (2026-12) */}
      <div className="rb-hh__inner">
        <div className="rb-hh__mid">
          <div className="rb-hh__row">
            <p className="rb-hh__sub">చదవండి · వినండి · నేర్చుకోండి · పంచుకోండి</p>
            <MusicButton />
          </div>
          <div className="rb-hh__ribbon" aria-hidden="true">
            <span className="rb-hh__band rb-hh__band--saffron" />
            <Chakra />
            <span className="rb-hh__band rb-hh__band--green" />
          </div>
        </div>

      </div>
    </section>
  );
}
