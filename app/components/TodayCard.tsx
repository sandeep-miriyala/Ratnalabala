"use client";

// ─────────────────────────────────────────────────────────────────────────────
// ముఖ పేజీ "ఈ రోజు తెలుగు నేర్చుకుందాం" — ఒక చిన్న పాఠం, వరుస జాబితాగా:
//   తేదీ · పాఠం సమయం · ఈ రోజు నేర్చుకున్న సమయం · పూర్తి అయినవి (✓)
//   1 అక్షరం 2 పదం (+ఇలాంటి పదాలు) 3 గుణింతం 4 పంచాంగం 5 గీత 6 సంధి 7 సమాసం 8 సామెత 9 కథ 10 పద్యం
//   ప్రతి వరుస నొక్కితే వివరం తెరుచుకుంటుంది; "నేర్చుకున్నాను" ✓ ఈ పరికరంలో గుర్తుంటుంది.
// Data: TanStack Query (lib/todayLearning.ts — రోజుకు ఒక్కసారే తెస్తుంది).
// పోస్టర్ (WhatsApp): lib/today.ts — ఫాంట్ రోజుకొకటి (10 ప్రసిద్ధ ఫాంట్లు).
// Styles: globals.css §25 (rb-lesson-*). Icons: YuktAI.
// ─────────────────────────────────────────────────────────────────────────────
import { useEffect, useMemo, useState, type ReactNode } from "react";
import Link from "next/link";
import { QueryClient, QueryClientProvider, useQuery } from "@tanstack/react-query";
import { ShareIcon, DownloadIcon, CheckIcon, ChevronRightIcon } from "@yuktishaalaa/yuktai/icons";
import { MONTH_TE } from "@/lib/panchangam/engine";
import { monthDays, type CalDay } from "@/lib/panchangam/festivals";
import { savedLocation } from "@/lib/tithulu/tithulu";
import { dayNumber, pickForDay, drawTodayPosters, sharePoster, downloadAll, posterFontFor, type TodayPoster } from "@/lib/today";
import { loadLearning, type Learning } from "@/lib/todayLearning";
import { wordPicture, vachakamPicture } from "@/lib/letterWords";
import { learnSecondsToday, teluguDuration, doneToday, setDoneToday } from "@/lib/learnTime";

type Poem = { title: string; content: string };
const SITE = "ratnalabala.vercel.app";
const LESSON_MINUTES = 5;

// ఈ భాగానికి మాత్రమే TanStack Query (ముఖ పేజీలో వేరే చోట అవసరం లేదు)
const queryClient = new QueryClient({ defaultOptions: { queries: { retry: 1, refetchOnWindowFocus: false } } });

export default function TodayCard(props: { poems: Poem[]; poemsLoading?: boolean }) {
  return (
    <QueryClientProvider client={queryClient}>
      <Lesson {...props} />
    </QueryClientProvider>
  );
}

type Row = { id: string; n: number; label: string; short: ReactNode; more?: ReactNode; href: string; mala: string };

