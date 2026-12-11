"use client";

/* పుస్తకమాల చదివే తెర — పుస్తకం, వ్యాసం, పాఠకుల రచన మూడింటికీ ఒకటే.
   భాగాలు (పేజీలు / విభాగాలు) → ఒక్కో భాగం చూపిస్తుంది; "మొత్తం వినండి" ఈ భాగం నుంచి చివరి వరకు
   వాక్యం వాక్యంగా చదువుతుంది, చదువుతున్నది వెలుగుతుంది. */

import { useEffect, useMemo, useRef, useState } from "react";
import { PlayIcon, ChevronLeftIcon, ChevronRightIcon, DownloadIcon } from "@yuktishaalaa/yuktai/icons";
import { StopRounded as StopIcon } from "@/lib/yuktai-icons";
import { chunkText, sayAll, stopSpeaking, type Voice } from "@/lib/speakTelugu";

export type ReaderPart = {
  /** పేజీల వరుసలో చూపే పేరు: "పేజీ 3" లేదా విభాగం శీర్షిక */
  label: string;
  heading?: string | null;
  paras: string[];
};

type Props = {
  title: string;
  meta?: string;
  backLabel: string;
  onBack: () => void;
  parts: ReaderPart[];
  pdfHref?: string;
  note?: string;
  /** "పుస్తకం" / "వ్యాసం" / "రచన" — బటన్ మాట కోసం */
  noun: string;
};

const URL_RE = /(https?:\/\/[^\s)]+)/g;

/** పాఠంలో link లు నొక్కేలా (వినడంలో యథాతథంగా) */
function linkify(text: string) {
  const bits = text.split(URL_RE);
  return bits.map((b, i) =>
    i % 2 === 1 ? (
      <a key={i} href={b} target="_blank" rel="noopener noreferrer">
        {b}
      </a>
    ) : (
      b
    ),
  );
}

