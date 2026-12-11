"use client";

/* పుస్తకమాల — శైలిమాల లోని పుస్తకాలు ఒకే మాలగా.
   పుస్తకం ఎంచుకోండి → పేజీ పేజీ చదవండి → "మొత్తం వినండి" (వాక్యం వాక్యంగా, చదువుతున్నది వెలుగుతుంది).
   పాఠం public/books-text/<slug>.json (PDF నుంచి తీసింది; స్కాన్ పుస్తకాలు OCR — కొన్ని తప్పులు ఉండవచ్చు). */

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { BookIcon, PlayIcon, ChevronLeftIcon, ChevronRightIcon, DownloadIcon } from "@yuktishaalaa/yuktai/icons";
import { StopRounded as StopIcon } from "@/lib/yuktai-icons";
import { chunkText, sayAll, stopSpeaking, type Voice } from "@/lib/speakTelugu";

type BookMeta = { slug: string; title: string; file: string; pages: number; ocr: boolean };
type Book = { slug: string; title: string; file: string; pages: { page: number; ocr: boolean; text: string }[] };

export default function Pustakamala() {
  const [books, setBooks] = useState<BookMeta[]>([]);
  const [book, setBook] = useState<Book | null>(null);
  const [page, setPage] = useState(0);
  const [voice, setVoice] = useState<Voice>("female");
  const [reading, setReading] = useState<{ page: number; chunk: number } | null>(null);
  const [error, setError] = useState("");
  const stopRef = useRef(false);

  useEffect(() => {
    fetch("/books-text/index.json")
      .then((r) => r.json())
      .then((d: BookMeta[]) => setBooks(d))
      .catch(() => setError("పుస్తకాల జాబితా రాలేదు."));
    return () => stopSpeaking();
  }, []);

  const open = useCallback(async (slug: string) => {
    stopRef.current = true;
    stopSpeaking();
    setReading(null);
    setError("");
    try {
      const r = await fetch(`/books-text/${slug}.json`);
      const b: Book = await r.json();
      setBook(b);
      setPage(0);
      window.scrollTo({ top: 0 });
    } catch {
      setError("పుస్తకం తెరవలేకపోయాం.");
    }
  }, []);

  const chunks = useMemo(() => (book ? book.pages.map((p) => chunkText(p.text)) : []), [book]);

  /** ఈ పేజీ నుంచి పుస్తకం చివరి వరకు */
  const readFrom = async (start: number) => {
    if (!book) return;
    if (reading) {
      stopRef.current = true;
      stopSpeaking();
      setReading(null);
      return;
    }
    stopRef.current = false;
    for (let p = start; p < book.pages.length; p++) {
      if (stopRef.current) break;
      setPage(p);
      setReading({ page: p, chunk: 0 });
      const done = await sayAll(chunks[p], { voice, gapMs: 150, onIndex: (i) => setReading({ page: p, chunk: i }) }).catch(() => {
        setError("మాట రాలేదు. ఇంటర్నెట్ చూసి మళ్ళీ నొక్కండి.");
        return false;
      });
      if (!done) break;
    }
    setReading(null);
  };

  // చదువుతున్న వాక్యం కనిపించేలా
  useEffect(() => {
    if (reading) document.getElementById(`pk-${reading.page}-${reading.chunk}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [reading]);

  if (!book)
    return (
      <div className="rb-container rb-pk">
        <header className="rb-pk__hero">
          <h1 className="rb-page-title">పుస్తకమాల</h1>
          <p>శైలిమాల పుస్తకాలు — ఇక్కడే చదవండి, మొత్తం పుస్తకం వినండి.</p>
        </header>
        {error && <p className="rb-pk__msg is-bad" role="alert">{error}</p>}
        <ul className="rb-pk__books">
          {books.map((b) => (
            <li key={b.slug}>
              <button type="button" className="rb-pk__book" onClick={() => void open(b.slug)}>
                <BookIcon size={34} aria-hidden="true" />
                <span className="rb-pk__btitle">{b.title}</span>
                <span className="rb-pk__bmeta">
                  {b.pages} పేజీలు{b.ocr ? " · స్కాన్ పుస్తకం" : ""}
                </span>
              </button>
            </li>
          ))}
        </ul>
        <p className="rb-pk__hint">
          ఫాంట్లు, యాప్, సంగీతం: <Link href="/shailimala">శైలిమాల</Link>
        </p>
      </div>
    );

  const current = book.pages[page];
  return (
    <div className="rb-container rb-pk">
      <div className="rb-pk__bar">
        <button type="button" className="rb-pk__back" onClick={() => { stopRef.current = true; stopSpeaking(); setReading(null); setBook(null); }}>
          <ChevronLeftIcon size={20} aria-hidden="true" /> పుస్తకాలు
        </button>
        <h1 className="rb-pk__title">{book.title}</h1>
      </div>

      <div className="rb-pk__controls">
        <button type="button" className={`rb-pk__play${reading ? " is-on" : ""}`} onClick={() => void readFrom(page)}>
          {reading ? <StopIcon aria-hidden="true" /> : <PlayIcon size={22} aria-hidden="true" />}
          {reading ? "ఆపు" : page === 0 ? "మొత్తం పుస్తకం వినండి" : `పేజీ ${page + 1} నుంచి వినండి`}
        </button>
        <span className="rb-pk__seg" role="group" aria-label="గొంతు">
          {(["female", "male"] as const).map((v) => (
            <button key={v} type="button" aria-pressed={voice === v} onClick={() => setVoice(v)} disabled={!!reading}>
              {v === "female" ? "స్త్రీ స్వరం" : "మగ స్వరం"}
            </button>
          ))}
        </span>
        <a className="rb-pk__pdf" href={`/books/${encodeURIComponent(book.file)}`} target="_blank" rel="noopener" download>
          <DownloadIcon size={18} aria-hidden="true" /> PDF
        </a>
      </div>

      {current?.ocr && (
        <p className="rb-pk__note">ఇది స్కాన్ చేసిన పుస్తకం — అక్షరాలు కంప్యూటర్ చదివింది (OCR), కొన్ని తప్పులు ఉండవచ్చు. అసలు కోసం PDF చూడండి.</p>
      )}
      {error && <p className="rb-pk__msg is-bad" role="alert">{error}</p>}

      <article className="rb-pk__page" aria-label={`పేజీ ${page + 1}`} lang="te">
        {chunks[page]?.map((c, i) => (
          <span key={i} id={`pk-${page}-${i}`} className={reading && reading.page === page && reading.chunk === i ? "is-reading" : undefined}>
            {c}{" "}
          </span>
        ))}
      </article>

      <nav className="rb-pk__pager" aria-label="పేజీలు">
        <button type="button" onClick={() => setPage((p) => Math.max(0, p - 1))} disabled={page === 0 || !!reading}>
          <ChevronLeftIcon size={20} aria-hidden="true" /> ముందటి
        </button>
        <span>
          పేజీ {page + 1} / {book.pages.length}
        </span>
        <button type="button" onClick={() => setPage((p) => Math.min(book.pages.length - 1, p + 1))} disabled={page >= book.pages.length - 1 || !!reading}>
          తర్వాతి <ChevronRightIcon size={20} aria-hidden="true" />
        </button>
      </nav>
    </div>
  );
}
