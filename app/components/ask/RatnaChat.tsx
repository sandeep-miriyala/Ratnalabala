"use client";

/* ═══════════════════════════════════════════════════════════════
   అడగండి — ముఖ పేజీ "చాట్" రూపం
   • ఖాళీ ప్రశ్న పెట్టె: టైప్ చేయండి, లేదా 🎤 నొక్కి తెలుగులో మాట్లాడండి
   • జవాబు మన సైట్ నుంచే: పద్యం / కథ / సామెత ఉన్నది ఉన్నట్టే, ఏ పేజీలో ఉందో link తో
   • 🔊 జవాబు వినిపిస్తుంది (browser లో తెలుగు స్వరం ఉంటే)
   • మీ సంభాషణలు ఎడమవైపు, ఈ browser లోనే
   • దొరకకపోతే "మన సైట్‌లో లేదు" అని చెబుతుంది, ఊహించదు
   వెతకడం: lib/ask/core.ts · సమాచారం: /ask-index.json (build సమయంలో) + lib/malas.ts
   Inline styles లేవు — globals.css §ASK (rb-ask-*)
   ═══════════════════════════════════════════════════════════════ */

import Link from "next/link";
import { useCallback, useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { MALA_GROUPS } from "@/lib/malas";
import { KIND_LABEL, prepare, reply, titleFor, type Item, type Prepared } from "@/lib/ask/core";
import { loadChats, newId, saveChats, stamp, type Conversation, type Turn } from "@/lib/ask/store";

const STARTERS = ["ఆకలి గురించి పద్యం", "స్నేహం గురించి కథ", "ఆవు సామెత", "సుమతీ శతకం", "గుణింతం ఎలా నేర్చుకోవాలి?"];

/* ---------- సమాచారం: ఒక్కసారే, అవసరమైనప్పుడు ---------- */
let loading: Promise<Prepared[]> | null = null;
function loadIndex(): Promise<Prepared[]> {
  loading ??= (async () => {
    const malas: Item[] = MALA_GROUPS.flatMap((g) => g.items.map((m) => ({ k: "g" as const, t: m.label, c: g.label, x: m.intro, u: m.path })));
    // పద్యాలమాల (1), మిరా (2): database లో ఉంటాయి, అదే పేజీలు వాడే endpoint నుంచి
    const fromDb = async (poetId: number, c: string, a: string, u: string): Promise<Item[]> => {
      try {
        const res = await fetch(`/api/getpoems?poet_id=${poetId}`);
        const data: unknown = res.ok ? await res.json() : [];
        const rows = Array.isArray(data)
          ? (data as { title?: unknown; content?: unknown }[]).map((p) => [p.title, p.content] as const)
          : Object.entries((data ?? {}) as Record<string, unknown>).filter(([k]) => k !== "error");
        return rows
          .filter((r): r is readonly [string, string] => typeof r[0] === "string" && typeof r[1] === "string")
          .map(([t, x]) => ({ k: "p" as const, t, c, a, x: x.trim(), u }));
      } catch (error) {
        console.error(`[అడగండి] poet_id=${poetId} పద్యాలు రాలేదు:`, error);
        return [];
      }
    };
    try {
      const [res, own, mira] = await Promise.all([
        fetch("/ask-index.json"),
        fromDb(1, "పద్యాలమాల", "శ్రీ మిరియాల వెంకటరత్నం గారు", "/poems"),
        fromDb(2, "మిరా పద్యాలు", "డాక్టర్ శ్రీ మిరియాల రామకృష్ణ గారు", "/mirapoems"),
      ]);
      const data = res.ok ? ((await res.json()) as { items?: Item[] }) : {};
      // database పద్యాలమాల వస్తే, అదే పద్యాల పాత కాపీ (content/chatbot) వదిలేయండి: రెండుసార్లు చూపకూడదు
      const fixed = (data.items ?? []).filter((i) => !(own.length && i.c === "భావరత్నబాల"));
      return prepare([...malas, ...own, ...mira, ...fixed]);
    } catch (error) {
      console.error("[అడగండి] /ask-index.json చదవలేకపోయాం:", error);
      loading = null; // మళ్ళీ ప్రయత్నించవచ్చు
      return prepare(malas);
    }
  })();
  return loading;
}

/* ---------- 🎤 వినడం (browser స్వంత speech recognition) ---------- */
type Recognition = {
  lang: string; interimResults: boolean; continuous: boolean;
  start: () => void; stop: () => void;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onend: (() => void) | null; onerror: ((e: { error?: string }) => void) | null;
};
type RecognitionCtor = new () => Recognition;
function recognition(): RecognitionCtor | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as { SpeechRecognition?: RecognitionCtor; webkitSpeechRecognition?: RecognitionCtor };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}
const MIC_ERRORS: Record<string, string> = {
  "not-allowed": "మైక్ అనుమతి లేదు. browser సెట్టింగ్స్‌లో ఈ సైట్‌కు మైక్ అనుమతించండి, లేదా టైప్ చేయండి.",
  "service-not-allowed": "ఈ browser ఇక్కడ మాట వినడానికి అనుమతించడం లేదు. దయచేసి టైప్ చేయండి.",
  "no-speech": "మాట వినిపించలేదు. మళ్ళీ 🎤 నొక్కి మాట్లాడండి, లేదా టైప్ చేయండి.",
  "audio-capture": "మైక్ కనిపించలేదు. దయచేసి టైప్ చేయండి.",
  network: "మాట వినడానికి ఈ browser కు ఇంటర్నెట్ కావాలి. దయచేసి టైప్ చేయండి.",
  "language-not-supported": "ఈ browser తెలుగు వినలేదు. దయచేసి టైప్ చేయండి.",
};
function useVoice(onText: (t: string) => void, onDone: () => void, onProblem: (m: string) => void) {
  const [supported, setSupported] = useState(false);
  const [listening, setListening] = useState(false);
  const rec = useRef<Recognition | null>(null);
  useEffect(() => {
    queueMicrotask(() => setSupported(recognition() !== null));
    return () => rec.current?.stop();
  }, []);
  const toggle = () => {
    if (listening) { rec.current?.stop(); return; }
    const Ctor = recognition();
    if (!Ctor) return;
    const r = new Ctor();
    r.lang = "te-IN";
    r.interimResults = true;
    r.continuous = false;
    r.onresult = (e) => onText(Array.from(e.results).map((x) => x[0].transcript).join(""));
    r.onend = () => { setListening(false); onDone(); };
    r.onerror = (e) => {
      setListening(false);
      if (e?.error !== "aborted") onProblem(MIC_ERRORS[e?.error ?? ""] ?? "మాట అర్థం కాలేదు. మళ్ళీ ప్రయత్నించండి, లేదా టైప్ చేయండి.");
    };
    rec.current = r;
    setListening(true);
    onProblem("");
    try { r.start(); } catch { setListening(false); onProblem("మైక్ మొదలు కాలేదు. దయచేసి టైప్ చేయండి."); }
  };
  return { supported, listening, toggle };
}

