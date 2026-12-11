"use client";

import EmojiIcon from "@/app/components/EmojiIcon";
/* ═══════════════════════════════════════════════════════════════
   ముంగిలి పై భాగం (మెనూ కిందే, చాట్ / క్లాసిక్ రెండింటిలోనూ)

   ┌ తాతగారు ┐  చదవండి · వినండి · నేర్చుకోండి · పంచుకోండి  [♪ సంగీతం]
   │ (ఎడమ    │  ━━━ కాషాయం ☸ ఆకుపచ్చ ━━━
   │  మాత్రమే)│  « సంస్కృతంబులోని చక్కెర పాకంబు … »
   └─────────┘
   [ బొమ్మలతో తెలుగు: కదిలే బొమ్మలు (నొక్కితే ఆట) ]
   (త్రివర్ణ "రత్నాలబాల — పద్యాలవాల — భావాలమాల", గడియారం: పేరు పట్టీలో)

   • శీర్షిక మూడు మాటలు త్రివర్ణంలో (కాషాయం · నీలం చక్రం · ఆకుపచ్చ)
   • పద్యం ఎప్పుడూ కదులుతూ (marquee) — మౌస్ పెడితే / Tab తో ఆగుతుంది; కదలిక తగ్గించమన్నవారికి నిలకడగా
   ═══════════════════════════════════════════════════════════════ */

import { useEffect, useRef, useState } from "react";
import { Button, IconButton } from "@yuktishaalaa/yuktai/ui";
import { MusicIcon, MusicOffIcon, PauseIcon, PlayIcon } from "@yuktishaalaa/yuktai/icons";
import PictureStrip from "./PictureStrip";

const POEM = [
  "సంస్కృతంబులోని చక్కెర పాకంబు",
  "అరవ భాషలోని అమృత రాశి",
  "కన్నడంబులోని కస్తూరి వాసన",
  "కలిసిపోయె తేట తెలుగునందు !",
];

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
  const [paused, setPaused] = useState(false);
  return (
    <section className="rb-hh" aria-label="రత్నాలబాల పరిచయం">
      {asH1 && <h1 className="rb-sr-only">రత్నాలబాల జ్ఞానమాల — రత్నాలబాల, పద్యాలవాల, భావాలమాల</h1>}
      <div className="rb-hh__inner">
        <img src="/kavi-hero.webp" alt="" width={240} height={360} className="rb-hh__kavi rb-hh__kavi--l" decoding="async" fetchPriority="low" />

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

          {/* పద్యం: ఎప్పుడూ కదులుతూ (రెండు సార్లు వరుసగా → అతుకు లేకుండా) */}
          <div className={`rb-hh__marquee${paused ? " is-paused" : ""}`}>
            <p className="rb-sr-only">{POEM.join(", ")}</p>
            <div className="rb-hh__track" aria-hidden="true">
              {[0, 1].map((k) => (
                <span key={k} className="rb-hh__poem">
                  {POEM.map((l) => (
                    <span key={l} className="rb-hh__line">
                      {l}
                      <span className="rb-hh__sep"><EmojiIcon e="✿" /></span>
                    </span>
                  ))}
                </span>
              ))}
            </div>
            <IconButton size="small" className="rb-hh__pause" onClick={() => setPaused((v) => !v)} aria-pressed={paused} aria-label={paused ? "పద్యం కదలిక మొదలుపెట్టు" : "పద్యం కదలిక ఆపు"}>
              {paused ? <PlayIcon size={16} /> : <PauseIcon size={16} />}
            </IconButton>
          </div>
        </div>

      </div>

      {/* బొమ్మలతో తెలుగు: ముంగిలిలోనే, యాదృచ్ఛికంగా కదిలే బొమ్మలు */}
      <PictureStrip />
    </section>
  );
}
