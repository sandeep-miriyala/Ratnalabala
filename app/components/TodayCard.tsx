"use client";

// ─────────────────────────────────────────────────────────────────────────────
// ముఖ పేజీ "ఈ రోజు తెలుగు నేర్చుకుందాం": ప్రతి మాల నుంచి రోజుకొకటి, వరుసగా —
//   పంచాంగం · అక్షరమాల · గుణింతం · పదం · సంధి · సమాసం · సామెత · గీత · కథ · పద్యం
// ఏం ఎంచుకోవాలో: lib/todayLearning.ts · పోస్టర్ (1080×1920, WhatsApp): lib/today.ts
// పద్యాలు Ratnalabala.tsx నుంచి (props). Styles: globals.css §23 (rb-today-*). Icons: YuktAI.
// ─────────────────────────────────────────────────────────────────────────────
import { useEffect, useMemo, useState, type ReactNode } from "react";
import Link from "next/link";
import { ShareIcon, DownloadIcon, SunriseIcon, AlertIcon } from "@yuktishaalaa/yuktai/icons";
import { MONTH_TE } from "@/lib/panchangam/engine";
import { monthDays, type CalDay } from "@/lib/panchangam/festivals";
import { savedLocation } from "@/lib/tithulu/tithulu";
import { dayNumber, pickForDay, drawTodayPoster, sharePoster, downloadBlob, type TodayPoster } from "@/lib/today";
import { loadLearning, type Learning } from "@/lib/todayLearning";

type Poem = { title: string; content: string };
const SITE = "ratnalabala.vercel.app";

function Card({ kicker, href, more, wide, children }: { kicker: string; href: string; more: string; wide?: boolean; children: ReactNode }) {
  return (
    <article className={`rb-today-card${wide ? " is-wide" : ""}`}>
      <p className="rb-today-card__kicker">{kicker}</p>
      {children}
      <Link href={href} className="rb-today-card__more">{more} →</Link>
    </article>
  );
}