/* ---------- 🔊 వినిపించడం (browser లో తెలుగు స్వరం ఉంటే మాత్రమే) ---------- */
function teluguVoice(): SpeechSynthesisVoice | null {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return null;
  return window.speechSynthesis.getVoices().find((v) => v.lang?.toLowerCase().startsWith("te")) ?? null;
}
function useSpeak() {
  const [can, setCan] = useState(false);
  const [speaking, setSpeaking] = useState<number | null>(null);
  useEffect(() => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    const check = () => setCan(teluguVoice() !== null);
    queueMicrotask(check);
    window.speechSynthesis.addEventListener?.("voiceschanged", check);
    return () => {
      window.speechSynthesis.removeEventListener?.("voiceschanged", check);
      window.speechSynthesis.cancel();
    };
  }, []);
  const speak = (n: number, text: string) => {
    const synth = window.speechSynthesis;
    if (speaking === n) { synth.cancel(); setSpeaking(null); return; }
    synth.cancel();
    const u = new SpeechSynthesisUtterance(text);
    const v = teluguVoice();
    if (v) u.voice = v;
    u.lang = "te-IN";
    u.rate = 0.9;
    u.onend = () => setSpeaking(null);
    u.onerror = () => setSpeaking(null);
    setSpeaking(n);
    synth.speak(u);
  };
  return { can, speaking, speak };
}

