"use client";

/* ═══════════════════════════════════════════════════════════════
   బొమ్మ చూడు – పదం చెప్పు (ఇదే పేజీలో, popup కాదు)

   చాలా సరళం — పిల్లలకూ, పెద్దలకూ:
     1. పెద్ద బొమ్మ
     2. "ఈ బొమ్మ ఏమిటి?" → 3 పెద్ద ఎంపికలు
     3. సరైనది నొక్కితే: ఆకుపచ్చ, పదం పెద్దగా, మాట (వినండి); తప్పైతే: ఎరుపు, మళ్ళీ ప్రయత్నించండి
     4. "తర్వాతి బొమ్మ →"
   Ask AI, సంగీతం, పెద్ద toolbar లేవు (అవి గందరగోళం చేసేవి).
   మాట: ముందు /api/tts (Shruti గొంతు), రాకపోతే browser తెలుగు గొంతు.
   ═══════════════════════════════════════════════════════════════ */

import { useEffect, useMemo, useRef, useState } from "react";
import { Button, IconButton } from "@yuktishaalaa/yuktai/ui";
import { ArrowLeftIcon, ArrowRightIcon, CheckIcon, CloseIcon, SpeakerIcon, StarIcon } from "@yuktishaalaa/yuktai/icons";
import { CARTOON_FOLDER, cartoonWord } from "@/lib/cartoonIndex";

function shuffle<T>(list: readonly T[]): T[] {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** ఒక్కో పదానికి మాట ఒక్కసారే తెస్తాం */
const voiceCache = new Map<string, Promise<string | null>>();
function voiceUrl(word: string) {
  if (!voiceCache.has(word)) {
    voiceCache.set(
      word,
      fetch("/api/tts", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text: word, voice: "female" }) })
        .then((r) => (r.ok ? r.blob() : null))
        .then((b) => (b ? URL.createObjectURL(b) : null))
        .catch(() => null),
    );
  }
  return voiceCache.get(word)!;
}

async function say(word: string, audio: HTMLAudioElement | null) {
  const url = await voiceUrl(word);
  if (url && audio) {
    audio.src = url;
    try {
      await audio.play();
      return;
    } catch {
      /* browser గొంతుకు */
    }
  }
  if ("speechSynthesis" in window) {
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(word);
    u.lang = "te-IN";
    u.rate = 0.8;
    window.speechSynthesis.speak(u);
  }
}

export default function PictureGame({ files, startWord, onClose }: { files: string[]; startWord: string | null; onClose: () => void }) {
  // ఆట వరుస: నొక్కిన బొమ్మతో మొదలు, మిగతావి యాదృచ్ఛికంగా
  const order = useMemo(() => {
    const rest = shuffle(files.filter((f) => cartoonWord(f) !== startWord));
    const first = files.find((f) => cartoonWord(f) === startWord);
    return first ? [first, ...rest] : rest;
  }, [files, startWord]);
  const words = useMemo(() => [...new Set(files.map(cartoonWord))], [files]);

  const [i, setI] = useState(0);
  const [wrong, setWrong] = useState<string[]>([]);
  const [solved, setSolved] = useState(false);
  const [score, setScore] = useState(0);
  const boxRef = useRef<HTMLElement>(null);
  const audioRef = useRef<HTMLAudioElement>(null);

  const file = order[i];
  const word = file ? cartoonWord(file) : "";

  // ప్రతి బొమ్మకు 3 ఎంపికలు (సరైనది + 2 వేరే), స్థిరంగా (మళ్ళీ render అయినా మారవు)
  const choices = useMemo(() => {
    if (!word) return [];
    const others = shuffle(words.filter((w) => w !== word)).slice(0, 2);
    return shuffle([word, ...others]);
  }, [word, words]);

  // తెరవగానే అక్కడికి జరిగి, శీర్షికకు focus
  useEffect(() => {
    const el = boxRef.current;
    if (!el) return;
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    el.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
    el.focus({ preventScroll: true });
  }, [startWord]);

  // తర్వాతి బొమ్మ ముందే తెచ్చిపెట్టుకుంటాం (నొక్కగానే కనిపించాలి)
  useEffect(() => {
    const next = order[i + 1];
    if (next) new Image().src = `${CARTOON_FOLDER}${encodeURIComponent(next)}`;
  }, [i, order]);

  if (!file) return null;

  const pick = (w: string) => {
    if (solved || wrong.includes(w)) return;
    if (w === word) {
      setSolved(true);
      if (!wrong.length) setScore((n) => n + 1);
      void say(word, audioRef.current);
    } else {
      setWrong((x) => [...x, w]);
    }
  };
  const go = (d: number) => {
    setI((n) => (n + d + order.length) % order.length);
    setWrong([]);
    setSolved(false);
  };

  return (
    <section ref={boxRef} className="rb-pgame" aria-labelledby="rb-pgame-title" tabIndex={-1}>
      <audio ref={audioRef} preload="none" />
      <header className="rb-pgame__head">
        <h3 id="rb-pgame-title" className="rb-pgame__title">బొమ్మ చూడు – పదం చెప్పు</h3>
        <span className="rb-pgame__score" aria-label={`మొదటి ప్రయత్నంలోనే సరైనవి: ${score}`}>
          <StarIcon size={18} aria-hidden="true" /> {score}
        </span>
        <IconButton onClick={onClose} aria-label="ఆట మూసివేయండి" className="rb-pgame__close">
          <CloseIcon size={22} />
        </IconButton>
      </header>

      <div className="rb-pgame__pic">
        <img src={`${CARTOON_FOLDER}${encodeURIComponent(file)}`} alt={solved ? word : "ఈ బొమ్మ ఏమిటో ఊహించండి"} decoding="async" />
      </div>

      {solved ? (
        <div className="rb-pgame__right" role="status">
          <CheckIcon size={26} aria-hidden="true" />
          <span className="rb-pgame__word" lang="te">{word}</span>
          <Button variant="outlined" onClick={() => void say(word, audioRef.current)} startIcon={<SpeakerIcon size={20} />} className="rb-pgame__say">
            వినండి
          </Button>
        </div>
      ) : (
        <p className="rb-pgame__q">ఈ బొమ్మ ఏమిటి?</p>
      )}

      <div className="rb-pgame__choices" role="group" aria-label="ఎంపికలు">
        {choices.map((w) => {
          const state = solved && w === word ? " is-right" : wrong.includes(w) ? " is-wrong" : "";
          return (
            <button key={w} type="button" lang="te" className={`rb-pgame__choice${state}`} onClick={() => pick(w)} disabled={solved && w !== word} aria-pressed={state ? true : undefined}>
              {w}
            </button>
          );
        })}
      </div>
      {wrong.length > 0 && !solved && (
        <p className="rb-pgame__try" role="status">
          అది కాదు — మళ్ళీ ప్రయత్నించండి!
        </p>
      )}

      <footer className="rb-pgame__nav">
        <Button variant="text" onClick={() => go(-1)} startIcon={<ArrowLeftIcon size={18} />}>
          వెనుకటి
        </Button>
        <span className="rb-pgame__count">
          {i + 1} / {order.length}
        </span>
        <Button variant={solved ? "contained" : "outlined"} onClick={() => go(1)} endIcon={<ArrowRightIcon size={18} />} className="rb-pgame__next">
          తర్వాతి బొమ్మ
        </Button>
      </footer>
    </section>
  );
}
