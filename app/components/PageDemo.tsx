"use client";

// ─────────────────────────────────────────────────────────────────────────────
// "▶ చూసి నేర్చుకోండి": ఈ పేజీకి demo వీడియో ఉంటే, పేజీ పైన ముడుచుకున్న చిన్న పెట్టె.
//  • వీడియో: public/videos/<పేజీ>.webm (webreel తో — scripts/webreel-config.mjs)
//  • తెలుగు captions: public/videos/<పేజీ>.vtt (scripts/videos-manifest.mjs)
//  • "🔊 మాటతో చూడండి": ప్రతి caption వచ్చినప్పుడు అదే వాక్యాన్ని మాటగా చదువుతుంది.
//    గొంతు: మన /api/tts (Microsoft Edge తెలుగు గొంతులు — శ్రుతి / మోహన్); అది రాకపోతే
//    browser లోని తెలుగు గొంతు. పంపేది సైట్ వాక్యాలు మాత్రమే, పాఠకుడి సమాచారం ఏదీ కాదు.
// ఎవరైనా ▶ నొక్కినప్పుడే వీడియో, మాట load అవుతాయి. ?tour=1 (వీడియో రికార్డింగ్) లో దాగుతుంది.
// ─────────────────────────────────────────────────────────────────────────────
import { useCallback, useEffect, useId, useRef, useState } from "react";
import { speakTelugu } from "@/app/components/TeluguDataGrid";

export type DemoEntry = { file: string; poster?: string; captions?: string; lines?: string[]; label?: string; path?: string };
type Entry = DemoEntry;
type Voice = "female" | "male";

let manifest: Promise<Record<string, Entry>> | null = null;
export const loadManifest = () =>
  (manifest ??= fetch("/videos/manifest.json")
    .then((r) => (r.ok ? r.json() : { videos: {} }) as Promise<{ videos?: Record<string, Entry> }>)
    .then((j) => j.videos ?? {})
    .catch((): Record<string, Entry> => ({})));

