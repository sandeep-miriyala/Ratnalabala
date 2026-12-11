"use client";

/* అంకెలమాల — అంకె రాయగానే తెలుగు అంకె, తెలుగు మాట, భారతీయ కామాలు; వినండి.
   కింద: బొమ్మలతో లెక్కపెట్టడం (1–10), 1–100 పట్టిక (నొక్కితే వినిపిస్తుంది). */

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { PlusIcon, MinusIcon, TrophyIcon } from "@yuktishaalaa/yuktai/icons";
import { VolumeUpRounded as VolumeIcon } from "@/lib/yuktai-icons";
import { indianGrouping, numberToTelugu, parseNumber, toTeluguDigits, MAX_NUMBER } from "@/lib/teluguNumbers";
import { say } from "@/lib/speakTelugu";
import { cartoonThumb, cartoonWord, loadCartoonFiles } from "@/lib/cartoonIndex";

export default function Ankelamala() {
  const [raw, setRaw] = useState("1");
  const [count, setCount] = useState(3);
  const [pic, setPic] = useState<{ word: string; image: string } | null>(null);
  const n = parseNumber(raw);

  useEffect(() => {
    loadCartoonFiles()
      .then((files) => {
        const f = files[Math.floor(Math.random() * files.length)];
        if (f) setPic({ word: cartoonWord(f), image: cartoonThumb(f) });
      })
      .catch(() => undefined);
  }, []);

  const words = useMemo(() => (n === null ? "" : numberToTelugu(n)), [n]);
  const listen = (text: string) => void say(text, { rate: 0.9 }).catch(() => undefined);

  return (
    <div className="rb-container rb-num">
      <header className="rb-num__hero">
        <h1 className="rb-page-title">అంకెలమాల</h1>
        <p>ఏ అంకె రాసినా — తెలుగు అంకె, తెలుగులో ఎలా చదవాలో, వినండి.</p>
      </header>

      {/* ── 1. అంకె రాయండి ── */}
      <section className="rb-num__card" aria-labelledby="num-h">
        <h2 id="num-h" className="rb-num__h">అంకె రాయండి</h2>
        <label className="rb-num__input">
          <span className="rb-sr-only">అంకె</span>
          <input
            value={raw}
            onChange={(e) => setRaw(e.target.value.slice(0, 14))}
            inputMode="numeric"
            autoComplete="off"
            placeholder="ఉదా: 125"
            aria-invalid={raw.trim() !== "" && n === null}
            aria-describedby="num-out"
          />
        </label>
        <div className="rb-num__quick" role="group" aria-label="త్వరగా">
          {[1, 5, 10, 25, 100, 1000, 100000].map((x) => (
            <button key={x} type="button" onClick={() => setRaw(String(x))}>
              {indianGrouping(x)}
            </button>
          ))}
        </div>
        <div id="num-out" className="rb-num__out" aria-live="polite">
          {raw.trim() === "" ? (
            <p className="rb-num__hint">పైన ఏదైనా అంకె రాయండి (English అంకెలు లేదా ౧౨౩).</p>
          ) : n === null ? (
            <p className="rb-num__hint is-bad">అంకెలు మాత్రమే రాయండి ({indianGrouping(MAX_NUMBER)} వరకు).</p>
          ) : (
            <>
              <span className="rb-num__te">{toTeluguDigits(n)}</span>
              <span className="rb-num__words">{words}</span>
              <span className="rb-num__en">{indianGrouping(n)}</span>
              <button type="button" className="rb-num__listen" onClick={() => listen(words)}>
                <VolumeIcon aria-hidden="true" /> వినండి
              </button>
            </>
          )}
        </div>
      </section>

      {/* ── 2. బొమ్మలతో లెక్కపెట్టండి ── */}
      <section className="rb-num__card" aria-labelledby="count-h">
        <h2 id="count-h" className="rb-num__h">బొమ్మలతో లెక్కపెట్టండి</h2>
        <div className="rb-num__counter">
          <button type="button" aria-label="ఒకటి తగ్గించు" onClick={() => setCount((c) => Math.max(1, c - 1))} disabled={count <= 1}>
            <MinusIcon size={26} />
          </button>
          <span className="rb-num__cnum">
            <b>{toTeluguDigits(count)}</b>
            <small>{numberToTelugu(count)}</small>
          </span>
          <button type="button" aria-label="ఒకటి పెంచు" onClick={() => setCount((c) => Math.min(10, c + 1))} disabled={count >= 10}>
            <PlusIcon size={26} />
          </button>
          <button type="button" className="rb-num__listen" onClick={() => listen(pic ? `${numberToTelugu(count)} ${pic.word}` : numberToTelugu(count))}>
            <VolumeIcon aria-hidden="true" /> వినండి
          </button>
        </div>
        {pic && (
          <div className="rb-num__pics" aria-label={`${count} ${pic.word} బొమ్మలు`}>
            {Array.from({ length: count }, (_, i) => (
              <img key={i} src={pic.image} alt="" width={84} height={84} />
            ))}
          </div>
        )}
        {pic && <p className="rb-num__hint">{toTeluguDigits(count)} — {numberToTelugu(count)} {pic.word}</p>}
      </section>

      {/* ── 3. 1–100 పట్టిక ── */}
      <section className="rb-num__card" aria-labelledby="chart-h">
        <h2 id="chart-h" className="rb-num__h">౧ నుంచి ౧౦౦ వరకు</h2>
        <p className="rb-num__hint">ఏ అంకె నొక్కినా వినిపిస్తుంది.</p>
        <ol className="rb-num__chart">
          {Array.from({ length: 100 }, (_, i) => i + 1).map((x) => (
            <li key={x}>
              <button type="button" onClick={() => { setRaw(String(x)); listen(numberToTelugu(x)); }} aria-label={`${x} — ${numberToTelugu(x)}`}>
                <b>{toTeluguDigits(x)}</b>
                <small>{x}</small>
              </button>
            </li>
          ))}
        </ol>
      </section>

      <Link href="/aatalu?game=numbers" className="rb-num__play">
        <TrophyIcon size={22} aria-hidden="true" /> అంకెలతో ఆట ఆడండి
      </Link>
    </div>
  );
}
