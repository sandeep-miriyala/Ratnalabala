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
import { ShareIcon, DownloadIcon, CheckIcon, ChevronRightIcon, MovieIcon } from "@yuktishaalaa/yuktai/icons";
import { MONTH_TE } from "@/lib/panchangam/engine";
import { monthDays, type CalDay } from "@/lib/panchangam/festivals";
import { savedLocation } from "@/lib/tithulu/tithulu";
import { dayNumber, pickForDay, drawTodayPosters, sharePoster, downloadAll, posterFontFor, lessonStartDay, setLessonStartDay, type TodayPoster } from "@/lib/today";
import { loadLearning, type Learning } from "@/lib/todayLearning";
import { wordPicture, vachakamPicture } from "@/lib/letterWords";
import { learnSecondsToday, teluguDuration, doneToday, setDoneToday } from "@/lib/learnTime";

type Poem = { title: string; content: string };
const SITE = "ratnalabala.vercel.app";
const LESSON_MINUTES = 5;

// ఈ భాగానికి మాత్రమే TanStack Query (ముఖ పేజీలో వేరే చోట అవసరం లేదు)
const queryClient = new QueryClient({ defaultOptions: { queries: { retry: 1, refetchOnWindowFocus: false } } });

/** ముంగిలిలో మొదట కనిపించే పాఠం భాగాలు */
const FIRST_ROWS = 5;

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
  const [busy, setBusy] = useState<"share" | "save" | "video" | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  /** ఈ పరికరంలో పాఠం ౧ రోజు (మొదటిసారి తెరిచిన రోజు, లేదా పాఠకుడు ఎంచుకున్నది) */
  const [start, setStart] = useState<number | null>(null);
  /** పోస్టర్ అంకెలు: తెలుగు (౧౨౩, కింద ౦=0 వరుస) లేదా English — పాఠకుడి ఎంపిక, ఈ పరికరంలో గుర్తుంటుంది */
  const [digits, setDigits] = useState<"te" | "en">("te");
  // ముంగిలి సరళంగా: మొదటి 5 భాగాలే; మిగతావి "ఇంకా చూడండి" నొక్కితే
  const [showAll, setShowAll] = useState(false);

  useEffect(() => {
    const d = new Date();
    setNow(d);
    const loc = savedLocation();
    if (loc?.city) setCity(loc.city);
    setToday(monthDays(d.getFullYear(), d.getMonth(), loc?.lat, loc?.lng)[d.getDate() - 1] ?? null);
    setDone(doneToday());
    setStart(lessonStartDay());
    try {
      if (localStorage.getItem("rb-poster-digits") === "en") setDigits("en");
    } catch {
      /* private mode */
    }
  }, []);
  const chooseDigits = (d: "te" | "en") => {
    setDigits(d);
    try {
      localStorage.setItem("rb-poster-digits", d);
    } catch {
      /* private mode */
    }
  };

  const day = now ? dayNumber(now) : 0;
  const learning = useQuery({
    queryKey: ["today-learning", day, start],
    queryFn: () => loadLearning(day),
    enabled: !!now && start !== null,
    staleTime: Infinity,
  });
  // ఈ రోజు నేర్చుకున్న సమయం: ప్రతి 30 సెకన్లకు తాజా
  const seconds = useQuery({
    queryKey: ["learn-seconds", day],
    queryFn: () => learnSecondsToday(),
    enabled: !!now,
    refetchInterval: 30_000,
  });
  // eslint-disable-next-line react-hooks/exhaustive-deps -- start మారితే పద్యం కూడా మారాలి
  const poem = useMemo(() => (now ? pickForDay(poems, day) : undefined), [poems, day, now, start]);

  if (!now || !today || start === null) return null;
  const p = today.p;
  const weekday = p.vara;
  const dateLine = `${now.getDate()} ${MONTH_TE[now.getMonth()]} ${now.getFullYear()}, ${weekday}`;
  const festival = today.marks.map((m) => m.name).join(" · ") || undefined;
  const font = posterFontFor(day);
  const L = learning.data;

  // పాఠం ప్రణాళిక: ఈ రోజు ఎన్నో పాఠం, ఏ రోజు నుంచి
  const lessonNo = day - start + 1;
  const sd = new Date(start * 86_400_000);
  const sY = sd.getUTCFullYear();
  const sM = sd.getUTCMonth();
  const sD = sd.getUTCDate();
  const startLabel = `${sD} ${MONTH_TE[sM]} ${sY}`;
  const changeStart = (d: number) => {
    setStart(setLessonStartDay(d));
    setMsg(null);
  };
  /** తెలుగు తేదీ ఎంపిక (తేదీ · నెల · సంవత్సరం): నెలలో లేని తేదీ, ఈ రోజు తర్వాతి తేదీ రాకుండా సర్దుతాం */
  const pickDate = (y: number, m: number, d: number) => {
    const last = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
    changeStart(Math.floor(Date.UTC(y, m, Math.min(d, last)) / 86_400_000));
  };
  const thisYear = now.getFullYear();
  const YEARS = [thisYear - 2, thisYear - 1, thisYear];
  const daysIn = new Date(Date.UTC(sY, sM + 1, 0)).getUTCDate();

  const toggle = (id: string) => {
    const next = done.includes(id) ? done.filter((x) => x !== id) : [...done, id];
    setDone(next);
    setDoneToday(next);
  };

  // వరుస (పోస్టర్‌లోనూ ఇదే): అక్షరం → అంకె → గుణింతం → పదం → సామెత → కథ → పద్యం → గీత → సంధి → సమాసం → పంచాంగం → తిథి → నక్షత్రం → వారం → సంవత్సరం → మాసం → ఋతువు → ఆయనం
  const ORDER = ["letter", "number", "guninta", "word", "sameta", "story", "poem", "gita", "sandhi", "samasa", "panchang", "tithi", "nakshatra", "vara", "samvatsara", "masa", "ritu", "ayana"];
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
          short: <>సూర్యోదయం <b>{p.sunrise}</b> · సూర్యాస్తమయం <b>{p.sunset}</b>{festival ? <> · <b className="rb-lesson__fest">{festival}</b></> : null}</>,
          more: (
            <p>
              {p.tithiEnd} · శ్రీ {p.samvatsara} · {p.masa} మాసం · సూర్యోదయం {p.sunrise} · సూర్యాస్తమయం {p.sunset} ·{" "}
              <span className="rb-lesson__bad">రాహుకాలం {p.rahuKaal}</span> · {city}
            </p>
          ),
        },
        // పంచాంగం భాగాలు ఒక్కొక్కటిగా (పోస్టర్ 12–18 లాగే)
        ...([
          ["tithi", "తిథి", <><b>{p.tithi}</b> · {p.paksha} · {p.tithiEnd}</>],
          ["nakshatra", "నక్షత్రం", <><b>{p.nak}</b> · {p.nakEnd}</>],
          ["vara", "వారం", <><b>{p.vara}</b></>],
          ["samvatsara", "సంవత్సరం", <><b>శ్రీ {p.samvatsara}</b> నామ సంవత్సరం</>],
          ["masa", "మాసం", <><b>{p.masa}</b> మాసం</>],
          ["ritu", "ఋతువు", <><b>{p.ritu}</b> ఋతువు</>],
          ["ayana", "ఆయనం", <><b>{p.ayana}</b> · సూర్యుడు {p.ayana.startsWith("ఉత్తర") ? "ఉత్తరం" : "దక్షిణం"} వైపు</>],
        ] as const).map(([id, label, short]) => ({ id, n: 0, label, href: "/panchangam", mala: "పూర్తి పంచాంగం", short })),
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
      `సూర్యోదయం ${p.sunrise} · సూర్యాస్తమయం ${p.sunset}`,
      `రాహుకాలం ${p.rahuKaal.replace(/(^|[\s–-])ఉ(?=\s)/g, "$1ఉదయం").replace(/(^|[\s–-])మ(?=\s)/g, "$1మధ్యాహ్నం").replace(/(^|[\s–-])సా(?=\s)/g, "$1సాయంత్రం")}`,
    ],
    day: { tithi: p.tithi, tithiEnd: p.tithiEnd, paksha: p.paksha, nak: p.nak, nakEnd: p.nakEnd, vara: p.vara, samvatsara: p.samvatsara, ayana: p.ayana, masa: p.masa, ritu: p.ritu },
    festival,
    city,
    learning: l,
    poem: poem ? { title: poem.title, text: poem.content } : undefined,
    site: SITE,
    teluguDigits: digits === "te",
  });
  const shareText = `ఈ రోజు తెలుగు నేర్చుకుందాం · ${dateLine}\nఅక్షరం, గుణింతం, పదం, సంధి, సమాసం, సామెత, గీత, కథ, పద్యం, పంచాంగం — రత్నాలబాల\nhttps://${SITE}`;
  const stamp = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
  const fileName = (i: number) => `telugu-today-${stamp}-${i + 1}.png`;

  /** మాటగా చదివే వాక్యాలు (వీడియో కోసం): పోస్టర్‌లోని ప్రతి భాగం (1 అక్షరం … 18 ఆయనం) ఒక వరుస,
   *  పోస్టర్ పేజీల వారీగా — ఏ పేజీ తెరపై ఉందో అదే భాగాలు వినిపిస్తాయి. */
  const narration = (l: Learning, d: TodayPoster): string[] => {
    const cut = (t: string, n: number) => (t.length > n ? `${t.slice(0, n).replace(/\s+\S*$/, "")}.` : t);
    const page1 = [
      `ఈ రోజు తెలుగు నేర్చుకుందాం. ${d.dateLine}.`,
      `ఒకటి. ఈ రోజు అక్షరం ${l.letter.letter}. ఇది ${l.letter.kind}.`,
      `రెండు. ఈ రోజు అంకె ${l.number.n}, ${l.number.word}.`,
      `మూడు. గుణింతం: ${l.guninta.forms.slice(0, 12).join(", ")}.`,
      `నాలుగు. ఈ రోజు పదం ${l.word}.${l.related.length ? ` ఇంకా: ${l.related.slice(0, 5).join(", ")}.` : ""}`,
    ];
    const page2 = [
      l.sameta ? `అయిదు. సామెత: ${l.sameta.text}. అర్థం: ${l.sameta.meaning}` : "",
      l.story ? `ఆరు. కథ, ${l.story.title}.${l.story.moral ? ` నీతి: ${l.story.moral}` : ""}` : "",
      d.poem ? `ఏడు. పద్యం, ${d.poem.title}. ${cut(d.poem.text, 380)}` : "",
      l.gita ? `ఎనిమిది. గీత, ${l.gita.ref}. ${cut(l.gita.sloka, 220)}${l.gita.meaning ? ` భావం: ${cut(l.gita.meaning, 220)}` : ""}` : "",
    ];
    const page3 = [
      `తొమ్మిది. సంధి, ${l.sandhi.name}. ${l.sandhi.before} అంటే ${l.sandhi.after}.${l.sandhi.meaning ? ` అర్థం: ${l.sandhi.meaning}` : ""}`,
      `పది. సమాసం, ${l.samasa.name}. ${l.samasa.samasa}. విగ్రహం: ${l.samasa.vigraha}.`,
      `పదకొండు. పంచాంగం${d.city ? `, ${d.city}` : ""}. ${d.panchangLines.join(". ")}.${d.festival ? ` ఈ రోజు ${d.festival}.` : ""}`,
      `పన్నెండు. తిథి ${d.day.tithi}, ${d.day.paksha}.`,
      `పదమూడు. నక్షత్రం ${d.day.nak}.`,
      `పద్నాలుగు. ${d.day.vara}.`,
      `పదిహేను. శ్రీ ${d.day.samvatsara} నామ సంవత్సరం.`,
      `పదహారు. ${d.day.masa} మాసం.`,
      `పదిహేడు. ${d.day.ritu} ఋతువు.`,
      `పద్దెనిమిది. ${d.day.ayana}.`,
      "రత్నాలబాల. చదవండి, వినండి, నేర్చుకోండి.",
    ];
    return [page1, page2, page3].map((lines) => lines.filter(Boolean).join("\n"));
  };

  /** 🎬 పోస్టర్ పేజీలు + శ్రుతి గొంతు → MP4 (server లో FFmpeg) */
  const makeVideo = async () => {
    if (!L) return;
    setBusy("video");
    setMsg("వీడియో తయారవుతోంది… (సుమారు 30 సెకన్లు)");
    try {
      const data = poster(L);
      const blobs = await drawTodayPosters(data);
      const texts = narration(L, data);
      const form = new FormData();
      for (const [i, b] of blobs.entries()) {
        const bmp = await createImageBitmap(b);
        const c = document.createElement("canvas");
        c.width = 1080;
        c.height = 1920;
        const ctx = c.getContext("2d")!;
        ctx.fillStyle = "#fff";
        ctx.fillRect(0, 0, c.width, c.height);
        const k = Math.min(c.width / bmp.width, c.height / bmp.height);
        ctx.drawImage(bmp, (c.width - bmp.width * k) / 2, (c.height - bmp.height * k) / 2, bmp.width * k, bmp.height * k);
        const jpg = await new Promise<Blob>((ok, bad) => c.toBlob((x) => (x ? ok(x) : bad(new Error("jpeg"))), "image/jpeg", 0.82));
        form.append("page", jpg, `p${i + 1}.jpg`);
      }
      // మాట: ప్రతి భాగానికి విడిగా /api/tts (ఒకేసారి 4). ఒక్కో పిలుపు చిన్నది కాబట్టి server సమయం మించదు.
      // Microsoft గొంతు ఒకసారి రాక Google వస్తే, మిగతావి నేరుగా Google (ఆగి సమయం వృథా కాకుండా).
      const lines = texts.flatMap((t, page) => (page < blobs.length ? t.split("\n").filter(Boolean).map((text) => ({ page, text })) : []));
      let source: "edge" | "google" = "edge";
      let doneLines = 0;
      const clips: ({ blob: Blob; src: string } | null)[] = new Array(lines.length).fill(null);
      let next = 0;
      await Promise.all(
        Array.from({ length: 4 }, async () => {
          while (next < lines.length) {
            const i = next++;
            try {
              const r = await fetch("/api/tts", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ text: lines[i].text, source, voice: "female" }),
              });
              const b = r.ok ? await r.blob() : null;
              const src = r.headers.get("X-TTS-Source") ?? source;
              if (src === "google") source = "google";
              if (b && b.size > 200) clips[i] = { blob: b, src };
            } catch {
              /* ఈ ఒక్క భాగం మాట లేకుండా */
            }
            doneLines++;
            setMsg(`మాట తయారవుతోంది… ${doneLines}/${lines.length}`);
          }
        }),
      );
      clips.forEach((c, i) => {
        if (!c) return;
        form.append("voice", c.blob, `l${i}-${c.src}.mp3`);
        form.append("voicePage", String(lines[i].page));
      });
      // మాట ఒక్కటీ రాకపోతే: server నే ప్రయత్నిస్తుంది (వాక్యాలు పంపుతాం)
      if (!clips.some(Boolean)) texts.forEach((t) => form.append("text", t));
      setMsg("వీడియో కలుపుతున్నాం…");
      const res = await fetch("/api/poem-video", { method: "POST", body: form });
      if (!res.ok) throw new Error(String(res.status));
      const v = res.headers.get("X-Voice");
      const silent =
        v === "no" ? " (ఈసారి మాట రాలేదు, బొమ్మలు మాత్రమే. కొద్దిసేపటి తర్వాత మళ్ళీ ప్రయత్నించండి)" : v === "google" ? " (Microsoft గొంతు అందలేదు, Google గొంతుతో)" : "";
      const mp4 = new File([await res.blob()], `telugu-today-${stamp}.mp4`, { type: "video/mp4" });
      if (navigator.canShare?.({ files: [mp4] })) {
        try {
          await navigator.share({ files: [mp4], text: shareText });
          setMsg(`వీడియో పంపారు. ధన్యవాదాలు!${silent}`);
          return;
        } catch {
          /* వద్దన్నారు: డౌన్‌లోడ్ */
        }
      }
      const url = URL.createObjectURL(mp4);
      const a = document.createElement("a");
      a.href = url;
      a.download = mp4.name;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 10_000);
      setMsg(`వీడియో డౌన్‌లోడ్ అయింది. WhatsApp Status లో పెట్టండి.${silent}`);
    } catch {
      setMsg("వీడియో తయారు కాలేదు. internet చూసి మళ్ళీ ప్రయత్నించండి. (పోస్టర్ మాత్రం పంపవచ్చు)");
    } finally {
      setBusy(null);
    }
  };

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
          {/* పాఠం ప్రణాళిక: డిఫాల్ట్‌గా మొదటిసారి తెరిచిన రోజు నుంచి; పాఠకుడు మార్చుకోవచ్చు */}
          <details className="rb-lesson__plan">
            <summary>
              📘 <b>పాఠం {lessonNo}</b> · {lessonNo === 1 ? "ఈ రోజే మొదలు" : `${startLabel} నుంచి`} <span className="rb-lesson__plan-edit">మార్చండి</span>
            </summary>
            <div className="rb-lesson__plan-body">
              <p>రోజుకొక పాఠం, అక్షరం &ldquo;అ&rdquo; నుంచి వరుసగా. మీకు నచ్చిన రోజు నుంచి మొదలుపెట్టవచ్చు. (ఈ పరికరంలోనే గుర్తుంటుంది)</p>
              <button type="button" className="rb-today-btn" onClick={() => changeStart(day)} disabled={lessonNo === 1}>
                🔄 ఈ రోజు నుంచి మళ్ళీ మొదలు (పాఠం 1 = అ)
              </button>
              <fieldset className="rb-lesson__plan-date">
                <legend>లేదా పాఠం 1 ఏ రోజు నుంచో ఎంచుకోండి:</legend>
                <label>
                  తేదీ
                  <select value={sD} onChange={(e) => pickDate(sY, sM, Number(e.target.value))}>
                    {Array.from({ length: daysIn }, (_, i) => i + 1).map((d) => (
                      <option key={d} value={d}>{d}</option>
                    ))}
                  </select>
                </label>
                <label>
                  నెల
                  <select value={sM} onChange={(e) => pickDate(sY, Number(e.target.value), sD)}>
                    {MONTH_TE.map((name, i) => (
                      <option key={name} value={i}>{name}</option>
                    ))}
                  </select>
                </label>
                <label>
                  సంవత్సరం
                  <select value={sY} onChange={(e) => pickDate(Number(e.target.value), sM, sD)}>
                    {YEARS.map((y) => (
                      <option key={y} value={y}>{y}</option>
                    ))}
                  </select>
                </label>
              </fieldset>
              <p className="rb-lesson__plan-now">ఈ రోజు మీ పాఠం: <b>{lessonNo}</b></p>
            </div>
          </details>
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
          <>
          <ol className="rb-lesson__list" id="rb-lesson-list">
            {(showAll ? rows : rows.slice(0, FIRST_ROWS)).map((r) => {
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
          {rows.length > FIRST_ROWS && (
            <button type="button" className="rb-lesson__more" aria-expanded={showAll} aria-controls="rb-lesson-list" onClick={() => setShowAll((v) => !v)}>
              {showAll ? "తక్కువగా చూపించు" : `ఇంకా ${rows.length - FIRST_ROWS} భాగాలు చూడండి`}
              <ChevronRightIcon size={18} className={showAll ? "is-up" : undefined} aria-hidden="true" />
            </button>
          )}
          </>
        )}

        {/* ── పంపండి ── */}
        <footer className="rb-lesson__foot">
          <div className="rb-digits" role="radiogroup" aria-label="పోస్టర్‌లో అంకెలు">
            <span className="rb-digits__label">పోస్టర్ అంకెలు:</span>
            <button type="button" role="radio" aria-checked={digits === "te"} className="rb-digits__opt" onClick={() => chooseDigits("te")}>
              తెలుగు ౧ ౨ ౩
            </button>
            <button type="button" role="radio" aria-checked={digits === "en"} className="rb-digits__opt" onClick={() => chooseDigits("en")}>
              English 1 2 3
            </button>
          </div>
          <button type="button" className="rb-today-btn rb-today-btn--wa" onClick={() => run("share")} disabled={!!busy || !L}>
            <ShareIcon size={20} aria-hidden="true" /> {busy === "share" ? "తయారవుతోంది…" : "పోస్టర్ WhatsApp లో పంపండి"}
          </button>
          <button type="button" className="rb-today-btn" onClick={() => run("save")} disabled={!!busy || !L}>
            <DownloadIcon size={20} aria-hidden="true" /> డౌన్‌లోడ్
          </button>
          <button type="button" className="rb-today-btn" onClick={() => void makeVideo()} disabled={!!busy || !L} aria-busy={busy === "video"}>
            <MovieIcon size={20} aria-hidden="true" /> {busy === "video" ? "వీడియో తయారవుతోంది…" : "వీడియో (మాటతో)"}
          </button>
          <span className="rb-lesson__font">పోస్టర్ ఫాంట్: {font.label} (రోజుకొక ఫాంట్)</span>
        </footer>
        {msg && <p className="rb-today__msg" role="status">{msg}</p>}
      </div>
    </section>
  );
}
