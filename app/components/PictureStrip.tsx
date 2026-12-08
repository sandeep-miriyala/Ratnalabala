"use client";

/* ═══════════════════════════════════════════════════════════════
   బొమ్మలతో తెలుగు — ముంగిలిలోనే (popup లోపల మాత్రమే కాదు)

   • 170 బొమ్మల్లో యాదృచ్ఛికంగా 16, కింద పదం — మెల్లగా కదులుతూ (marquee)
   • చిన్న webp బొమ్మలు (CarttonByLetter/thumbs, ~5KB), కనిపించినప్పుడే లోడ్
   • ఒక బొమ్మ నొక్కితే "బొమ్మ చూడు – పదం నేర్చుకో" ఆట అదే బొమ్మతో తెరుచుకుంటుంది
   • మౌస్ పెడితే / ఆపు బటన్‌తో ఆగుతుంది; కదలిక తగ్గించమన్నవారికి నిలకడగా (అడ్డంగా జరిపే వరుస)
   • యాదృచ్ఛిక ఎంపిక browser లోనే (server HTML లో ఖాళీ పట్టీ — hydration తేడా లేదు)
   ═══════════════════════════════════════════════════════════════ */

import { useCallback, useEffect, useState } from "react";
import { IconButton } from "@yuktishaalaa/yuktai/ui";
import { ImageIcon, PauseIcon, PlayIcon, ShuffleIcon } from "@yuktishaalaa/yuktai/icons";
import { cartoonThumb, cartoonWord, loadCartoonFiles } from "@/lib/cartoonIndex";
import WordSlideshow from "./WordSlideshow";

const SHOW = 16;

function pickRandom<T>(list: readonly T[], n: number): T[] {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a.slice(0, n);
}

export default function PictureStrip() {
  const [all, setAll] = useState<string[]>([]);
  const [picks, setPicks] = useState<string[]>([]);
  const [paused, setPaused] = useState(false);
  const [openWord, setOpenWord] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    loadCartoonFiles()
      .then((files) => {
        if (!alive) return;
        setAll(files);
        setPicks(pickRandom(files, SHOW));
      })
      .catch(() => {
        /* బొమ్మలు లేకుండానే ముంగిలి */
      });
    return () => {
      alive = false;
    };
  }, []);

  const onOpened = useCallback(() => setOpenWord(null), []);

  return (
    <div className="rb-pics">
      <div className="rb-pics__head">
        <h2 className="rb-pics__title">
          <ImageIcon size={22} aria-hidden="true" /> బొమ్మలతో తెలుగు నేర్చుకోండి
        </h2>
        <span className="rb-pics__hint">బొమ్మ నొక్కండి → పదం ఊహించండి</span>
        <IconButton size="small" onClick={() => setPicks(pickRandom(all, SHOW))} disabled={!all.length} aria-label="వేరే బొమ్మలు చూపించు" className="rb-pics__btn">
          <ShuffleIcon size={18} />
        </IconButton>
        <IconButton size="small" onClick={() => setPaused((v) => !v)} aria-pressed={paused} aria-label={paused ? "బొమ్మల కదలిక మొదలుపెట్టు" : "బొమ్మల కదలిక ఆపు"} className="rb-pics__btn">
          {paused ? <PlayIcon size={18} /> : <PauseIcon size={18} />}
        </IconButton>
      </div>

      <div className={`rb-pics__view${paused ? " is-paused" : ""}`}>
        {picks.length > 0 ? (
          <ul className="rb-pics__track">
            {[0, 1].map((copy) =>
              picks.map((f) => {
                const w = cartoonWord(f);
                return (
                  <li key={`${copy}-${f}`} aria-hidden={copy === 1 ? true : undefined}>
                    <button type="button" className="rb-pics__card" onClick={() => setOpenWord(w)} tabIndex={copy === 1 ? -1 : 0} aria-label={`${w} — బొమ్మతో ఆట తెరవండి`}>
                      <img src={cartoonThumb(f)} alt="" width={120} height={120} loading="lazy" decoding="async" />
                      <span lang="te">{w}</span>
                    </button>
                  </li>
                );
              }),
            )}
          </ul>
        ) : (
          <div className="rb-pics__empty" aria-hidden="true" />
        )}
      </div>

      {/* పూర్తి ఆట + అన్ని బొమ్మల డౌన్‌లోడ్ */}
      <WordSlideshow openWord={openWord} onOpened={onOpened} />
    </div>
  );
}
