"use client";

/* ═══════════════════════════════════════════════════════════════
   OPEN SOURCE పేజీ కోసం live demo: టైప్ చేసిన తెలుగు వచనాన్ని
   అక్షరాలుగా విడగొట్టి చూపిస్తుంది — splitTeluguAksharas() ద్వారా
   (crates.io లోని telugu-akshara Rust crate వాడే అదే virama-joining
   నియమాలు).
   ═══════════════════════════════════════════════════════════════ */

import { useEffect, useState } from "react";
import { splitTeluguAksharas } from "@/lib/telugu-akshara-wasm";

const PRESETS = [
  {
    label: "సంయుక్తాక్షరాలు",
    text: "సూక్ష్మదృష్టి గల శాస్త్రజ్ఞులకు",
  },
  {
    label: "పోతన భాగవతం",
    text: "హారికి, నందగోకులవిహారికిఁ జక్రసమీరదైత్య సంహారికి, భక్తదుఃఖపరిహారికి, గోపనితంబినీ మనోహారికి, దుష్టసంపదపహారికి, ఘోషకుటీపయోఘృతాహారికి, బాలకగ్రహమహాసురదుర్వనితాప్రహారికిన్.",
  },
  {
    label: "వేమన శతకం",
    text: "విశ్వదాభిరామ వినురవేమ",
  },
];

export default function OpenSourceDemo() {
  const [text, setText] = useState(PRESETS[0].text);
  const [aksharas, setAksharas] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const rawCharCount = Array.from(text.replace(/\s+/g, "")).length;

  useEffect(() => {
    const trimmed = text.trim();
    if (!trimmed) {
      setAksharas([]);
      setError(null);
      return;
    }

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

  const handleCopy = async () => {
    if (!aksharas.length) return;
    try {
      await navigator.clipboard.writeText(aksharas.join(" | "));
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard errors silently
    }
  };

  return (
    <div className="rb-card rb-opensource__demo">
      <div className="rb-opensource__header">
        <label htmlFor="rb-opensource-input" className="rb-opensource__label">
          తెలుగు వచనం టైప్ చేయండి:
        </label>

        <div className="rb-opensource__presets" aria-label="ఉదాహరణలు">
          {PRESETS.map((preset) => (
            <button
              key={preset.label}
              type="button"
              className={`rb-btn-preset ${text === preset.text ? "is-active" : ""}`}
              onClick={() => setText(preset.text)}
            >
              {preset.label}
            </button>
          ))}
        </div>
      </div>

      <textarea
        id="rb-opensource-input"
        className="rb-opensource__textarea"
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="ఇక్కడ తెలుగు వాక్యం లేదా పద్యం టైప్ చేయండి..."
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
          <div className="rb-opensource__meta" aria-live="polite">
            <p className="rb-opensource__count">
              <strong>{aksharas.length}</strong> అక్షరాలు
              {rawCharCount > 0 && (
                <span className="rb-opensource__compare">
                  {" "}
                  (సాధారణ Unicode: {rawCharCount} ముక్కలు)
                </span>
              )}
            </p>

            <div className="rb-opensource__actions">
              {aksharas.length > 0 && (
                <button
                  type="button"
                  className="rb-btn-subtle"
                  onClick={handleCopy}
                >
                  {copied ? "కాపీ అయింది ✓" : "విభజన కాపీ చేయండి"}
                </button>
              )}
              {text && (
                <button
                  type="button"
                  className="rb-btn-subtle"
                  onClick={() => setText("")}
                >
                  క్లియర్
                </button>
              )}
            </div>
          </div>

          {aksharas.length > 0 ? (
            <ul
              className="rb-chips rb-opensource__chips"
              aria-label="విడగొట్టిన అక్షరాలు"
            >
              {aksharas.map((a, i) => (
                <li key={`${a}-${i}`} className="rb-chip" lang="te">
                  {a}
                </li>
              ))}
            </ul>
          ) : (
            <p className="rb-opensource__empty">
              అక్షరాలు చూడటానికి పైన తెలుగు వచనం టైప్ చేయండి లేదా ఒక ఉదాహరణను ఎంచుకోండి.
            </p>
          )}
        </>
      )}
    </div>
  );
}