function Lesson({ poems, poemsLoading = false }: { poems: Poem[]; poemsLoading?: boolean }) {
  // తేదీ పరికరంలోనే (prerender లో కాదు)
  const [now, setNow] = useState<Date | null>(null);
  const [today, setToday] = useState<CalDay | null>(null);
  const [city, setCity] = useState("హైదరాబాద్");
  const [done, setDone] = useState<string[]>([]);
  const [busy, setBusy] = useState<"share" | "save" | null>(null);
  const [msg, setMsg] = useState<string | null>(null);

  useEffect(() => {
    const d = new Date();
    setNow(d);
    const loc = savedLocation();
    if (loc?.city) setCity(loc.city);
    setToday(monthDays(d.getFullYear(), d.getMonth(), loc?.lat, loc?.lng)[d.getDate() - 1] ?? null);
    setDone(doneToday());
  }, []);

  const day = now ? dayNumber(now) : 0;
  const learning = useQuery({
    queryKey: ["today-learning", day],
    queryFn: () => loadLearning(day),
    enabled: !!now,
    staleTime: Infinity,
  });
  // ఈ రోజు నేర్చుకున్న సమయం: ప్రతి 30 సెకన్లకు తాజా
  const seconds = useQuery({
    queryKey: ["learn-seconds", day],
    queryFn: () => learnSecondsToday(),
    enabled: !!now,
    refetchInterval: 30_000,
  });
  const poem = useMemo(() => (now ? pickForDay(poems, day) : undefined), [poems, day, now]);

  if (!now || !today) return null;
  const p = today.p;
  const weekday = p.vara;
  const dateLine = `${now.getDate()} ${MONTH_TE[now.getMonth()]} ${now.getFullYear()}, ${weekday}`;
  const festival = today.marks.map((m) => m.name).join(" · ") || undefined;
  const font = posterFontFor(day);
  const L = learning.data;

  const toggle = (id: string) => {
    const next = done.includes(id) ? done.filter((x) => x !== id) : [...done, id];
    setDone(next);
    setDoneToday(next);
  };

  // వరుస (పోస్టర్‌లోనూ ఇదే): అక్షరం → అంకె → గుణింతం → పదం → సామెత → కథ → పద్యం → గీత → సంధి → సమాసం → పంచాంగం
  const ORDER = ["letter", "number", "guninta", "word", "sameta", "story", "poem", "gita", "sandhi", "samasa", "panchang"];
  const rows: Row[] = L
    ? [
        {
          id: "letter", n: 1, label: "అక్షరం", href: "/aksharamala", mala: "అక్షరమాల",
          short: (
            <>
              {L.letter.picture && <img src={L.letter.picture.thumb} alt="" className="rb-lesson__thumb" width={36} height={48} loading="lazy" />}
              <b className="rb-lesson__big">{L.letter.letter}</b> {L.letter.kind}
              {L.letter.picture && <> · బొమ్మ: {L.letter.picture.word}</>}
            </>
          ),
          more: (
            <>
              {L.letter.picture && (
                <img src={L.letter.picture.thumb} alt={`${L.letter.letter} — ${L.letter.picture.word} (పాత తెలుగు వాచకం బొమ్మ)`} className="rb-lesson__pic" width={263} height={360} loading="lazy" />
              )}
              {L.letter.note && <p>{L.letter.note}</p>}
            </>
          ),
        },
        {
          id: "number", n: 2, label: "అంకె", href: "/aksharamala", mala: "అక్షరమాల",
          short: <><b className="rb-lesson__big">{L.number.te}</b> · {L.number.n} · <b>{L.number.word}</b></>,
        },
        {
          id: "word", n: 2, label: "పదం", href: "/padalamala", mala: "పదాల మాల",
          short: <><b className="rb-lesson__big">{L.word}</b>{L.wordParts.length > 1 ? <> · {L.wordParts.join(" + ")}</> : null}{L.related.length ? <> · ఇంకా: {L.related.slice(0, 2).join(", ")} …</> : null}</>,
          more: L.related.length ? (
            <>
              <p>&ldquo;{L.letter.letter}&rdquo; {L.letter.note && /మధ్యలో|లేవు/.test(L.letter.note) ? "ఉన్న" : "తో"} ఇంకొన్ని పదాలు:</p>
              <ul className="rb-lesson-words" lang="te">
                {L.related.map((w) => (
                  <li key={w}>
                    {/* కార్టూన్ ఉంటే (public/words/<పదం>.webp) పైన బొమ్మ; లేకపోతే పదం మాత్రమే */}
                    <img
                      src={wordPicture(w)} alt="" width={64} height={64} loading="lazy"
                      onError={(e) => {
                        // కార్టూన్ లేకపోతే పాత వాచకం బొమ్మ (అరటి …), అదీ లేకపోతే తీసేస్తాం
                        const v = vachakamPicture(w);
                        const im = e.currentTarget;
                        if (v && !im.dataset.v) { im.dataset.v = "1"; im.src = v.thumb; } else im.remove();
                      }}
                    />
                    {w}
                  </li>
                ))}
              </ul>
            </>
          ) : undefined,
        },
        {
          id: "guninta", n: 3, label: "గుణింతం", href: "/guninta", mala: "గుణింతాల మాల",
          short: <><b className="rb-lesson__big">{L.guninta.base}</b> గుణింతం: {L.guninta.forms.slice(0, 4).join(" ")} …</>,
          more: <ol className="rb-lesson-gun" aria-label={`${L.guninta.base} గుణింతం`}>{L.guninta.forms.map((f) => <li key={f}>{f}</li>)}</ol>,
        },
        {
          id: "panchang", n: 4, label: "పంచాంగం", href: "/panchangam", mala: "పూర్తి పంచాంగం",
          short: <><b>{p.pakshaFull} {p.tithi}</b> · {p.nak} నక్షత్రం{festival ? <> · <b className="rb-lesson__fest">{festival}</b></> : null}</>,
          more: (
            <p>
              {p.tithiEnd} · శ్రీ {p.samvatsara} · {p.masa} మాసం · సూర్యోదయం {p.sunrise} · సూర్యాస్తమయం {p.sunset} ·{" "}
              <span className="rb-lesson__bad">రాహుకాలం {p.rahuKaal}</span> · {city}
            </p>
          ),
        },
        ...(L.gita
          ? [{
              id: "gita", n: 5, label: "గీత", href: "/geeta", mala: "గీతామాల",
              short: <>{L.gita.ref}</>,
              more: <>{L.gita.speaker && <p><b>{L.gita.speaker}</b></p>}<p className="rb-lesson__verse">{L.gita.sloka}</p>{L.gita.meaning && <p>భావం: {L.gita.meaning}</p>}</>,
            }]
          : []),
        {
          id: "sandhi", n: 6, label: "సంధి", href: "/sandhi", mala: "సంధి మాల",
          short: <>{L.sandhi.before} = <b>{L.sandhi.after}</b> ({L.sandhi.name})</>,
          more: <>{L.sandhi.meaning && <p>అర్థం: {L.sandhi.after} = {L.sandhi.meaning}</p>}<p>{L.sandhi.category}: {L.sandhi.rule}</p></>,
        },
        {
          id: "samasa", n: 7, label: "సమాసం", href: "/samasa", mala: "సమాస మాల",
          short: <><b>{L.samasa.samasa}</b> — {L.samasa.vigraha}</>,
          more: <p><b>{L.samasa.name}</b>{L.samasa.definition ? `: ${L.samasa.definition}` : ""}</p>,
        },
        ...(L.sameta ? [{ id: "sameta", n: 8, label: "సామెత", href: "/sametalu", mala: "సామెతల మాల", short: <b>{L.sameta.text}</b>, more: <p>అర్థం: {L.sameta.meaning}</p> }] : []),
        ...(L.story
          ? [{
              id: "story", n: 9, label: "కథ", href: "/kathamala", mala: "కథామాల",
              short: <><b>{L.story.title}</b>{L.story.moral ? <> · నీతి: {L.story.moral}</> : null}</>,
              more: <p>{L.story.text}</p>,
            }]
          : []),
        poem
          ? {
              id: "poem", n: 10, label: "పద్యం", href: "/poems", mala: "పద్యాలమాల",
              short: <b>{poem.title}</b>,
              more: <><p className="rb-lesson__verse">{poem.content}</p><p>— మిరియాల వెంకటరత్నం</p></>,
            }
          : { id: "poem", n: 10, label: "పద్యం", href: "/poems", mala: "పద్యాలమాల", short: <>{poemsLoading ? "లోడ్ అవుతోంది…" : "పద్యాలమాలలో చదవండి"}</> },
      ]
        .sort((a, b) => ORDER.indexOf(a.id) - ORDER.indexOf(b.id))
        .map((r, i) => ({ ...r, n: i + 1 }))
    : [];
  const doneCount = rows.filter((r) => done.includes(r.id)).length;

  const poster = (l: Learning): TodayPoster => ({
    font,
    dateLine,
    panchangLines: [
      `శ్రీ ${p.samvatsara} నామ సంవత్సరం · ${p.masa} మాసం · ${p.paksha}`,
      `తిథి: ${p.tithi} ${p.tithiEnd} · నక్షత్రం: ${p.nak}`,
      `సూర్యోదయం ${p.sunrise} · సూర్యాస్తమయం ${p.sunset}`,
      `రాహుకాలం ${p.rahuKaal.replace(/(^|[\s–-])ఉ(?=\s)/g, "$1ఉదయం").replace(/(^|[\s–-])మ(?=\s)/g, "$1మధ్యాహ్నం").replace(/(^|[\s–-])సా(?=\s)/g, "$1సాయంత్రం")}`,
    ],
    festival,
    city,
    learning: l,
    poem: poem ? { title: poem.title, text: poem.content } : undefined,
    site: SITE,
  });
  const shareText = `ఈ రోజు తెలుగు నేర్చుకుందాం · ${dateLine}\nఅక్షరం, గుణింతం, పదం, సంధి, సమాసం, సామెత, గీత, కథ, పద్యం, పంచాంగం — రత్నాలబాల\nhttps://${SITE}`;
  const stamp = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
  const fileName = (i: number) => `telugu-today-${stamp}-${i + 1}.png`;

  const run = async (kind: "share" | "save") => {
    if (!L) return;
    setBusy(kind);
    setMsg(null);
    try {
      const blobs = await drawTodayPosters(poster(L));
      if (!blobs.length) throw new Error("canvas");
      if (kind === "save") {
        downloadAll(blobs, fileName);
        setMsg(`${blobs.length} పేజీల పోస్టర్ డౌన్‌లోడ్ అయింది.`);
      } else {
        const r = await sharePoster(blobs, shareText, fileName);
        setMsg(r === "shared" ? "పంపారు. ధన్యవాదాలు!" : r === "downloaded" ? "పోస్టర్ పేజీలు డౌన్‌లోడ్ అయ్యాయి. WhatsApp లో వాటిని జత చేయండి." : null);
      }
    } catch {
      setMsg("పోస్టర్ తయారు కాలేదు. మళ్ళీ ప్రయత్నించండి.");
    } finally {
      setBusy(null);
    }
  };

  return (
    <section className="rb-container rb-lesson rb-section" aria-labelledby="today-h">
      <div className="rb-lesson__card">
        {/* ── తేదీ, సమయం, పురోగతి ── */}
        <header className="rb-lesson__head">
          <h2 id="today-h" className="rb-lesson__title">ఈ రోజు తెలుగు నేర్చుకుందాం</h2>
          <ul className="rb-lesson__meta">
            <li>📅 {dateLine}</li>
            <li>⏱ పాఠం సుమారు {LESSON_MINUTES} నిమిషాలు</li>
            <li>📖 ఈ రోజు మీరు నేర్చుకున్నది: <b>{teluguDuration(seconds.data ?? 0)}</b></li>
          </ul>
          {rows.length > 0 && (
            <div className="rb-lesson__progress">
              <span>{rows.length} లో <b>{doneCount}</b> పూర్తి</span>
              <progress max={rows.length} value={doneCount} aria-label="ఈ రోజు పాఠం పురోగతి" />
            </div>
          )}
        </header>


        {/* ── పాఠం: వరుసగా ── */}
        {learning.isPending ? (
          // TanStack Query లోడ్ అవుతున్నప్పుడు: పాఠం వరుసల ఆకారంలో మెరిసే ఖాళీ పట్టీలు
          <ol className="rb-lesson__list" aria-busy="true" aria-label="ఈ రోజు పాఠం సిద్ధమవుతోంది">
            {["అక్షరం", "పదం", "గుణింతం", "పంచాంగం", "గీత", "సంధి", "సమాసం", "సామెత", "కథ", "పద్యం"].map((l, i) => (
              <li key={l} className="rb-lesson-skel">
                <span className="rb-lesson-row__n" aria-hidden="true">{i + 1}</span>
                <span className="rb-lesson-row__label">{l}</span>
                <span className="rb-skel" aria-hidden="true" />
              </li>
            ))}
          </ol>
        ) : learning.isError ? (
          <p className="rb-lesson__wait" role="alert">పాఠం రాలేదు. పేజీని మళ్ళీ తెరవండి.</p>
        ) : (
          <ol className="rb-lesson__list">
            {rows.map((r) => {
              const isDone = done.includes(r.id);
              return (
                <li key={r.id} className={`rb-lesson-row${isDone ? " is-done" : ""}`}>
                  <details>
                    <summary>
                      <span className="rb-lesson-row__n" aria-hidden="true">{isDone ? <CheckIcon size={16} /> : r.n}</span>
                      <span className="rb-lesson-row__label">{r.label}</span>
                      <span className="rb-lesson-row__short" lang="te">{r.short}</span>
                      <ChevronRightIcon size={18} className="rb-lesson-row__chev" aria-hidden="true" />
                    </summary>
                    <div className="rb-lesson-row__more">
                      {r.more}
                      <div className="rb-lesson-row__actions">
                        <button type="button" className="rb-lesson-done" aria-pressed={isDone} onClick={() => toggle(r.id)}>
                          <CheckIcon size={16} aria-hidden="true" /> {isDone ? "నేర్చుకున్నాను" : "నేర్చుకున్నాను అని గుర్తించు"}
                        </button>
                        <Link href={r.href} className="rb-lesson__link">{r.mala} →</Link>
                      </div>
                    </div>
                  </details>
                </li>
              );
            })}
          </ol>
        )}

        {/* ── పంపండి ── */}
        <footer className="rb-lesson__foot">
          <button type="button" className="rb-today-btn rb-today-btn--wa" onClick={() => run("share")} disabled={!!busy || !L}>
            <ShareIcon size={20} aria-hidden="true" /> {busy === "share" ? "తయారవుతోంది…" : "పోస్టర్ WhatsApp లో పంపండి"}
          </button>
          <button type="button" className="rb-today-btn" onClick={() => run("save")} disabled={!!busy || !L}>
            <DownloadIcon size={20} aria-hidden="true" /> డౌన్‌లోడ్
          </button>
          <span className="rb-lesson__font">పోస్టర్ ఫాంట్: {font.label} (రోజుకొక ఫాంట్)</span>
        </footer>
        {msg && <p className="rb-today__msg" role="status">{msg}</p>}
      </div>
    </section>
  );
}
