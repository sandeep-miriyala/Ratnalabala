"use client";

/* ═══════════════════════════════════════════════════════════════
   బొమ్మలతో తెలుగు — ముంగిలిలోనే (popup లోపల మాత్రమే కాదు)

   • 170 బొమ్మల్లో యాదృచ్ఛికంగా 16, కింద పదం — మెల్లగా కదులుతూ (marquee)
   • చిన్న webp బొమ్మలు (CarttonByLetter/thumbs, ~5KB), కనిపించినప్పుడే లోడ్
   • ఒక బొమ్మ నొక్కితే "బొమ్మ చూడు – పదం చెప్పు" ఆట (PictureGame) అదే బొమ్మతో, ఇదే పేజీలో తెరుచుకుంటుంది
   • మౌస్ పెడితే / ఆపు బటన్‌తో ఆగుతుంది; కదలిక తగ్గించమన్నవారికి నిలకడగా (అడ్డంగా జరిపే వరుస)
   • యాదృచ్ఛిక ఎంపిక browser లోనే (server HTML లో ఖాళీ పట్టీ — hydration తేడా లేదు)
   ═══════════════════════════════════════════════════════════════ */

import { useCallback, useEffect, useState } from "react";
import { Button, IconButton } from "@yuktishaalaa/yuktai/ui";
import { DownloadIcon, ImageIcon, PauseIcon, PlayIcon, ShuffleIcon } from "@yuktishaalaa/yuktai/icons";
import { CARTOON_FOLDER, cartoonThumb, cartoonWord, loadCartoonFiles } from "@/lib/cartoonIndex";
import PictureGame from "./PictureGame";

/** అన్ని బొమ్మలు ఒక ZIP గా (JSZip నొక్కినప్పుడే లోడ్ అవుతుంది) */
async function downloadAll(files: string[]) {
  const { default: JSZip } = await import("jszip");
  const zip = new JSZip();
  const folder = zip.folder("Ratnalabala-Bommalu")!;
  for (let i = 0; i < files.length; i += 8) {
    const part = await Promise.all(
      files.slice(i, i + 8).map(async (f) => {
        const r = await fetch(`${CARTOON_FOLDER}${encodeURIComponent(f)}`);
        if (!r.ok) throw new Error(f);
        return [f, await r.blob()] as const;
      }),
    );
    part.forEach(([f, b]) => folder.file(f, b));
  }
  const url = URL.createObjectURL(await zip.generateAsync({ type: "blob" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = "Ratnalabala-Bommalu.zip";
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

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
  const [playing, setPlaying] = useState(false);
  const [zipping, setZipping] = useState<"idle" | "busy" | "error">("idle");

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

  const open = useCallback((w: string | null) => {
    setOpenWord(w);
    setPlaying(true);
    setPaused(true); // ఆడుతున్నప్పుడు పైన బొమ్మలు కదలకుండా
  }, []);
  const zipAll = async () => {
    setZipping("busy");
    try {
      await downloadAll(all);
      setZipping("idle");
    } catch {
      setZipping("error");
    }
  };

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
                    <button type="button" className="rb-pics__card" onClick={() => open(w)} tabIndex={copy === 1 ? -1 : 0} aria-label={`${w} — బొమ్మతో ఆట తెరవండి`}>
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

      <div className="rb-pics__actions">
        <Button variant="contained" onClick={() => (playing ? setPlaying(false) : open(null))} disabled={!all.length} startIcon={playing ? undefined : <PlayIcon size={18} />} className="rb-pics__play" aria-expanded={playing}>
          {playing ? "ఆట మూసివేయి" : `ఆట మొదలు · ${all.length} బొమ్మలు`}
        </Button>
        <Button variant="text" onClick={() => void zipAll()} disabled={!all.length || zipping === "busy"} startIcon={<DownloadIcon size={18} />}>
          {zipping === "busy" ? "ZIP తయారవుతోంది…" : "అన్ని బొమ్మలు (ZIP)"}
        </Button>
        {zipping === "error" && <span role="status">ZIP కాలేదు, మళ్ళీ ప్రయత్నించండి.</span>}
      </div>

      {/* ఆట: ఇదే పేజీలో */}
      {playing && <PictureGame key={openWord ?? "start"} files={all} startWord={openWord} onClose={() => setPlaying(false)} />}
    </div>
  );
}
