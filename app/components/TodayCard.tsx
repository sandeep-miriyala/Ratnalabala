"use client";

// ─────────────────────────────────────────────────────────────────────────────
// ముఖ పేజీ "ఈ రోజు": పంచాంగం · పద్యం · కథ · సామెత · పదం — రోజుకొకటి, వరుసగా
// (lib/today.ts). ఒక్క బటన్‌తో అన్నీ ఒకే పోస్టర్‌గా WhatsApp లో పంపవచ్చు.
// Data: పంచాంగం lib/panchangam · పద్యాలు Ratnalabala.tsx నుంచి (props) ·
// కథలు data/kids_stories_te.json · సామెతలు public/ssmetalamala · పదాలు data/bhashaMala.
// Styles: globals.css §23 (rb-today-*). Icons: YuktAI.
// ─────────────────────────────────────────────────────────────────────────────
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ShareIcon, DownloadIcon, SunriseIcon, AlertIcon } from "@yuktishaalaa/yuktai/icons";
import { MONTH_TE } from "@/lib/panchangam/engine";
import { monthDays, type CalDay } from "@/lib/panchangam/festivals";
import { savedLocation } from "@/lib/tithulu/tithulu";
import { SAMETALU_FILE_MAP } from "@/app/types/sametalu";
import { dayNumber, pickForDay, drawTodayPoster, sharePoster, downloadBlob, type TodayPoster } from "@/lib/today";

type Poem = { title: string; content: string };
type Story = { title: string; story_text: string[]; moral?: string };
const SITE = "ratnalabala.vercel.app";

