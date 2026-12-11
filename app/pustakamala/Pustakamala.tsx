"use client";

/* పుస్తకమాల — పుస్తకాలు, వ్యాసాలు, పాఠకుల రచనలు ఒకే మాలలో.
   నాలుగు tabs:  పుస్తకాలు · వ్యాసాలు · మీ రచనలు · మీ రచన పంపండి
   ఏది తెరిచినా: విభాగం విభాగంగా చదవండి, "మొత్తం వినండి" (Microsoft తెలుగు గొంతు), అసలు PDF.
     పుస్తకాలు  → public/books-text/<slug>.json  (PDF నుంచి; స్కాన్ పుస్తకాలు OCR)
     వ్యాసాలు   → public/vyasalu/<slug>.json      (చేతితో సరిచేసిన పాఠం, విభాగాలుగా)
     మీ రచనలు → /api/main?endpoint=writings    (admin ఆమోదించినవి మాత్రమే)
   లింకు పంచుకోవచ్చు: ?b=<పుస్తకం> · ?v=<వ్యాసం> · ?r=<రచన సంఖ్య> · ?tab=vyasalu|rachanalu|pampandi */

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { BookIcon, PenIcon, FileIcon, SendIcon } from "@yuktishaalaa/yuktai/icons";
import { stopSpeaking } from "@/lib/speakTelugu";
import { recordEntryOpen } from "@/lib/myReading";
import Reader, { splitBody, type ReaderPart } from "./Reader";
import SendWriting, { KINDS } from "./SendWriting";

type BookMeta = { slug: string; title: string; file: string; pages: number; ocr: boolean };
type Book = { slug: string; title: string; file: string; pages: { page: number; ocr: boolean; text: string }[] };
type VyasamMeta = { slug: string; title: string; author: string; summary: string; sections: number; chars: number; pdf: string };
type Vyasam = { slug: string; title: string; author: string; pdf: string; sections: { heading: string | null; paras: string[] }[] };
type WritingMeta = { id: number; title: string; kind: string; author: string; date: string; chars: number; has_pdf: boolean };
type Writing = WritingMeta & { body: string };

const TABS = [
  { id: "pustakalu", label: "పుస్తకాలు", Icon: BookIcon },
  { id: "vyasalu", label: "వ్యాసాలు", Icon: FileIcon },
  { id: "rachanalu", label: "రచనలు", Icon: PenIcon },
  { id: "pampandi", label: "పంపండి", Icon: SendIcon },
] as const;
type TabId = (typeof TABS)[number]["id"];

type Open =
  | { kind: "book"; title: string; meta: string; parts: ReaderPart[]; pdf: string; note?: string }
  | { kind: "vyasam" | "rachana"; title: string; meta: string; parts: ReaderPart[]; pdf?: string; note?: string };

/** పుస్తకం పేజీ పాఠం → పేరాలు (OCR లైన్ విరుపులు కలిపి) */
function pageParas(text: string): string[] {
  return text
    .split(/\n\s*\n/)
    .map((p) => p.replace(/\s*\n\s*/g, " ").trim())
    .filter(Boolean);
}

function minutes(chars: number) {
  const m = Math.max(1, Math.round(chars / 900)); // వినడానికి సుమారు నిమిషానికి 900 అక్షరాలు
  return `${m} నిమిషాలు వినడం`;
}

function setQuery(params: Record<string, string | null>) {
  const u = new URL(window.location.href);
  ["b", "v", "r", "tab"].forEach((k) => u.searchParams.delete(k));
  Object.entries(params).forEach(([k, v]) => v && u.searchParams.set(k, v));
  window.history.replaceState(window.history.state, "", u.pathname + u.search);
}