export default function Reader({ title, meta, backLabel, onBack, parts, pdfHref, note, noun }: Props) {
  const [index, setIndex] = useState(0);
  const [voice, setVoice] = useState<Voice>("female");
  const [reading, setReading] = useState<{ part: number; chunk: number } | null>(null);
  const [error, setError] = useState("");
  const stopRef = useRef(false);

  useEffect(() => () => stopSpeaking(), []);

  /** భాగం → [శీర్షిక?, పేరా1 వాక్యాలు…] ; ప్రతి వాక్యానికి ఒక సంఖ్య (వెలిగించడానికి) */
  const layout = useMemo(
    () =>
      parts.map((p) => {
        let n = 0;
        const heading = p.heading ? { i: n++, text: p.heading } : null;
        const paras = p.paras.map((para) => chunkText(para).map((text) => ({ i: n++, text })));
        const all = [...(heading ? [heading.text] : []), ...paras.flat().map((c) => c.text)];
        return { heading, paras, all };
      }),
    [parts],
  );

  const stop = () => {
    stopRef.current = true;
    stopSpeaking();
    setReading(null);
  };

  const readFrom = async (start: number) => {
    if (reading) return stop();
    stopRef.current = false;
    setError("");
    for (let p = start; p < layout.length; p++) {
      if (stopRef.current) break;
      setIndex(p);
      setReading({ part: p, chunk: 0 });
      const done = await sayAll(layout[p].all, { voice, gapMs: 150, onIndex: (i) => setReading({ part: p, chunk: i }) }).catch(() => {
        setError("మాట రాలేదు. ఇంటర్నెట్ చూసి మళ్ళీ నొక్కండి.");
        return false;
      });
      if (!done) break;
    }
    setReading(null);
  };

  useEffect(() => {
    if (reading) document.getElementById(`pk-${reading.part}-${reading.chunk}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [reading]);

  const go = (p: number) => {
    setIndex(p);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const cur = layout[index];
  const on = (i: number) => (reading && reading.part === index && reading.chunk === i ? "is-reading" : undefined);
  const many = parts.length > 1;

  return (
    <div className="rb-container rb-pk">
      <div className="rb-pk__bar">
        <button type="button" className="rb-pk__back" onClick={() => { stop(); onBack(); }}>
          <ChevronLeftIcon size={20} aria-hidden="true" /> {backLabel}
        </button>
        <div className="rb-pk__titlebox">
          <h1 className="rb-pk__title">{title}</h1>
          {meta && <p className="rb-pk__meta">{meta}</p>}
        </div>
      </div>

      <div className="rb-pk__controls">
        {cur && cur.all.length > 0 && (
          <button type="button" className={`rb-pk__play${reading ? " is-on" : ""}`} onClick={() => void readFrom(index)}>
            {reading ? <StopIcon aria-hidden="true" /> : <PlayIcon size={22} aria-hidden="true" />}
            {reading ? "ఆపు" : index === 0 ? `మొత్తం ${noun} వినండి` : `ఇక్కడి నుంచి వినండి`}
          </button>
        )}
        <span className="rb-pk__seg" role="group" aria-label="గొంతు">
          {(["female", "male"] as const).map((v) => (
            <button key={v} type="button" aria-pressed={voice === v} onClick={() => setVoice(v)} disabled={!!reading}>
              {v === "female" ? "స్త్రీ స్వరం" : "మగ స్వరం"}
            </button>
          ))}
        </span>
        {pdfHref && (
          <a className="rb-pk__pdf" href={pdfHref} target="_blank" rel="noopener">
            <DownloadIcon size={18} aria-hidden="true" /> PDF
          </a>
        )}
      </div>

      {many && (
        <label className="rb-pk__jump">
          <span>విభాగం</span>
          <select value={index} onChange={(e) => go(Number(e.target.value))} disabled={!!reading}>
            {parts.map((p, i) => (
              <option key={i} value={i}>
                {/^(పేజీ|భాగం) /.test(p.label) ? p.label : `${i + 1}. ${p.label}`}
              </option>
            ))}
          </select>
        </label>
      )}

      {note && <p className="rb-pk__note">{note}</p>}
      {error && <p className="rb-pk__msg is-bad" role="alert">{error}</p>}

      <article className="rb-pk__page" aria-label={parts[index]?.label} lang="te">
        {cur?.heading && (
          <h2 className="rb-pk__h">
            <span id={`pk-${index}-${cur.heading.i}`} className={on(cur.heading.i)}>
              {cur.heading.text}
            </span>
          </h2>
        )}
        {cur?.paras.map((para, pi) => (
          <p key={pi}>
            {para.map((c) => (
              <span key={c.i} id={`pk-${index}-${c.i}`} className={on(c.i)}>
                {linkify(c.text)}{" "}
              </span>
            ))}
          </p>
        ))}
        {cur && cur.all.length === 0 && <p className="rb-pk__empty">ఈ రచనకు పాఠం లేదు. పైన PDF తెరిచి చదవండి.</p>}
      </article>

      {many && (
        <nav className="rb-pk__pager" aria-label="భాగాలు">
          <button type="button" onClick={() => go(Math.max(0, index - 1))} disabled={index === 0 || !!reading}>
            <ChevronLeftIcon size={20} aria-hidden="true" /> ముందటి
          </button>
          <span>
            {index + 1} / {parts.length}
          </span>
          <button type="button" onClick={() => go(Math.min(parts.length - 1, index + 1))} disabled={index >= parts.length - 1 || !!reading}>
            తర్వాతి <ChevronRightIcon size={20} aria-hidden="true" />
          </button>
        </nav>
      )}
    </div>
  );
}

/** పొడవైన పాఠం → సుమారు 1,800 అక్షరాల భాగాలు (పేరాల సరిహద్దులో) */
export function splitBody(body: string, size = 1800): ReaderPart[] {
  const paras = body.split(/\n{2,}|\n/).map((p) => p.trim()).filter(Boolean);
  const parts: ReaderPart[] = [];
  let cur: string[] = [];
  let len = 0;
  for (const p of paras) {
    if (len > 0 && len + p.length > size) {
      parts.push({ label: `భాగం ${parts.length + 1}`, paras: cur });
      cur = [];
      len = 0;
    }
    cur.push(p);
    len += p.length;
  }
  if (cur.length || parts.length === 0) parts.push({ label: `భాగం ${parts.length + 1}`, paras: cur });
  return parts;
}