export default function TodayCard({ poems, poemsLoading = false }: { poems: Poem[]; poemsLoading?: boolean }) {
  const [now, setNow] = useState<Date | null>(null);
  const [today, setToday] = useState<CalDay | null>(null);
  const [city, setCity] = useState("హైదరాబాద్");
  const [stories, setStories] = useState<Story[]>([]);
  const [words, setWords] = useState<string[]>([]);
  const [sameta, setSameta] = useState<string | null>(null);
  const [busy, setBusy] = useState<"share" | "save" | null>(null);
  const [msg, setMsg] = useState<string | null>(null);

  // తేదీ పరికరంలోనే (prerender లో కాదు)
  useEffect(() => {
    const d = new Date();
    setNow(d);
    const loc = savedLocation();
    if (loc?.city) setCity(loc.city);
    const days = monthDays(d.getFullYear(), d.getMonth(), loc?.lat, loc?.lng);
    setToday(days[d.getDate() - 1] ?? null);

    const day = dayNumber(d);
    let alive = true;
    import("@/data/kids_stories_te.json").then((m) => alive && setStories((m.default as { stories: Story[] }).stories ?? []));
    import("@/data/bhashaMala").then((m) => alive && setWords([...m.TWO_LETTER, ...m.THREE_FOUR_LETTER]));
    // సామెతలు: రోజుకొక అక్షరం file, ఆ file లో వరుసగా — ఒక్క file మాత్రమే తెస్తాం
    const files = Object.values(SAMETALU_FILE_MAP as Record<string, string>);
    const file = pickForDay(files, day);
    if (file) {
      fetch(`/ssmetalamala/${file}.json`)
        .then((r) => (r.ok ? r.json() : null))
        .then((j: { sametalu?: { text?: string }[] } | null) => {
          const list = (j?.sametalu ?? []).map((s) => (s.text ?? "").trim()).filter((t) => t.length > 6 && t.includes(" "));
          if (alive) setSameta(pickForDay(list, Math.floor(day / files.length)) ?? null);
        })
        .catch(() => {});
    }
    return () => {
      alive = false;
    };
  }, []);

  const day = now ? dayNumber(now) : 0;
  const poem = useMemo(() => (now ? pickForDay(poems, day) : undefined), [poems, day, now]);
  const story = useMemo(() => (now ? pickForDay(stories, day) : undefined), [stories, day, now]);
  const word = useMemo(() => (now ? pickForDay(words, day) : undefined), [words, day, now]);

  if (!now || !today) return null;
  const p = today.p;
  const dateLine = `${now.getDate()} ${MONTH_TE[now.getMonth()]} ${now.getFullYear()}, ${p.vara}`;
  const festival = today.marks.map((m) => m.name).join(" · ") || undefined;
  const storyText = story ? story.story_text.join(" ") : "";

  const poster = (): TodayPoster => ({
    dateLine,
    panchangLines: [
      `శ్రీ ${p.samvatsara} నామ సంవత్సరం · ${p.masa} మాసం · ${p.paksha}`,
      `తిథి: ${p.tithi} ${p.tithiEnd} · నక్షత్రం: ${p.nak}`,
      `సూర్యోదయం ${p.sunrise} · సూర్యాస్తమయం ${p.sunset} · రాహుకాలం ${p.rahuKaal}`,
    ],
    festival,
    poem: poem ? { title: poem.title, text: poem.content } : undefined,
    story: story ? { title: story.title, text: storyText, moral: story.moral } : undefined,
    sameta: sameta ?? undefined,
    word,
    site: SITE,
  });
  const shareText = `రత్నాలబాల · ఈ రోజు (${dateLine})\n${p.tithi}, ${p.nak}${festival ? ` · ${festival}` : ""}\nపద్యం, కథ, సామెత, పదం: https://${SITE}`;
  const fileName = `ratnalabala-${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}.png`;

  const run = async (kind: "share" | "save") => {
    setBusy(kind);
    setMsg(null);
    try {
      const blob = await drawTodayPoster(poster());
      if (!blob) throw new Error("canvas");
      if (kind === "save") {
        downloadBlob(blob, fileName);
        setMsg("పోస్టర్ డౌన్‌లోడ్ అయింది.");
      } else {
        const r = await sharePoster(blob, shareText, fileName);
        setMsg(r === "shared" ? "పంపారు. ధన్యవాదాలు!" : r === "downloaded" ? "పోస్టర్ డౌన్‌లోడ్ అయింది. WhatsApp లో దాన్ని జత చేయండి." : null);
      }
    } catch {
      setMsg("పోస్టర్ తయారు కాలేదు. మళ్ళీ ప్రయత్నించండి.");
    } finally {
      setBusy(null);
    }
  };

  return (
    <section className="rb-container rb-today rb-section" aria-labelledby="today-h">
      <header className="rb-today__head">
        <div>
          <p className="rb-today__kicker">రోజుకొకటి — అన్ని మాలల నుంచి, వరుసగా</p>
          <h2 id="today-h" className="rb-today__title">ఈ రోజు · {dateLine}</h2>
        </div>
        <div className="rb-today__actions">
          <button type="button" className="rb-today-btn rb-today-btn--wa" onClick={() => run("share")} disabled={!!busy}>
            <ShareIcon size={20} aria-hidden="true" /> {busy === "share" ? "తయారవుతోంది…" : "WhatsApp లో పంపండి"}
          </button>
          <button type="button" className="rb-today-btn" onClick={() => run("save")} disabled={!!busy}>
            <DownloadIcon size={20} aria-hidden="true" /> పోస్టర్
          </button>
        </div>
      </header>
      {msg && <p className="rb-today__msg" role="status">{msg}</p>}

      <div className="rb-today__grid">
        {/* పంచాంగం */}
        <article className="rb-today-card rb-today-card--pan">
          <p className="rb-today-card__kicker"><SunriseIcon size={18} aria-hidden="true" /> పంచాంగం · {city}</p>
          <p className="rb-today-card__big">{p.pakshaFull} {p.tithi}</p>
          <p className="rb-today-card__line">{p.tithiEnd} · నక్షత్రం {p.nak}</p>
          <p className="rb-today-card__line">శ్రీ {p.samvatsara} · {p.masa} మాసం</p>
          <p className="rb-today-card__line">సూర్యోదయం {p.sunrise} · అస్తమయం {p.sunset}</p>
          <p className="rb-today-card__line is-bad"><AlertIcon size={16} aria-hidden="true" /> రాహుకాలం {p.rahuKaal}</p>
          {festival && <p className="rb-today-card__fest">{festival}</p>}
          <Link href="/panchangam" className="rb-today-card__more">పూర్తి పంచాంగం →</Link>
        </article>

        {/* పద్యం */}
        <article className="rb-today-card">
          <p className="rb-today-card__kicker">📖 ఈ రోజు పద్యం</p>
          {poem ? (
            <>
              <h3 className="rb-today-card__h">{poem.title}</h3>
              <p className="rb-today-card__poem">{poem.content}</p>
              <p className="rb-today-card__by">— మిరియాల వెంకటరత్నం</p>
            </>
          ) : (
            <p className="rb-today-card__line">{poemsLoading ? "పద్యం లోడ్ అవుతోంది…" : "ఈ రోజు పద్యం ఇప్పుడు అందలేదు. పద్యాలమాలలో చదవండి."}</p>
          )}
          <Link href="/poems" className="rb-today-card__more">పద్యాలమాల →</Link>
        </article>

        {/* కథ */}
        <article className="rb-today-card">
          <p className="rb-today-card__kicker">📚 ఈ రోజు కథ</p>
          {story && (
            <>
              <h3 className="rb-today-card__h">{story.title}</h3>
              <p className="rb-today-card__text">{storyText}</p>
              {story.moral && <p className="rb-today-card__moral">నీతి: {story.moral}</p>}
            </>
          )}
          <Link href="/kathamala" className="rb-today-card__more">కథామాల →</Link>
        </article>

        {/* సామెత + పదం */}
        <article className="rb-today-card">
          <p className="rb-today-card__kicker">💬 ఈ రోజు సామెత</p>
          <p className="rb-today-card__quote">{sameta ?? "…"}</p>
          <Link href="/sametalu" className="rb-today-card__more">సామెతల మాల →</Link>
          <hr className="rb-today-card__rule" />
          <p className="rb-today-card__kicker">🔤 ఈ రోజు పదం</p>
          <p className="rb-today-card__word" lang="te">{word ?? "…"}</p>
          <Link href="/padalamala" className="rb-today-card__more">పదాల మాల →</Link>
        </article>
      </div>
    </section>
  );
}
