"use client";

import EmojiIcon from "@/app/components/EmojiIcon";
// ─────────────────────────────────────────────────────────────────────────────
// "▶ చూసి నేర్చుకోండి": ఈ పేజీకి demo వీడియో ఉంటే, పేజీ పైన ముడుచుకున్న చిన్న పెట్టె.
//  • వీడియో: public/videos/<పేజీ>.webm (webreel తో — scripts/webreel-config.mjs)
//  • తెలుగు captions: public/videos/<పేజీ>.vtt (scripts/videos-manifest.mjs)
//  • మాట: వీడియో ▶ నొక్కితే చాలు. మాట వీడియో లోనే ఉంటుంది (scripts/demo-voice.mjs, శ్రుతి గొంతు);
//    మాట కలపని పాత వీడియోలకు మాత్రమే, ప్రతి caption వచ్చినప్పుడు browser లో చదువుతుంది. బటన్లు, ఎంపికలు లేవు.
//    గొంతు: మన /api/tts (Edge: శ్రుతి / మోహన్, రాకపోతే Google); అదీ రాకపోతే
//    browser లోని తెలుగు గొంతు. పంపేది సైట్ వాక్యాలు మాత్రమే, పాఠకుడి సమాచారం ఏదీ కాదు.
// ఎవరైనా ▶ నొక్కినప్పుడే వీడియో, మాట load అవుతాయి. ?tour=1 (వీడియో రికార్డింగ్) లో దాగుతుంది.
// ─────────────────────────────────────────────────────────────────────────────
import { useCallback, useEffect, useId, useRef, useState } from "react";
import { speakTelugu } from "@/app/components/TeluguDataGrid";

export type DemoEntry = {
  file: string;
  poster?: string;
  captions?: string;
  lines?: string[];
  label?: string;
  path?: string;
  /** మాట వీడియో లోనే ఉంది (scripts/demo-voice.mjs): అప్పుడు browser లో TTS అవసరం లేదు */
  voiced?: boolean;
};
type Entry = DemoEntry;
type Voice = "female" | "male";
const VOICE: Voice = "female"; // శ్రుతి గొంతు

/** సహాయం బటన్ చిన్నదవడానికి / తెరిచిన వీడియో తనంతట మూసుకోవడానికి సమయం */
const AUTO_MS = 10_000;

let manifest: Promise<Record<string, Entry>> | null = null;
export const loadManifest = () =>
  (manifest ??= fetch("/videos/manifest.json")
    .then((r) => (r.ok ? r.json() : { videos: {} }) as Promise<{ videos?: Record<string, Entry> }>)
    .then((j) => j.videos ?? {})
    .catch((): Record<string, Entry> => ({})));