const slugOf = (path: string) => (path === "/" ? "home" : path.replace(/^\//, "").replace(/\/$/, "").toLowerCase());

/** ఒక వాక్యం → మాట (MP3 blob URL). ఒకసారి తెచ్చినది మళ్ళీ తేము. */
const audioCache = new Map<string, Promise<string | null>>();
function ttsUrl(text: string, voice: Voice): Promise<string | null> {
  const key = `${voice}|${text}`;
  let p = audioCache.get(key);
  if (!p) {
    p = fetch("/api/tts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text, source: "edge", voice }),
    })
      .then((r) => (r.ok ? r.blob() : null))
      .then((b) => (b && b.size > 0 ? URL.createObjectURL(b) : null))
      .catch(() => null);
    audioCache.set(key, p);
  }
  return p;
}

/** పేజీ పైన ముడుచుకున్న "▶ చూసి నేర్చుకోండి" పెట్టె */
export default function PageDemo({ pathname }: { pathname: string | null }) {
  const [entry, setEntry] = useState<Entry | null>(null);
  const [open, setOpen] = useState(false);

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

  if (!entry) return null;
  return (
    <details className="rb-demo" onToggle={(e) => setOpen((e.currentTarget as HTMLDetailsElement).open)}>
      <summary>▶ చూసి నేర్చుకోండి (చిన్న వీడియో)</summary>
      {open && <DemoPlayer entry={entry} />}
    </details>
  );
}

/** వీడియో + తెలుగు captions + "🔊 మాటతో చూడండి" (వీడియోల పేజీ కూడా ఇదే వాడుతుంది) */
export function DemoPlayer({ entry }: { entry: Entry }) {
  const noteId = useId();
  const [voiceOn, setVoiceOn] = useState(false);
  const [voice, setVoice] = useState<Voice>("female");
  const [status, setStatus] = useState("");
  const videoRef = useRef<HTMLVideoElement>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const queue = useRef<number[]>([]);
  const speaking = useRef(false);
  const voiceOnRef = useRef(false);
  voiceOnRef.current = voiceOn;

  const stopSpeech = useCallback(() => {
    queue.current = [];
    speaking.current = false;
    audioRef.current?.pause();
    audioRef.current = null;
    try {
      window.speechSynthesis?.cancel();
    } catch {
      /* ignore */
    }
  }, []);

  /** వరుసలో ఉన్న తర్వాతి వాక్యాన్ని చదువు (ఒకదాని తర్వాత ఒకటి, మధ్యలో కట్ చేయకుండా) */
  const speakNext = useCallback(async () => {
    if (speaking.current || !entry?.lines) return;
    const i = queue.current.shift();
    if (i === undefined) return;
    const text = entry.lines[i];
    if (!text) return;
    speaking.current = true;
    const done = () => {
      speaking.current = false;
      if (voiceOnRef.current) speakNext();
    };
    const url = await ttsUrl(text, voice);
    if (!voiceOnRef.current) return void (speaking.current = false);
    if (url) {
      const a = new Audio(url);
      audioRef.current = a;
      a.onended = done;
      a.onerror = done;
      a.play().catch(() => speakTelugu(text, 0.85, done));
    } else {
      speakTelugu(text, 0.85, done); // /api/tts రాకపోతే browser గొంతు
    }
  }, [entry, voice]);

  // caption మారినప్పుడు ఆ వాక్యాన్ని వరుసలో పెట్టు
  useEffect(() => {
    const v = videoRef.current;
    const track = v?.textTracks?.[0];
    if (!v || !track) return;
    track.mode = "showing";
    const onCue = () => {
      if (!voiceOnRef.current || v.paused) return;
      const cue = track.activeCues?.[0] as VTTCue | undefined;
      const i = cue ? Number(cue.id) - 1 : -1;
      if (i >= 0 && !queue.current.includes(i)) {
        queue.current.push(i);
        speakNext();
      }
    };
    const onStop = () => stopSpeech();
    track.addEventListener("cuechange", onCue);
    v.addEventListener("pause", onStop);
    v.addEventListener("seeking", onStop);
    return () => {
      track.removeEventListener("cuechange", onCue);
      v.removeEventListener("pause", onStop);
      v.removeEventListener("seeking", onStop);
    };
  }, [entry, speakNext, stopSpeech]);

  useEffect(() => stopSpeech, [stopSpeech]);

  const toggleVoice = async () => {
    const v = videoRef.current;
    if (!v || !entry?.lines) return;
    if (voiceOn) {
      setVoiceOn(false);
      voiceOnRef.current = false;
      stopSpeech();
      v.playbackRate = 1;
      setStatus("మాట ఆపారు.");
      return;
    }
    setVoiceOn(true);
    voiceOnRef.current = true;
    setStatus("మాట సిద్ధం చేస్తున్నాం…");
    // మొదటి వాక్యం సిద్ధమయ్యాకే వీడియో మొదలు; మిగతావి వెనుక తెస్తాం
    entry.lines.slice(1).forEach((l) => void ttsUrl(l, voice));
    await ttsUrl(entry.lines[0], voice);
    if (!voiceOnRef.current) return;
    stopSpeech();
    v.currentTime = 0;
    v.playbackRate = 0.85; // మాటకు సమయం: కొంచెం నెమ్మదిగా
    setStatus("మాటతో ప్లే అవుతోంది.");
    v.play().catch(() => setStatus("▶ నొక్కి వీడియో ప్లే చేయండి."));
  };

  return (
    <div className="rb-demo__player">
      <video ref={videoRef} src={entry.file} poster={entry.poster} controls muted playsInline preload="none" aria-describedby={noteId} crossOrigin="anonymous">
        {entry.captions && <track kind="captions" src={entry.captions} srcLang="te" label="తెలుగు" default />}
      </video>

      {entry.lines && (
        <div className="rb-demo__voice">
          <button type="button" onClick={toggleVoice} aria-pressed={voiceOn} className={voiceOn ? "rb-demo__btn is-on" : "rb-demo__btn"}>
            {voiceOn ? "🔇 మాట ఆపండి" : "🔊 మాటతో చూడండి"}
          </button>
          <label className="rb-demo__pick">
            గొంతు:{" "}
            <select value={voice} onChange={(e) => setVoice(e.target.value as Voice)} disabled={voiceOn}>
              <option value="female">స్త్రీ (శ్రుతి)</option>
              <option value="male">పురుష (మోహన్)</option>
            </select>
          </label>
        </div>
      )}
      <p className="rb-demo__status" role="status" aria-live="polite">
        {status}
      </p>
      <p id={noteId} className="rb-demo__note">
        ఈ పేజీ ఎలా వాడాలో చూపించే చిన్న వీడియో. కింద తెలుగు captions వస్తాయి; &quot;మాటతో చూడండి&quot; నొక్కితే అవే మాటగా వినిపిస్తాయి.
      </p>
    </div>
  );
}
