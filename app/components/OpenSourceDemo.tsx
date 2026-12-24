"use client";

/* ═══════════════════════════════════════════════════════════════
   OPEN SOURCE పేజీ కోసం live demo: టైప్ చేసిన తెలుగు వచనాన్ని
   అక్షరాలుగా విడగొట్టి చూపిస్తుంది — splitTeluguAksharas() ద్వారా
   (ప్రస్తుతం @yuktishaalaa/mira), ఇది crates.io లోని telugu-akshara
   Rust crate వాడే అదే virama-joining నియమాలు (unicode-segmentation
   పై verify చేసినవి — HOW_TO_APPLY.txt ROUND 20/21 చూడండి).
   ═══════════════════════════════════════════════════════════════ */

import { useEffect, useState } from "react";
import { splitTeluguAksharas } from "@/lib/telugu-akshara-wasm";

const DEFAULT_TEXT = "సూక్ష్మదృష్టి గల శాస్త్రజ్ఞులకు";

export default function OpenSourceDemo() {
  const [text, setText] = useState(DEFAULT_TEXT);
  const [aksharas, setAksharas] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setError(null);
    splitTeluguAksharas(text)
      .then((result) => {
        if (!cancelled) setAksharas(result);
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setAksharas([]);
          setError(err instanceof Error ? err.message : "విభజన విఫలమైంది.");
        }
      });
    return () => {
      cancelled = true;
    };
  }, [text]);

  return (
    <div className="rb-card rb-opensource__demo">
      <label htmlFor="rb-opensource-input" className="rb-opensource__label">
        తెలుగు వచనం టైప్ చేయండి:
      </label>
      <textarea
        id="rb-opensource-input"
        className="rb-opensource__textarea"
        value={text}
        onChange={(e) => setText(e.target.value)}
        lang="te"
        rows={3}
        aria-label="అక్షర విభజన కోసం తెలుగు వచనం"
      />

      {error ? (
        <p className="rb-opensource__error" role="alert">
          {error}
        </p>
      ) : (
        <>
          <p className="rb-opensource__count">
            {aksharas.length} అక్షరాలు
          </p>
          <ul className="rb-chips rb-opensource__chips" aria-label="విడగొట్టిన అక్షరాలు">
            {aksharas.map((a, i) => (
              <li key={i} className="rb-chip">
                {a}
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