const slugOf = (path: string) => (path === "/" ? "home" : path.replace(/^\//, "").replace(/\/$/, "").toLowerCase());

/** ఒక వాక్యం → మాట (MP3 blob URL). ముందు Edge గొంతు, రాకపోతే Google. ఒకసారి తెచ్చినది మళ్ళీ తేము. */
const audioCache = new Map<string, Promise<string | null>>();
async function fetchTts(text: string, source: "edge" | "google", voice: Voice): Promise<string | null> {
  try {
    const r = await fetch("/api/tts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text, source, voice }),
    });
    const b = r.ok ? await r.blob() : null;
    return b && b.size > 200 ? URL.createObjectURL(b) : null;
  } catch {
    return null;
  }
}
function ttsUrl(text: string, voice: Voice): Promise<string | null> {
  const key = `${voice}|${text}`;
  let p = audioCache.get(key);
  if (!p) {
    p = fetchTts(text, "edge", voice).then((u) => u ?? fetchTts(text, "google", voice));
    // విఫలమైతే cache లో ఉంచం: తర్వాతిసారి మళ్ళీ ప్రయత్నిస్తాం
    p.then((u) => u || audioCache.delete(key));
    audioCache.set(key, p);
  }
  return p;
}

/** నిశ్శబ్దం (చిన్న WAV): నొక్కిన క్షణంలోనే audio ని "అన్‌లాక్" చేయడానికి (iPhone, కొన్ని Android లు
 *  నొక్కకుండా శబ్దం రానివ్వవు; ఒకసారి అన్‌లాక్ అయిన అదే audio తర్వాత వాక్యాలు చదవగలదు). */
const SILENCE = (() => {
  const n = 800; // 0.1 s @ 8 kHz, 8-bit mono
  const b = new Uint8Array(44 + n);
  const dv = new DataView(b.buffer);
  const s = (o: number, t: string) => [...t].forEach((c, i) => (b[o + i] = c.charCodeAt(0)));
  s(0, "RIFF"); dv.setUint32(4, 36 + n, true); s(8, "WAVEfmt "); dv.setUint32(16, 16, true);
  dv.setUint16(20, 1, true); dv.setUint16(22, 1, true); dv.setUint32(24, 8000, true); dv.setUint32(28, 8000, true);
  dv.setUint16(32, 1, true); dv.setUint16(34, 8, true); s(36, "data"); dv.setUint32(40, n, true);
  b.fill(128, 44);
  let bin = "";
  b.forEach((x) => (bin += String.fromCharCode(x)));
  return typeof btoa === "function" ? `data:audio/wav;base64,${btoa(bin)}` : "";
})();

const NO_LINES: string[] = [];

/** browser లో తెలుగు గొంతు ఉందా? */
const hasTeluguVoice = () => {
  try {
    return window.speechSynthesis?.getVoices().some((v) => v.lang.toLowerCase().startsWith("te")) ?? false;
  } catch {
    return false;
  }
};


/** ప్రతి పేజీ పక్కన తేలే చిన్న "▶ సహాయం" బటన్: నొక్కితే ఆ పేజీ వీడియో తెరుచుకుంటుంది, మళ్ళీ నొక్కితే మూసుకుంటుంది.
 *  పేజీ పైన స్థలం తీసుకోదు. side = ⚙ సెట్టింగ్‌ల బటన్‌కు ఎదురువైపు. */
export default function PageDemo({ pathname, side = "left" }: { pathname: string | null; side?: "left" | "right" }) {
  const [entry, setEntry] = useState<Entry | null>(null);
  const [open, setOpen] = useState(false);
  /** 10 సెకన్ల తర్వాత "సహాయం వీడియో" పెద్ద బటన్ చిన్న ▶ గుండ్రంగా మారుతుంది (పేజీని కప్పకుండా) */
  const [small, setSmall] = useState(false);
  const panelId = useId();
  const btnRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLElement>(null);

  useEffect(() => {
    setSmall(false);
    const t = window.setTimeout(() => setSmall(true), AUTO_MS);
    return () => window.clearTimeout(t);
  }, [pathname]);

  // వీడియో తెరిచి 10 సెకన్లు ఆడించకపోతే / ఆట అయిపోయాక 10 సెకన్లకు తనంతట తానే మూసుకుంటుంది
  useEffect(() => {
    const panel = panelRef.current;
    if (!open || !panel) return;
    let t = 0;
    const arm = () => {
      window.clearTimeout(t);
      t = window.setTimeout(() => {
        setOpen(false);
        setSmall(true);
      }, AUTO_MS);
    };
    const hold = () => window.clearTimeout(t);
    arm();
    // media events బుడగలా పైకి రావు: capture తో వింటాం
    panel.addEventListener("play", hold, true);
    panel.addEventListener("pause", arm, true);
    panel.addEventListener("ended", arm, true);
    return () => {
      window.clearTimeout(t);
      panel.removeEventListener("play", hold, true);
      panel.removeEventListener("pause", arm, true);
      panel.removeEventListener("ended", arm, true);
    };
  }, [open]);

  useEffect(() => {
    setEntry(null);
    setOpen(false);
    if (!pathname) return;
    try {
      if (new URLSearchParams(window.location.search).has("tour")) return;
    } catch {
      /* ignore */
    }
    let alive = true;
    loadManifest().then((v) => alive && setEntry(v[slugOf(pathname)] ?? null));
    return () => {
      alive = false;
    };
  }, [pathname]);

  // Esc తో మూసివేత, బటన్ మీదకు focus తిరిగి
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        btnRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  if (!entry) return null;
  return (
    <div className={`rb-help rb-help--${side}`}>
      {open && (
        <section ref={panelRef} id={panelId} className="rb-help__panel" aria-label="ఈ పేజీ ఎలా వాడాలి? వీడియో">
          <header className="rb-help__head">
            <h2 className="rb-help__title">ఈ పేజీ ఎలా వాడాలి?</h2>
            <button type="button" className="rb-help__close" aria-label="వీడియో మూసేయండి" onClick={() => (setOpen(false), btnRef.current?.focus())}>
              <EmojiIcon e="✕" />
            </button>
          </header>
          <DemoPlayer entry={entry} />
        </section>
      )}
      <button
        ref={btnRef}
        type="button"
        className={`rb-help__btn${open ? " is-open" : ""}${small && !open ? " is-small" : ""}`}
        aria-expanded={open}
        aria-label={small && !open ? "సహాయం వీడియో" : undefined}
        aria-controls={panelId}
        onClick={() => setOpen((o) => !o)}
      >
        <span className="rb-help__play" aria-hidden="true">{open ? <EmojiIcon e="✕" /> : <EmojiIcon e="▶" />}</span>
        {!(small && !open) && <span className="rb-help__label">{open ? "మూసేయండి" : "సహాయం"}</span>}
        {!open && !small && <span className="rb-help__sub">వీడియో</span>}
      </button>
    </div>
  );
}

/** వీడియో + తెలుగు captions + మాట (వీడియోల పేజీ కూడా ఇదే వాడుతుంది).
 *  బటన్లు, ఎంపికలు ఏవీ లేవు: వీడియో ▶ నొక్కితే చాలు, ప్రతి caption వచ్చినప్పుడు అదే వాక్యం మాటగా వస్తుంది. */
export function DemoPlayer({ entry }: { entry: Entry }) {
  const noteId = useId();
  const [status, setStatus] = useState("");
  const videoRef = useRef<HTMLVideoElement>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const queue = useRef<number[]>([]);
  const speaking = useRef(false);
  const voiced = !!entry.voiced;
  // మాట వీడియోలోనే ఉంటే ఇక్కడ చదవాల్సిన పని లేదు; లేని పాత వీడియోలకు మాత్రమే browser లో మాట
  const lines = voiced ? NO_LINES : (entry.lines ?? NO_LINES);

  /** ఒకే audio: ▶ నొక్కిన క్షణంలో అన్‌లాక్ చేసి, తర్వాత అన్ని వాక్యాలకూ అదే వాడతాం */
  const getAudio = () => (audioRef.current ??= new Audio());
  const unlockAudio = () => {
    if (voiced) return;
    const a = getAudio();
    if (!SILENCE || !a.paused) return;
    a.src = SILENCE;
    a.play().catch(() => {});
  };

  const stopSpeech = useCallback(() => {
    queue.current = [];
    speaking.current = false;
    const a = audioRef.current;
    if (a) {
      a.onended = a.onerror = null;
      a.pause();
    }
    try {
      window.speechSynthesis?.cancel();
    } catch {
      /* ignore */
    }
  }, []);

  /** వరుసలో ఉన్న తర్వాతి వాక్యాన్ని చదువు (ఒకదాని తర్వాత ఒకటి, మధ్యలో కట్ చేయకుండా) */
  const speakNext = useCallback(async () => {
    if (speaking.current) return;
    const i = queue.current.shift();
    if (i === undefined) return;
    const text = lines[i];
    if (!text) return;
    speaking.current = true;
    let finished = false;
    const done = () => {
      if (finished) return;
      finished = true;
      speaking.current = false;
      speakNext();
    };
    const browserVoice = () => {
      if (!("speechSynthesis" in window) || !hasTeluguVoice()) {
        setStatus("మాట రాలేదు (internet చూడండి). వీడియో కింది తెలుగు అక్షరాలు చదవండి.");
        return done();
      }
      speakTelugu(text, 0.85, done);
      setTimeout(done, 9000); // onend రాకపోతే ఆగిపోకుండా
    };
    const url = await ttsUrl(text, VOICE);
    if (!speaking.current) return; // ఈలోగా ఆపేశారు
    if (!url) return browserVoice();
    const a = getAudio();
    a.onended = done;
    a.onerror = browserVoice;
    a.src = url;
    a.play().then(
      () => setStatus(""),
      () => {
        setStatus("మాట కోసం వీడియోను ఆపి, ▶ మళ్ళీ నొక్కండి.");
        done();
      },
    );
  }, [lines]);

  // వీడియో ప్లే అవుతుంటే: caption మారినప్పుడు ఆ వాక్యం చదువు. ఆపితే / జరిపితే మాట కూడా ఆగుతుంది.
  useEffect(() => {
    const v = videoRef.current;
    const track = v?.textTracks?.[0];
    if (!v) return;
    if (track) track.mode = "showing";
    const onCue = () => {
      if (v.paused || !track) return;
      const cue = track.activeCues?.[0] as VTTCue | undefined;
      const i = cue ? Number(cue.id) - 1 : -1;
      if (i >= 0 && !queue.current.includes(i)) {
        queue.current.push(i);
        speakNext();
      }
    };
    const onPlay = () => {
      if (voiced || !lines.length) return;
      v.playbackRate = 0.85; // మాటకు సమయం
      lines.forEach((l) => void ttsUrl(l, VOICE)); // ముందే తెచ్చిపెట్టు
      onCue(); // ఇప్పటికే caption మీద ఉంటే
    };
    track?.addEventListener("cuechange", onCue);
    v.addEventListener("play", onPlay);
    v.addEventListener("pause", stopSpeech);
    v.addEventListener("seeking", stopSpeech);
    v.addEventListener("ended", stopSpeech);
    return () => {
      track?.removeEventListener("cuechange", onCue);
      v.removeEventListener("play", onPlay);
      v.removeEventListener("pause", stopSpeech);
      v.removeEventListener("seeking", stopSpeech);
      v.removeEventListener("ended", stopSpeech);
    };
  }, [entry, voiced, lines, speakNext, stopSpeech]);

  useEffect(
    () => () => {
      stopSpeech();
      audioRef.current = null;
    },
    [stopSpeech],
  );

  return (
    <div className="rb-demo__player">
      <video
        ref={videoRef}
        src={entry.file}
        poster={entry.poster}
        controls
        muted={!voiced}
        playsInline
        preload="none"
        aria-describedby={noteId}
        crossOrigin="anonymous"
        onPointerDown={unlockAudio}
        onTouchEnd={unlockAudio}
        onKeyDown={unlockAudio}
      >
        {entry.captions && <track kind="captions" src={entry.captions} srcLang="te" label="తెలుగు" default />}
      </video>
      {status && (
        <p className="rb-demo__status" role="status" aria-live="polite">
          {status}
        </p>
      )}
      <p id={noteId} className="rb-demo__note">
        ▶ నొక్కండి: ఈ పేజీ ఎలా వాడాలో చూపిస్తూ, తెలుగులో చెబుతుంది.
      </p>
    </div>
  );
}