export default function Pustakamala() {
  const [tab, setTab] = useState<TabId>("pustakalu");
  const [books, setBooks] = useState<BookMeta[]>([]);
  const [vyasalu, setVyasalu] = useState<VyasamMeta[]>([]);
  const [writings, setWritings] = useState<WritingMeta[] | null>(null);
  const [open, setOpen] = useState<Open | null>(null);
  const [error, setError] = useState("");

  const loadWritings = useCallback(async () => {
    try {
      const r = await fetch("/api/main?endpoint=writings", { cache: "no-store" });
      const d = (await r.json().catch(() => ({}))) as { writings?: WritingMeta[] };
      setWritings(r.ok ? d.writings ?? [] : []);
    } catch {
      setWritings([]);
    }
  }, []);

  const openBook = useCallback(async (slug: string) => {
    setError("");
    try {
      const b: Book = await (await fetch(`/books-text/${slug}.json`)).json();
      const ocr = b.pages.some((p) => p.ocr);
      setOpen({
        kind: "book",
        title: b.title,
        meta: `${b.pages.length} పేజీలు`,
        pdf: `/books/${encodeURIComponent(b.file)}`,
        note: ocr ? "ఇది స్కాన్ చేసిన పుస్తకం — అక్షరాలు కంప్యూటర్ చదివింది (OCR), కొన్ని తప్పులు ఉండవచ్చు. అసలు కోసం PDF చూడండి." : undefined,
        parts: b.pages.map((p) => ({ label: `పేజీ ${p.page}`, paras: pageParas(p.text) })),
      });
      setQuery({ b: slug });
      void recordEntryOpen({ id: `book:${slug}`, kind: "book", title: b.title, module: "పుస్తకమాల", href: `/pustakamala?b=${slug}` }).catch(() => {});
      window.scrollTo({ top: 0 });
    } catch {
      setError("పుస్తకం తెరవలేకపోయాం.");
    }
  }, []);

  const openVyasam = useCallback(async (slug: string) => {
    setError("");
    try {
      const v: Vyasam = await (await fetch(`/vyasalu/${slug}.json`)).json();
      setOpen({
        kind: "vyasam",
        title: v.title,
        meta: [v.author, `${v.sections.length} విభాగాలు`].filter(Boolean).join(" · "),
        pdf: encodeURI(v.pdf),
        parts: v.sections.map((s, i) => ({ label: s.heading ?? (i === 0 ? "మొదలు" : `విభాగం ${i + 1}`), heading: s.heading, paras: s.paras })),
      });
      setQuery({ v: slug });
      void recordEntryOpen({ id: `essay:${slug}`, kind: "essay", title: v.title, module: "పుస్తకమాల", href: `/pustakamala?v=${slug}` }).catch(() => {});
      window.scrollTo({ top: 0 });
    } catch {
      setError("వ్యాసం తెరవలేకపోయాం.");
    }
  }, []);

  const openWriting = useCallback(async (id: number) => {
    setError("");
    try {
      const r = await fetch(`/api/main?endpoint=writing&id=${id}`);
      if (!r.ok) throw new Error();
      const w: Writing = await r.json();
      setOpen({
        kind: "rachana",
        title: w.title,
        meta: [KINDS[w.kind] ?? "రచన", w.author, w.date].filter(Boolean).join(" · "),
        pdf: w.has_pdf ? `/api/main?endpoint=writing_pdf&id=${w.id}` : undefined,
        parts: w.body ? splitBody(w.body) : [{ label: "భాగం 1", paras: [] }],
      });
      setQuery({ r: String(id) });
      void recordEntryOpen({ id: `writing:${id}`, kind: "essay", title: w.title, module: "పుస్తకమాల", href: `/pustakamala?r=${id}` }).catch(() => {});
      window.scrollTo({ top: 0 });
    } catch {
      setError("ఈ రచన దొరకలేదు (ఇంకా ఆమోదించలేదేమో).");
      setTab("rachanalu");
    }
  }, []);

  // మొదటిసారి: జాబితాలు + URL లో ఏది అడిగారో అది
  useEffect(() => {
    fetch("/books-text/index.json")
      .then((r) => r.json())
      .then((d: BookMeta[]) => setBooks(d))
      .catch(() => setError("పుస్తకాల జాబితా రాలేదు."));
    fetch("/vyasalu/index.json")
      .then((r) => r.json())
      .then((d: VyasamMeta[]) => setVyasalu(d))
      .catch(() => setVyasalu([]));
    const q = new URLSearchParams(window.location.search);
    const t = q.get("tab");
    if (q.get("b")) void openBook(q.get("b")!);
    else if (q.get("v")) {
      setTab("vyasalu");
      void openVyasam(q.get("v")!);
    } else if (q.get("r") && /^\d+$/.test(q.get("r")!)) {
      setTab("rachanalu");
      void openWriting(Number(q.get("r")));
    } else if (t && TABS.some((x) => x.id === t)) setTab(t as TabId);
    return () => stopSpeaking();
  }, [openBook, openVyasam, openWriting]);

  useEffect(() => {
    if (tab === "rachanalu" && writings === null) void loadWritings();
  }, [tab, writings, loadWritings]);

  const pick = (t: TabId) => {
    setTab(t);
    setError("");
    setQuery({ tab: t === "pustakalu" ? null : t });
  };

  if (open)
    return (
      <Reader
        key={open.title}
        title={open.title}
        meta={open.meta}
        parts={open.parts}
        pdfHref={open.pdf}
        note={open.note}
        noun={open.kind === "book" ? "పుస్తకం" : open.kind === "vyasam" ? "వ్యాసం" : "రచన"}
        backLabel={open.kind === "book" ? "పుస్తకాలు" : open.kind === "vyasam" ? "వ్యాసాలు" : "రచనలు"}
        onBack={() => {
          setOpen(null);
          setQuery({ tab: tab === "pustakalu" ? null : tab });
        }}
      />
    );

  return (
    <div className="rb-container rb-pk">
      <header className="rb-pk__hero">
        <h1 className="rb-page-title">పుస్తకమాల</h1>
        <p>పుస్తకాలు, వ్యాసాలు, పాఠకుల రచనలు — చదవండి, లేదా మొత్తం వినండి.</p>
      </header>

      <nav className="rb-pk__tabs" role="tablist" aria-label="పుస్తకమాల విభాగాలు">
        {TABS.map(({ id, label, Icon }) => (
          <button key={id} type="button" role="tab" aria-selected={tab === id} onClick={() => pick(id)}>
            <Icon size={20} aria-hidden="true" /> {label}
          </button>
        ))}
      </nav>

      {error && <p className="rb-pk__msg is-bad" role="alert">{error}</p>}

      <div role="tabpanel" aria-label={TABS.find((t) => t.id === tab)?.label}>
        {tab === "pustakalu" && (
          <ul className="rb-pk__books">
            {books.map((b) => (
              <li key={b.slug}>
                <button type="button" className="rb-pk__book" onClick={() => void openBook(b.slug)}>
                  <BookIcon size={34} aria-hidden="true" />
                  <span className="rb-pk__btitle">{b.title}</span>
                  <span className="rb-pk__bmeta">
                    {b.pages} పేజీలు{b.ocr ? " · స్కాన్ పుస్తకం" : ""}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}

        {tab === "vyasalu" && (
          <ul className="rb-pk__books rb-pk__books--wide">
            {vyasalu.map((v) => (
              <li key={v.slug}>
                <button type="button" className="rb-pk__book" onClick={() => void openVyasam(v.slug)}>
                  <FileIcon size={34} aria-hidden="true" />
                  <span className="rb-pk__btitle">{v.title}</span>
                  <span className="rb-pk__bsum">{v.summary}</span>
                  <span className="rb-pk__bmeta">
                    {[v.author, `${v.sections} విభాగాలు`, minutes(v.chars)].filter(Boolean).join(" · ")}
                  </span>
                </button>
              </li>
            ))}
            {vyasalu.length === 0 && <li className="rb-pk__hint">వ్యాసాలు రాలేదు.</li>}
          </ul>
        )}

        {tab === "rachanalu" && (
          <>
            {writings === null ? (
              <p className="rb-pk__hint" role="status">తెస్తోంది…</p>
            ) : writings.length === 0 ? (
              <div className="rb-pk__empty-box">
                <p>ఇంకా ఏ రచనా ప్రచురించలేదు. మొదటిది మీదే కావచ్చు!</p>
                <button type="button" className="rb-me__btn is-main" onClick={() => pick("pampandi")}>
                  <SendIcon size={18} aria-hidden="true" /> మీ రచన పంపండి
                </button>
              </div>
            ) : (
              <>
                <ul className="rb-pk__books rb-pk__books--wide">
                  {writings.map((w) => (
                    <li key={w.id}>
                      <button type="button" className="rb-pk__book" onClick={() => void openWriting(w.id)}>
                        <PenIcon size={30} aria-hidden="true" />
                        <span className="rb-pk__btitle">{w.title}</span>
                        <span className="rb-pk__bmeta">
                          {[KINDS[w.kind] ?? "రచన", w.author, w.chars ? minutes(w.chars) : "PDF"].filter(Boolean).join(" · ")}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
                <p className="rb-pk__hint">
                  మీరూ రాస్తారా?{" "}
                  <button type="button" className="rb-pk__linkbtn" onClick={() => pick("pampandi")}>
                    మీ రచన పంపండి
                  </button>
                </p>
              </>
            )}
          </>
        )}

        {tab === "pampandi" && <SendWriting />}
      </div>

      <p className="rb-pk__hint">
        ఫాంట్లు, యాప్, సంగీతం: <Link href="/shailimala">శైలిమాల</Link>
      </p>
    </div>
  );
}