export default function TodayCard({ poems, poemsLoading = false }: { poems: Poem[]; poemsLoading?: boolean }) {
  const [now, setNow] = useState<Date | null>(null);
  const [today, setToday] = useState<CalDay | null>(null);
  const [city, setCity] = useState("హైదరాబాద్");
  const [learn, setLearn] = useState<Learning | null>(null);
  const [busy, setBusy] = useState<"share" | "save" | null>(null);
  const [msg, setMsg] = useState<string | null>(null);

  // తేదీ పరికరంలోనే (prerender లో కాదు)
  useEffect(() => {
    const d = new Date();
    setNow(d);
    const loc = savedLocation();
    if (loc?.city) setCity(loc.city);
    setToday(monthDays(d.getFullYear(), d.getMonth(), loc?.lat, loc?.lng)[d.getDate() - 1] ?? null);
    let alive = true;
    loadLearning(dayNumber(d))
      .then((l) => alive && setLearn(l))
      .catch((e) => console.error("[today] learning data did not load", e));
    return () => {
      alive = false;
    };
  }, []);

  const day = now ? dayNumber(now) : 0;
  const poem = useMemo(() => (now ? pickForDay(poems, day) : undefined), [poems, day, now]);

  if (!now || !today) return null;
  const p = today.p;
  const dateLine = `${now.getDate()} ${MONTH_TE[now.getMonth()]} ${now.getFullYear()}, ${p.vara}`;
  const festival = today.marks.map((m) => m.name).join(" · ") || undefined;

  const poster = (l: Learning): TodayPoster => ({
    dateLine,
    panchangLines: [
      `శ్రీ ${p.samvatsara} నామ సంవత్సరం · ${p.masa} మాసం · ${p.paksha}`,
      `తిథి: ${p.tithi} ${p.tithiEnd} · నక్షత్రం: ${p.nak}`,
      `సూర్యోదయం ${p.sunrise} · సూర్యాస్తమయం ${p.sunset} · రాహుకాలం ${p.rahuKaal}`,
    ],
    festival,
    learning: l,
    poem: poem ? { title: poem.title, text: poem.content } : undefined,
    site: SITE,
  });
  const shareText = `ఈ రోజు తెలుగు నేర్చుకుందాం · ${dateLine}\nఅక్షరం, గుణింతం, పదం, సంధి, సమాసం, సామెత, గీత, కథ, పంచాంగం — రత్నాలబాల\nhttps://${SITE}`;
  const fileName = `telugu-today-${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}.png`;

  const run = async (kind: "share" | "save") => {
    if (!learn) return;
    setBusy(kind);
    setMsg(null);
    try {
      const blob = await drawTodayPoster(poster(learn));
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

  const L = learn;
  return (
    <section className="rb-container rb-today rb-section" aria-labelledby="today-h">
      <header className="rb-today__head">
        <div>
          <p className="rb-today__kicker">ప్రతి మాల నుంచి రోజుకొకటి, వరుసగా · {dateLine}</p>
          <h2 id="today-h" className="rb-today__title">ఈ రోజు తెలుగు నేర్చుకుందాం</h2>
        </div>
        <div className="rb-today__actions">
          <button type="button" className="rb-today-btn rb-today-btn--wa" onClick={() => run("share")} disabled={!!busy || !L}>
            <ShareIcon size={20} aria-hidden="true" /> {busy === "share" ? "తయారవుతోంది…" : "WhatsApp లో పంపండి"}
          </button>
          <button type="button" className="rb-today-btn" onClick={() => run("save")} disabled={!!busy || !L}>
            <DownloadIcon size={20} aria-hidden="true" /> పోస్టర్
          </button>
        </div>
      </header>
      {msg && <p className="rb-today__msg" role="status">{msg}</p>}

      <div className="rb-today__grid">
        <article className="rb-today-card rb-today-card--pan is-wide">
          <p className="rb-today-card__kicker"><SunriseIcon size={18} aria-hidden="true" /> పంచాంగం · {city}</p>
          <p className="rb-today-card__big">{p.pakshaFull} {p.tithi}</p>
          <p className="rb-today-card__line">{p.tithiEnd} · నక్షత్రం {p.nak}</p>
          <p className="rb-today-card__line">శ్రీ {p.samvatsara} · {p.masa} మాసం</p>
          <p className="rb-today-card__line">సూర్యోదయం {p.sunrise} · అస్తమయం {p.sunset}</p>
          <p className="rb-today-card__line is-bad"><AlertIcon size={16} aria-hidden="true" /> రాహుకాలం {p.rahuKaal}</p>
          {festival && <p className="rb-today-card__fest">{festival}</p>}
          <Link href="/panchangam" className="rb-today-card__more">పూర్తి పంచాంగం →</Link>
        </article>

        {!L ? (
          <p className="rb-today__wait" role="status">ఈ రోజు పాఠం సిద్ధమవుతోంది…</p>
        ) : (
          <>
            <Card kicker="🔤 అక్షరమాల" href="/aksharamala" more="అక్షరమాల">
              <p className="rb-today-card__letter" lang="te">
                {L.letter.letter} <span>{L.letter.kind}</span>
              </p>
              {L.letter.word && <p className="rb-today-card__line">ఉదా: <strong>{L.letter.word}</strong></p>}
            </Card>

            <Card kicker="📝 ఈ రోజు పదం" href="/padalamala" more="పదాల మాల">
              <p className="rb-today-card__word" lang="te">{L.word}</p>
              {L.wordParts.length > 1 && <p className="rb-today-card__line">అక్షరాలు: {L.wordParts.join(" + ")}</p>}
            </Card>

            <Card kicker={`🔡 గుణింతం · ${L.guninta.base}`} href="/guninta" more="గుణింతాల మాల" wide>
              <ol className="rb-today-gun" lang="te" aria-label={`${L.guninta.base} గుణింతం`}>
                {L.guninta.forms.map((f) => <li key={f}>{f}</li>)}
              </ol>
            </Card>

            <Card kicker={`🔗 సంధి · ${L.sandhi.name}`} href="/sandhi" more="సంధి మాల">
              <p className="rb-today-card__eq" lang="te">{L.sandhi.before} = <strong>{L.sandhi.after}</strong></p>
              <p className="rb-today-card__line">{L.sandhi.category}: {L.sandhi.rule}</p>
            </Card>

            <Card kicker={`🧩 సమాసం · ${L.samasa.name}`} href="/samasa" more="సమాస మాల">
              <p className="rb-today-card__eq" lang="te"><strong>{L.samasa.samasa}</strong></p>
              <p className="rb-today-card__line">విగ్రహం: {L.samasa.vigraha}</p>
              {L.samasa.definition && <p className="rb-today-card__line">{L.samasa.definition}</p>}
            </Card>

            {L.sameta && (
              <Card kicker="💬 సామెత" href="/sametalu" more="సామెతల మాల">
                <p className="rb-today-card__quote">{L.sameta}</p>
              </Card>
            )}

            {L.gita && (
              <Card kicker={`🕉️ ${L.gita.ref}`} href="/geeta" more="గీతామాల" wide>
                <p className="rb-today-card__poem">{L.gita.sloka}</p>
                {L.gita.meaning && <p className="rb-today-card__text">భావం: {L.gita.meaning}</p>}
              </Card>
            )}

            {L.story && (
              <Card kicker="📚 ఈ రోజు కథ" href="/kathamala" more="కథామాల">
                <h3 className="rb-today-card__h">{L.story.title}</h3>
                <p className="rb-today-card__text">{L.story.text}</p>
                {L.story.moral && <p className="rb-today-card__moral">నీతి: {L.story.moral}</p>}
              </Card>
            )}

            <Card kicker="📖 ఈ రోజు పద్యం" href="/poems" more="పద్యాలమాల">
              {poem ? (
                <>
                  <h3 className="rb-today-card__h">{poem.title}</h3>
                  <p className="rb-today-card__poem">{poem.content}</p>
                  <p className="rb-today-card__by">— మిరియాల వెంకటరత్నం</p>
                </>
              ) : (
                <p className="rb-today-card__line">{poemsLoading ? "పద్యం లోడ్ అవుతోంది…" : "ఈ రోజు పద్యం ఇప్పుడు అందలేదు. పద్యాలమాలలో చదవండి."}</p>
              )}
            </Card>
          </>
        )}
      </div>
    </section>
  );
}
