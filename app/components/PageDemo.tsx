"use client";

// ─────────────────────────────────────────────────────────────────────────────
// "▶ చూసి నేర్చుకోండి": ఈ పేజీకి demo వీడియో ఉంటే, పేజీ పైన ముడుచుకున్న చిన్న పెట్టె.
// వీడియోలు: public/videos/<పేజీ>.webm (webreel తో తయారు — scripts/webreel-config.mjs).
// public/videos/manifest.json లో ఉన్న పేజీలకే చూపిస్తాం. ఎవరైనా ▶ నొక్కినప్పుడే వీడియో లోడ్
// అవుతుంది (preload="none"), కాబట్టి పేజీ నెమ్మదించదు. ?tour=1 (వీడియో రికార్డింగ్) లో దాగుతుంది.
// ─────────────────────────────────────────────────────────────────────────────
import { useEffect, useState } from "react";

type Entry = { file: string; poster?: string };
let manifest: Promise<Record<string, Entry>> | null = null;
const loadManifest = () =>
  (manifest ??= fetch("/videos/manifest.json")
    .then((r) => (r.ok ? r.json() : { videos: {} }) as Promise<{ videos?: Record<string, Entry> }>)
    .then((j: { videos?: Record<string, Entry> }) => j.videos ?? {})
    .catch((): Record<string, Entry> => ({})));

const slugOf = (path: string) => (path === "/" ? "home" : path.replace(/^\//, "").replace(/\/$/, "").toLowerCase());

export default function PageDemo({ pathname }: { pathname: string | null }) {
  const [entry, setEntry] = useState<Entry | null>(null);

  useEffect(() => {
    setEntry(null);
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
    <details className="rb-demo">
      <summary>▶ చూసి నేర్చుకోండి (చిన్న వీడియో)</summary>
      <video src={entry.file} poster={entry.poster} controls muted playsInline preload="none" aria-describedby="rb-demo-note" />
      <p id="rb-demo-note" className="rb-demo__note">
        ఈ పేజీ ఎలా వాడాలో చూపించే నిశ్శబ్ద వీడియో (శబ్దం లేదు).
      </p>
    </details>
  );
}