const when = (t: number) => new Date(t).toLocaleString("te-IN", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

function Card({ item, main }: { item: Item; main: boolean }) {
  return (
    <div className={main ? "rb-ask-item is-main" : "rb-ask-item"}>
      <p className="rb-ask-item__meta">
        <span className="rb-ask-chip">{KIND_LABEL[item.k]}</span> {item.c}
        {item.a ? ` · ${item.a}` : ""}
      </p>
      {item.k !== "m" && <h3 className="rb-ask-item__title">{item.t}</h3>}
      {/* సామెతకు పేరు, పాఠం ఒకటే: "ఇంకా" లో కూడా సామెత కనిపించాలి */}
      {(main || item.k === "m") && <p className={item.k === "p" ? "rb-ask-item__text is-verse" : "rb-ask-item__text"}>{item.x}</p>}
      {main && item.n && <p className="rb-ask-item__moral"><strong>నీతి:</strong> {item.n}</p>}
      <Link href={item.u} className="rb-ask-item__link">
        {item.k === "g" ? `${item.t} తెరవండి` : `${item.c} పేజీకి వెళ్ళండి`}
      </Link>
    </div>
  );
}

function Answer({ turn, n, speech }: { turn: Turn; n: number; speech: ReturnType<typeof useSpeak> }) {
  const r = turn.reply;
  if (r.kind === "none" || !r.best) {
    return (
      <div className="rb-ask-a is-none">
        <p><strong>ఇది మన సైట్‌లో దొరకలేదు.</strong> నేను రత్నాలబాల లోని పద్యాలు, కథలు, సామెతలు, మాలల నుంచి మాత్రమే చెబుతాను, ఊహించి చెప్పను.</p>
        {r.related.length > 0 && (
          <>
            <p>దగ్గరి మాలలు:</p>
            <ul className="rb-ask-related">
              {r.related.map((m) => <li key={m.u}><Link href={m.u}>{m.t}</Link></li>)}
            </ul>
          </>
        )}
        <p className="rb-ask-meta">వేరే మాటలతో అడగండి, లేదా పైన మెనూ నుంచి మాల ఎంచుకోండి.</p>
      </div>
    );
  }
  const best = r.best;
  const spoken = [best.k === "m" ? "" : best.t, best.x, best.n ? `నీతి: ${best.n}` : ""].filter(Boolean).join(". ");
  return (
    <div className="rb-ask-a">
      {r.otherKind && <p className="rb-ask-note">అడిగిన {KIND_LABEL[r.otherKind]} దొరకలేదు. ఈ మాటలు ఉన్నవి ఇవి:</p>}
      {r.kind === "partial" && <p className="rb-ask-note">మీ మాటలన్నీ ఒకే చోట లేవు. దగ్గరగా ఉన్నది ఇది:</p>}
      <Card item={best} main />
      {speech.can && (
        <button type="button" className="rb-ask-btn" onClick={() => speech.speak(n, spoken)} aria-pressed={speech.speaking === n}>
          {speech.speaking === n ? "⏹ ఆపండి" : "🔊 వినండి"}
        </button>
      )}
      {r.more.length > 0 && (
        <>
          <p className="rb-ask-more-title">ఇంకా:</p>
          <div className="rb-ask-more">{r.more.map((m) => <Card key={`${m.c}${m.t}`} item={m} main={false} />)}</div>
        </>
      )}
      <p className="rb-ask-meta">రత్నాలబాల నుంచి, ఉన్నది ఉన్నట్టే.</p>
    </div>
  );
}

export default function RatnaChat() {
  const [chats, setChats] = useState<Conversation[]>([]);
  const [current, setCurrent] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");
  const [live, setLive] = useState("");
  const [remembers, setRemembers] = useState(true);
  const input = useRef<HTMLTextAreaElement>(null);
  const end = useRef<HTMLDivElement>(null);
  const follow = useRef(false);
  const voice = useVoice(setQ, () => input.current?.focus(), setNote);
  const speech = useSpeak();

  useEffect(() => {
    // సంభాషణలు ఈ browser లోనే ఉంటాయి, అందుకే పేజీ వచ్చాకే చదవగలం
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setChats(loadChats());
  }, []);

  const chat = chats.find((c) => c.id === current) ?? null;
  const landing = !chat?.turns.length;

  useEffect(() => {
    if (follow.current) end.current?.scrollIntoView({ block: "end" });
  }, [chat?.turns.length, current]);

  const store = useCallback((next: Conversation[]) => {
    setChats(next);
    setRemembers(saveChats(next));
  }, []);

  async function ask(question: string) {
    const text = question.trim();
    if (!text || busy) return;
    follow.current = true;
    setBusy(true);
    setQ("");
    setNote("");
    const ix = await loadIndex();
    const r = reply(ix, text);
    const turn: Turn = { q: text, reply: r, at: stamp() };
    const id = chat?.id ?? newId();
    const base = chat ?? { id, title: titleFor(text), at: stamp(), turns: [] };
    const conv: Conversation = { ...base, at: stamp(), turns: [...base.turns, turn] };
    store([conv, ...chats.filter((c) => c.id !== id)]);
    setCurrent(id);
    setLive(r.kind === "none" ? "మన సైట్‌లో దొరకలేదు." : "జవాబు వచ్చింది.");
    setBusy(false);
    input.current?.focus();
  }

  function submit(e: FormEvent) {
    e.preventDefault();
    void ask(q);
  }
  function keys(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      void ask(q);
    }
  }
  function open(id: string | null) {
    follow.current = false;
    setCurrent(id);
  }
  function remove(id: string) {
    store(chats.filter((c) => c.id !== id));
    if (current === id) open(null);
  }

  const form = (
    <form className={landing ? "rb-ask-form is-big" : "rb-ask-form"} onSubmit={submit}>
      <label htmlFor="rb-ask-q" className="rb-sr-only">మీ ప్రశ్న</label>
      <textarea
        id="rb-ask-q" ref={input} lang="te" rows={landing ? 3 : 2} value={q} maxLength={300}
        onChange={(e) => setQ(e.target.value)} onKeyDown={keys} onFocus={() => void loadIndex()}
        placeholder={voice.listening ? "వింటున్నాను… మాట్లాడండి" : "ఏదైనా అడగండి: పద్యం, కథ, సామెత, మాల…"}
        aria-describedby="rb-ask-help"
      />
      <div className="rb-ask-form__tools">
        {voice.supported && (
          <button
            type="button" className={voice.listening ? "rb-ask-mic is-on" : "rb-ask-mic"} onClick={voice.toggle}
            aria-pressed={voice.listening} aria-label={voice.listening ? "వినడం ఆపండి" : "మాట్లాడి అడగండి"}
          >
            {voice.listening ? "⏹" : "🎤"}
          </button>
        )}
        <button type="submit" className="rb-ask-send" disabled={busy || !q.trim()}>{busy ? "వెతుకుతున్నాను…" : "అడగండి"}</button>
      </div>
    </form>
  );

  const help = (
    <>
      {note && <p className="rb-ask-voice-note" role="alert">{note}</p>}
      <p id="rb-ask-help" className="rb-ask-help">Enter నొక్కితే అడుగుతుంది · Shift + Enter కొత్త వరుస · మీ ప్రశ్నలు ఈ browser దాటి వెళ్ళవు</p>
    </>
  );

  const limits = (
    <details className="rb-ask-limits">
      <summary>నేను ఏమి చెయ్యగలను, ఏమి చెయ్యలేను</summary>
      <ul>
        <li><strong>చెయ్యగలను:</strong> రత్నాలబాల లోని పద్యాలమాల, మిరా పద్యాలు, శతకాల పద్యాలు, కథామాల కథలు, సామెతలు, మాలల నుంచి వెతికి, ఉన్నది ఉన్నట్టే చూపిస్తాను, ఏ పేజీలో ఉందో చెబుతాను.</li>
        <li><strong>చెయ్యలేను:</strong> సైట్‌లో లేనివి చెప్పను, కొత్త పద్యాలు రాయను, ఊహించను. మిరా పద్యాలు, పద్యాలమాల database నుంచి వస్తాయి: అది అందుబాటులో లేనప్పుడు అవి దొరకవు.</li>
        <li><strong>మాటల పోలిక:</strong> మీ మాటలు పద్యంలో / కథలో ఉంటేనే దొరుకుతాయి. అర్థం ద్వారా వెతకాలంటే భావాలమాల వాడండి.</li>
        <li><strong>మీ గోప్యత:</strong> ప్రశ్నలు, సంభాషణలు ఈ browser లోనే. 🎤 వాడితే మాటను browser తన సేవతో అక్షరాలుగా మారుస్తుంది.</li>
      </ul>
    </details>
  );

  return (
    <section className={landing ? "rb-ask is-landing" : "rb-ask"} aria-labelledby="rb-ask-title" lang="te">
      {(!landing || chats.length > 0) && (
        <aside className="rb-ask-side" aria-labelledby="rb-ask-side-title">
          <button type="button" className="rb-ask-new" onClick={() => { open(null); setQ(""); input.current?.focus(); }}>+ కొత్త ప్రశ్న</button>
          <h2 id="rb-ask-side-title" className="rb-ask-side__title">మీ సంభాషణలు</h2>
          {chats.length ? (
            <ul className="rb-ask-list">
              {chats.map((c) => (
                <li key={c.id} className={c.id === current ? "is-on" : undefined}>
                  <button type="button" className="rb-ask-open" onClick={() => open(c.id)} aria-current={c.id === current ? "true" : undefined}>
                    <span className="rb-ask-open__title">{c.title}</span>
                    <span className="rb-ask-open__when">{when(c.at)}</span>
                  </button>
                  <button type="button" className="rb-ask-del" onClick={() => remove(c.id)} aria-label={`తొలగించండి: ${c.title}`}>×</button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="rb-ask-side__empty">మీ ప్రశ్నలు ఇక్కడ కనిపిస్తాయి.</p>
          )}
          <p className="rb-ask-side__foot">{remembers ? "ఈ browser లోనే దాచాం. ఎక్కడికీ పంపము." : "ఈ browser సంభాషణలు దాచడం లేదు (private window)."}</p>
          {chats.length > 0 && <button type="button" className="rb-ask-clear" onClick={() => { store([]); open(null); }}>అన్నీ తొలగించండి</button>}
        </aside>
      )}

      <div className="rb-ask-main">
        {landing ? (
          <>
            <div className="rb-ask-hello">
              {/* ఈ సైట్ ఏమిటో మొదటి చూపులోనే */}
              <p className="rb-ask-brand">
                <strong>రత్నాలబాల – జ్ఞానమాల</strong> · ఉచిత తెలుగు సాహిత్య వేదిక
              </p>
              <ul className="rb-ask-facts" aria-label="ఇక్కడ ఉన్నవి">
                <li>📖 1,280+ పద్యాలు</li>
                <li>📚 130 కథలు</li>
                <li>🔤 అక్షరాలు, వ్యాకరణం</li>
                <li>🌅 పంచాంగం</li>
                <li>🎧 వినండి</li>
              </ul>
              <h1 id="rb-ask-title">ఏమి తెలుసుకోవాలనుకుంటున్నారు?</h1>
              <p>పద్యం, కథ, సామెత, ఏ మాల అయినా అడగండి. జవాబు రత్నాలబాల నుంచే, ఉన్నది ఉన్నట్టే. లేదా పైన మెనూ నుంచి ఎంచుకోండి.</p>
            </div>
            {form}
            {help}
            <div className="rb-ask-starters">
              {STARTERS.map((s) => <button key={s} type="button" className="rb-ask-starter" onClick={() => void ask(s)} disabled={busy}>{s}</button>)}
            </div>
            {limits}
          </>
        ) : (
          <>
            <h1 id="rb-ask-title" className="rb-ask-title">అడగండి</h1>
            {limits}
            <div className="rb-ask-log" role="log" aria-label="సంభాషణ" aria-live="off">
              {chat?.turns.map((t, i) => (
                <div className="rb-ask-turn" key={`${t.at}${i}`}>
                  <p className="rb-ask-q"><span className="rb-sr-only">మీ ప్రశ్న: </span>{t.q}</p>
                  <Answer turn={t} n={i} speech={speech} />
                </div>
              ))}
              <div ref={end} className="rb-ask-end" />
            </div>
            {form}
            {help}
          </>
        )}
        <p className="rb-sr-only" role="status" aria-live="polite">{live}</p>
      </div>
    </section>
  );
}
