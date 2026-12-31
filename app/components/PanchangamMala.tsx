"use client";

// ─────────────────────────────────────────────────────────────────────────────
// పంచాంగం (/panchangam): ఒక నెల క్యాలెండర్, నొక్కిన రోజు పూర్తి పంచాంగం,
// ఈ నెల పండుగలు, "ఎలా లెక్కిస్తారు" గైడ్ — అన్నీ ఒకే పేజీలో.
//
//   [◀ డిసెంబర్ 2026 ▶] [ఈ రోజు] [ఊరు ▾]
//   ┌────────── నెల ──────────┐ ┌──── ఎంచుకున్న రోజు ────┐
//   │ ఆది సోమ … శని            │ │ తిథి, నక్షత్రం, యోగం … │
//   │ తేదీ · తిథి · నక్షత్రం   │ │ సూర్యోదయం, రాహుకాలం …  │
//   │ పండుగ                    │ └──────────────────────┘
//   └─────────────────────────┘
//   ఈ నెల పండుగలు · పంచాంగం ఎలా లెక్కిస్తారు (వాజసనేయీ సంధ్యావందనం panchangamguide నుంచి)
//
// లెక్కల engine: lib/panchangam (వాజసనేయీ సంధ్యావందనం PanchangaCard నుంచి).
// అన్నీ ఈ పరికరంలోనే. Inline styles లేవు — globals.css §20 (rb-pan-*).
// Icons: YuktAI icons మాత్రమే.
// ─────────────────────────────────────────────────────────────────────────────
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  CalendarIcon, ChevronLeftIcon, ChevronRightIcon, SunriseIcon, SunsetIcon, PinIcon,
  StarIcon, AlertIcon, BookIcon, ClockIcon, MoonIcon, ExploreIcon,
} from "@yuktishaalaa/yuktai/icons";
import { calcForDate, rawAtSunrise, MONTH_TE, VARA_FULL } from "@/lib/panchangam/engine";
import { monthDays, type CalDay, type Mark } from "@/lib/panchangam/festivals";
import { savedLocation, saveLocation, locateMe, type Loc, type LocateError } from "@/lib/tithulu/tithulu";
import { ALL_PLACES, INDIA_PLACES, isIndiaTime, placesForDevice } from "@/lib/panchangam/places";
import CalendarSync from "@/app/components/CalendarSync";

const WEEK_SHORT = ["ఆది", "సోమ", "మంగళ", "బుధ", "గురు", "శుక్ర", "శని"];
const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const sameDay = (a: Date, b: Date) => a.toDateString() === b.toDateString();
const fromIso = (s: string | null) => {
  const m = s?.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return null;
  const d = new Date(+m[1], +m[2] - 1, +m[3]);
  return isNaN(d.getTime()) || d.getFullYear() < 1900 || d.getFullYear() > 2100 ? null : d;
};
const MARK_LABEL: Record<Mark["kind"], string> = {
  festival: "పండుగ", ekadashi: "ఏకాదశి", purnima: "పౌర్ణమి", amavasya: "అమావాస్య", shivaratri: "మాస శివరాత్రి", sankranti: "సంక్రమణం",
};

export default function PanchangamMala() {
  // తేదీ పరికరంలోనే తెలుస్తుంది (prerender లో వాడకూడదు) — అప్పటిదాకా null
  const [today, setToday] = useState<Date | null>(null);
  const [view, setView] = useState<{ y: number; m: number } | null>(null);
  const [picked, setPicked] = useState<Date | null>(null);
  const [loc, setLoc] = useState<Loc>(null);
  const [geo, setGeo] = useState<"idle" | "wait" | "found" | LocateError>("idle");
  const [imgBusy, setImgBusy] = useState(false);

  // ప్రతి నెల చిత్రాన్ని విడిగా డౌన్‌లోడ్ చేస్తుంది (.zip లేకుండా) — ఫోన్‌లో zip తెరవలేనివారికీ సులువు.
  // బ్రౌజర్ ఒకేసారి చాలా డౌన్‌లోడ్‌లను ఆపకుండా ఒక్కొక్కటి మధ్య కొంచెం ఆగి (400ms) చేస్తుంది.
  const downloadAllPanchangamImages = async () => {
    setImgBusy(true);
    try {
      for (let m = 1; m <= 12; m++) {
        const mm = String(m).padStart(2, "0");
        const a = document.createElement("a");
        a.href = `/downloads/panchangam-2027/Ratnalabala-Panchangam-2027-Month-${mm}.png`;
        a.download = `Ratnalabala-Panchangam-2027-Month-${mm}.png`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        await new Promise((r) => setTimeout(r, 400));
      }
    } finally {
      setImgBusy(false);
    }
  };

  useEffect(() => {
    const now = new Date();
    const d = fromIso(new URLSearchParams(location.search).get("d")) ?? now;
    setToday(now);
    setPicked(d);
    setView({ y: d.getFullYear(), m: d.getMonth() });
    setLoc(savedLocation());
  }, []);

  // ఎంచుకున్న రోజు link లో (?d=2026-12-04) — పంచుకోవచ్చు
  useEffect(() => {
    if (!picked) return;
    const u = new URL(location.href);
    u.searchParams.set("d", iso(picked));
    history.replaceState(null, "", u);
  }, [picked]);

  const days = useMemo(() => (view ? monthDays(view.y, view.m, loc?.lat, loc?.lng) : []), [view, loc]);
  const day = useMemo(() => {
    if (!picked) return null;
    return days.find((x) => sameDay(x.date, picked)) ?? { date: picked, p: calcForDate(picked, loc?.lat, loc?.lng), marks: [] };
  }, [days, picked, loc]);

  const go = (delta: number) => {
    if (!view) return;
    const d = new Date(view.y, view.m + delta, 1);
    setView({ y: d.getFullYear(), m: d.getMonth() });
    // ఎంచుకున్న రోజు ఆ నెలలోనే — ఈ రోజు ఆ నెలలో ఉంటే అదే, లేకపోతే 1వ తేదీ
    setPicked(today && today.getFullYear() === d.getFullYear() && today.getMonth() === d.getMonth() ? today : d);
  };
  const goToday = () => {
    if (!today) return;
    setView({ y: today.getFullYear(), m: today.getMonth() });
    setPicked(today);
  };
  const changeLoc = (l: Loc) => {
    setLoc(l);
    saveLocation(l);
  };
  // "నా ప్రదేశం": ఎన్నిసార్లైనా నొక్కవచ్చు. ప్రదేశం ఈ పరికరంలోనే ఉంటుంది.
  const myLocation = async () => {
    setGeo("wait");
    try {
      changeLoc(await locateMe());
      setGeo("found");
    } catch (e) {
      setGeo((["denied", "insecure"].includes(String(e)) ? e : "unavailable") as LocateError);
    }
  };

  if (!view || !picked || !day || !today) {
    return (
      <main className="rb-container rb-pan">
        <Head />
        <p className="rb-pan__wait" role="status">పంచాంగం లెక్కిస్తోంది…</p>
      </main>
    );
  }

  const first = days[0]?.p;
  const last = days[days.length - 1]?.p;
  const masaLine = first && last && first.masa !== last.masa ? `${first.masa} – ${last.masa}` : first?.masa;
  const lead = new Date(view.y, view.m, 1).getDay(); // ఆదివారం నుంచి ఖాళీ గడులు
  const festivals = days.filter((x) => x.marks.length);
  const cityName = loc?.city ?? "హైదరాబాద్";
  // జాబితా: భారత్‌లో భారత ఊర్లు; విదేశాల్లో ముందు ఫోన్ time zone లోని నగరాలు, తర్వాత భారత్
  const india = isIndiaTime();
  const near = india ? [] : placesForDevice();
  const listed = (c: string | undefined) => ALL_PLACES.some((x) => x.city === c);

  return (
    <main className="rb-container rb-pan">
      <Head />

      {/* ── పైన పట్టీ: నెల మార్చడం, ఈ రోజు, ఊరు ── */}
      <div className="rb-pan-bar">
        <div className="rb-pan-month" role="group" aria-label="నెల">
          <button type="button" className="rb-pan-iconbtn" onClick={() => go(-1)} aria-label="ముందు నెల">
            <ChevronLeftIcon size={22} aria-hidden="true" />
          </button>
          <h2 className="rb-pan-month__name" aria-live="polite">
            {MONTH_TE[view.m]} {view.y}
            {first && <span className="rb-pan-month__sub">శ్రీ {first.samvatsara} నామ సంవత్సరం · {masaLine} మాసం</span>}
          </h2>
          <button type="button" className="rb-pan-iconbtn" onClick={() => go(1)} aria-label="తర్వాతి నెల">
            <ChevronRightIcon size={22} aria-hidden="true" />
          </button>
        </div>
        <div className="rb-pan-bar__right">
          <button type="button" className="rb-pan-btn" onClick={goToday}>
            <CalendarIcon size={18} aria-hidden="true" /> ఈ రోజు
          </button>
          <label className="rb-pan-city">
            <PinIcon size={18} aria-hidden="true" />
            <span className="rb-sr-only">ఊరు (సూర్యోదయం దీన్ని బట్టి)</span>
            <select
              value={!loc ? "హైదరాబాద్" : listed(loc.city) ? loc.city : "__me"}
              onChange={(e) => {
                if (e.target.value === "__me") return void myLocation();
                const c = ALL_PLACES.find((x) => x.city === e.target.value);
                changeLoc(c && !(india && c.city === "హైదరాబాద్") ? { city: c.city, lat: c.lat, lng: c.lng } : null);
                setGeo("idle");
              }}
            >
              {near.length > 0 && (
                <optgroup label="మీ ప్రాంతం">
                  {near.map((c) => <option key={c.city} value={c.city}>{c.city}</option>)}
                </optgroup>
              )}
              <optgroup label={india ? "ఊర్లు" : "భారత్ (మీ ఫోన్ గడియారంలో)"}>
                {INDIA_PLACES.map((c) => <option key={c.city} value={c.city}>{c.city}</option>)}
              </optgroup>
              {loc && !listed(loc.city) && <option value="__me">{loc.city ?? "మీ ప్రదేశం"}</option>}
            </select>
          </label>
          <button type="button" className="rb-pan-btn rb-pan-btn--loc" onClick={() => void myLocation()} disabled={geo === "wait"} aria-busy={geo === "wait"}>
            <ExploreIcon size={18} aria-hidden="true" /> {geo === "wait" ? "వెతుకుతోంది…" : "నా ప్రదేశం"}
          </button>
        </div>
      </div>
      {geo === "idle" && loc?.guess && (
        <p className="rb-pan-note" role="status">
          మీ ఫోన్ సమయం ప్రకారం {loc.city} అనుకుని లెక్కించాం. ఖచ్చితమైన సూర్యోదయం, రాహుకాలం కోసం &quot;నా ప్రదేశం&quot; నొక్కండి.
        </p>
      )}
      {geo === "wait" && <p className="rb-pan-note" role="status">మీ ప్రదేశం కనుక్కుంటోంది… (ఫోన్ అనుమతి అడిగితే &quot;అనుమతించు&quot; నొక్కండి)</p>}
      {geo === "found" && loc && <p className="rb-pan-note" role="status">{loc.city} సూర్యోదయం ప్రకారం పంచాంగం చూపిస్తున్నాం. ప్రదేశం ఈ పరికరంలోనే ఉంటుంది.</p>}
      {geo === "denied" && (
        <p className="rb-pan-note is-warn" role="alert">
          ప్రదేశం అనుమతి లేదు. బ్రౌజర్ చిరునామా పట్టీలో తాళం గుర్తు నొక్కి &quot;ప్రదేశం (Location)&quot; → అనుమతించు ఎంచుకోండి. యాప్‌లో అయితే: ఫోన్ Settings → Apps → రత్నాలబాల → Permissions → Location. లేదా జాబితాలోంచి దగ్గరి ఊరు ఎంచుకోండి.
        </p>
      )}
      {geo === "unavailable" && <p className="rb-pan-note is-warn" role="alert">ప్రదేశం దొరకలేదు. ఫోన్‌లో Location / GPS ఆన్ చేసి మళ్ళీ &quot;నా ప్రదేశం&quot; నొక్కండి, లేదా జాబితాలోంచి దగ్గరి ఊరు ఎంచుకోండి.</p>}
      {geo === "insecure" && <p className="rb-pan-note is-warn" role="alert">ప్రదేశం https:// చిరునామాలో మాత్రమే పనిచేస్తుంది. ratnalabala.vercel.app లో తెరవండి.</p>}

      {/* "మన తిథులు": Google Calendar ఏకీకరణ — ప్రవేశించిన వారికే కనిపిస్తుంది (CalendarSync.tsx లోనే చెక్) */}
      <CalendarSync />

      <div className="rb-pan-layout">
        {/* ── నెల క్యాలెండర్ ── */}
        <section className="rb-pan-cal" aria-label={`${MONTH_TE[view.m]} ${view.y} క్యాలెండర్`}>
          <ol className="rb-pan-week" aria-hidden="true">
            {WEEK_SHORT.map((w, i) => <li key={w} className={i === 0 ? "is-sun" : undefined}>{w}</li>)}
          </ol>
          <ol className="rb-pan-grid">
            {Array.from({ length: lead }, (_, i) => <li key={`e${i}`} className="rb-pan-empty" aria-hidden="true" />)}
            {days.map((x) => (
              <li key={x.date.getDate()}>
                <DayCell x={x} today={sameDay(x.date, today)} on={sameDay(x.date, picked)} onPick={() => setPicked(x.date)} />
              </li>
            ))}
          </ol>
          <ul className="rb-pan-legend" aria-label="గుర్తులు">
            <li><span className="rb-pan-dot is-festival" aria-hidden="true" /> పండుగ</li>
            <li><span className="rb-pan-dot is-ekadashi" aria-hidden="true" /> ఏకాదశి</li>
            <li><span className="rb-pan-moon is-full" aria-hidden="true" /> పౌర్ణమి</li>
            <li><span className="rb-pan-moon is-new" aria-hidden="true" /> అమావాస్య</li>
            <li><span className="rb-pan-dot is-sankranti" aria-hidden="true" /> సంక్రమణం</li>
          </ul>
          <p className="rb-pan-small">సూర్యోదయ తిథి ప్రకారం · {cityName} సూర్యోదయం</p>
        </section>

        {/* ── ఎంచుకున్న రోజు ── */}
        <DayDetail x={day} city={cityName} />
      </div>

      {/* ── ఈ నెల పండుగలు ── */}
      <section className="rb-pan-card" aria-labelledby="pan-fest">
        <h2 id="pan-fest" className="rb-pan-h2"><StarIcon size={22} aria-hidden="true" /> {MONTH_TE[view.m]} పండుగలు, వ్రతాలు</h2>
        {festivals.length ? (
          <ul className="rb-pan-fests">
            {festivals.map((x) => (
              <li key={x.date.getDate()}>
                <button type="button" className="rb-pan-fest" onClick={() => setPicked(x.date)} aria-pressed={sameDay(x.date, picked)}>
                  <span className="rb-pan-fest__date">
                    <strong>{x.date.getDate()}</strong> {WEEK_SHORT[x.date.getDay()]}
                  </span>
                  <span className="rb-pan-fest__what">
                    {x.marks.map((m) => (
                      <span key={m.name} className={`rb-pan-tag is-${m.kind}`}>{m.name}</span>
                    ))}
                    <span className="rb-pan-fest__tithi">{x.p.masa} {x.p.pakshaFull} {x.p.tithi}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="rb-pan-help">ఈ నెలలో గుర్తించిన పండుగలు లేవు.</p>
        )}
        <p className="rb-pan-small">
          మీ కుటుంబపు పుట్టినరోజులు, పెద్దల తిథులు తెలుగు తిథి ప్రకారం ఏ తేదీకో చూడాలా?{" "}
          <Link href="/tithulu" className="rb-pan-link">మన తిథులు →</Link>
        </p>
      </section>

      {/* ── పూర్తి సంవత్సర PDF డౌన్‌లోడ్ ── */}
      <section className="rb-pan-card" aria-labelledby="pan-pdf">
        <h2 id="pan-pdf" className="rb-pan-h2"><BookIcon size={22} aria-hidden="true" /> 2027 పూర్తి పంచాంగ క్యాలెండర్ (PDF)</h2>
        <p className="rb-pan-small">
          12 నెలల తిథి, నక్షత్రం, పండుగలు — ప్రతి నెలకు 3 పద్యాలు (మిరియాల వెంకటరత్నం గారివి) తో కలిపి, ప్రింట్ చేసుకోవడానికి అనువుగా ఒకే PDF లో.
        </p>
        <a
          href="/downloads/Ratnalabala-Panchangam-2027.pdf"
          download="Ratnalabala-Panchangam-2027.pdf"
          className="rb-pan-btn"
        >
          PDF డౌన్‌లోడ్ చేసుకోండి
        </a>
      </section>

      {/* ── WhatsApp స్టేటస్ చిత్రాలు — మొబైల్‌లో పెట్టుకోవడానికి క్లీన్‌గా, zip లేకుండా ── */}
      <section className="rb-pan-card" aria-labelledby="pan-status">
        <h2 id="pan-status" className="rb-pan-h2"><BookIcon size={22} aria-hidden="true" /> WhatsApp స్టేటస్ చిత్రాలు (12)</h2>
        <p className="rb-pan-small">
          ప్రతి నెలకు ఒక పండుగ పోస్టర్ — మామిడాకుల తోరణం, తాతగారి ఫోటో, నెల పేరు + సంవత్సరం (2027),
          ఆ నెల ముఖ్య రోజులు అన్నీ, ఆ నెల 3 పద్యాలు (మిరియాల వెంకటరత్నం గారివి) — అందంగా, చిన్న ఫోన్
          స్క్రీన్‌లో కూడా స్పష్టంగా కనిపించేలా తయారుచేశాం (పూర్తి పంచాంగం వివరాలు పైన PDF లో ఉంటాయి).
        </p>
        <button type="button" className="rb-pan-btn" onClick={() => void downloadAllPanchangamImages()} disabled={imgBusy}>
          {imgBusy ? "డౌన్‌లోడ్ అవుతోంది…" : "స్టేటస్ చిత్రాలు (12) డౌన్‌లోడ్"}
        </button>
        <p className="rb-pan-small">
          చిత్రాలు zip లో కాకుండా ఒక్కొక్కటిగా డౌన్‌లోడ్ అవుతాయి — ఫోన్ గ్యాలరీ నుంచి నేరుగా WhatsApp స్టేటస్‌గా పెట్టుకోవచ్చు.
        </p>
      </section>

      {/* ── గైడ్ ── */}
      <Guide x={day} lat={loc?.lat} lng={loc?.lng} city={cityName} />
    </main>
  );
}

function Head() {
  return (
    <header className="rb-pan__head">
      <h1 className="rb-pan__title">పంచాంగం</h1>
      <p className="rb-pan__lead">
        ప్రతి రోజు తిథి, నక్షత్రం, యోగం, కరణం, సూర్యోదయం, రాహుకాలం, పండుగలు — మీ ఊరి సూర్యోదయం ప్రకారం.
        ఏ రోజు నొక్కినా ఆ రోజు పూర్తి పంచాంగం. లెక్కలన్నీ మీ పరికరంలోనే.
      </p>
    </header>
  );
}

function DayCell({ x, today, on, onPick }: { x: CalDay; today: boolean; on: boolean; onPick: () => void }) {
  const p = x.p;
  const moon = p.tithi === "పౌర్ణమి" ? "is-full" : p.tithi === "అమావాస్య" ? "is-new" : null;
  const main = x.marks[0];
  const label = `${x.date.getDate()} ${MONTH_TE[x.date.getMonth()]}, ${p.vara}. ${p.pakshaFull} ${p.tithi}, ${p.nak} నక్షత్రం${x.marks.length ? `. ${x.marks.map((m) => m.name).join(", ")}` : ""}${today ? ". ఈ రోజు" : ""}`;
  return (
    <button
      type="button"
      className={`rb-pan-day${today ? " is-today" : ""}${on ? " is-on" : ""}${x.date.getDay() === 0 ? " is-sun" : ""}${main ? ` has-${main.kind}` : ""}`}
      onClick={onPick}
      aria-pressed={on}
      aria-label={label}
    >
      <span className="rb-pan-day__top">
        <span className="rb-pan-day__n">{x.date.getDate()}</span>
        {moon ? <span className={`rb-pan-moon ${moon}`} aria-hidden="true" /> : main ? <span className={`rb-pan-dot is-${main.kind}`} aria-hidden="true" /> : null}
      </span>
      <span className="rb-pan-day__tithi"><span className="rb-pan-day__pk">{p.pakshaS} </span>{p.tithi}</span>
      <span className="rb-pan-day__nak">{p.nak}</span>
      {main && <span className={`rb-pan-day__mark is-${main.kind}`}>{main.name}</span>}
    </button>
  );
}

function DayDetail({ x, city }: { x: CalDay; city: string }) {
  const p = x.p;
  const d = x.date;
  const rows: [string, string][] = [
    ["తిథి", `${p.pakshaFull} ${p.tithi} ${p.tithiEnd}, తర్వాత ${p.tithiNext}`],
    ["నక్షత్రం", `${p.nak} ${p.nakEnd}, తర్వాత ${p.nakNext}`],
    ["యోగం", `${p.yoga} ${p.yogaEnd}, తర్వాత ${p.yogaNext}`],
    ["కరణం", `${p.karana}, ${p.karana2}`],
    ["మాసం", `${p.masa} మాసం, ${p.paksha}`],
    ["ఋతువు, అయనం", `${p.ritu} ఋతువు, ${p.ayana}`],
    ["సూర్య / చంద్ర రాశి", `${p.sunRashi} / ${p.moonRashi}`],
  ];
  return (
    <section className="rb-pan-detail" aria-labelledby="pan-day" aria-live="polite">
      <p className="rb-pan-detail__kicker">శ్రీ {p.samvatsara} నామ సంవత్సరం</p>
      <h2 id="pan-day" className="rb-pan-detail__date">
        {d.getDate()} {MONTH_TE[d.getMonth()]} {d.getFullYear()}
        <span>{VARA_FULL[d.getDay()]} · {p.varaLong}</span>
      </h2>
      {x.marks.length > 0 && (
        <ul className="rb-pan-detail__marks">
          {x.marks.map((m) => (
            <li key={m.name} className={`rb-pan-tag is-${m.kind}`} title={m.note}>
              {m.name}<span className="rb-sr-only"> ({MARK_LABEL[m.kind]})</span>
            </li>
          ))}
        </ul>
      )}
      <div className="rb-pan-sun">
        <span><SunriseIcon size={20} aria-hidden="true" /> సూర్యోదయం <strong>{p.sunrise}</strong></span>
        <span><SunsetIcon size={20} aria-hidden="true" /> సూర్యాస్తమయం <strong>{p.sunset}</strong></span>
      </div>
      <dl className="rb-pan-rows">
        {rows.map(([k, v]) => (
          <div key={k}>
            <dt>{k}</dt>
            <dd>{v}</dd>
          </div>
        ))}
      </dl>
      <h3 className="rb-pan-h3 is-bad"><AlertIcon size={18} aria-hidden="true" /> వదిలివేయవలసిన సమయాలు</h3>
      <dl className="rb-pan-rows is-bad">
        <div><dt>రాహుకాలం</dt><dd>{p.rahuKaal}</dd></div>
        <div><dt>యమగండం</dt><dd>{p.yamaGanda}</dd></div>
        <div><dt>గుళిక కాలం</dt><dd>{p.guliKaal}</dd></div>
        <div><dt>దుర్ముహూర్తం</dt><dd>{p.durmuhurtam}</dd></div>
        <div><dt>వర్జ్యం</dt><dd>{p.varjyam}</dd></div>
      </dl>
      <h3 className="rb-pan-h3 is-good"><ClockIcon size={18} aria-hidden="true" /> మంచి సమయం</h3>
      <dl className="rb-pan-rows is-good">
        <div><dt>అమృతకాలం</dt><dd>{p.amritakalam}</dd></div>
      </dl>
      <p className="rb-pan-small">{city} సూర్యోదయం ప్రకారం. ముఖ్యమైన పనులకు మీ పురోహితులను సంప్రదించండి.</p>
    </section>
  );
}

// ── పంచాంగం ఎలా లెక్కిస్తారు — వాజసనేయీ సంధ్యావందనం "పంచాంగం లెక్కింపు" గైడ్ నుంచి ──
function Guide({ x, lat, lng, city }: { x: CalDay; lat?: number; lng?: number; city: string }) {
  const p = x.p;
  const r = useMemo(() => rawAtSunrise(x.date, lat, lng), [x.date, lat, lng]);
  const tNo = Math.floor(r.diff / 12) + 1;
  const steps: { title: string; how: string; live: string }[] = [
    {
      title: "సూర్యోదయం కనుక్కోవడం",
      how: "పంచాంగం అంటే సూర్యోదయం సమయంలో ఆకాశం ఎలా ఉందో చెప్పేది. ముందు మీ ఊరి అక్షాంశం, రేఖాంశం బట్టి ఆ రోజు సూర్యోదయం లెక్కిస్తారు.",
      live: `${city}: సూర్యోదయం ${p.sunrise}, సూర్యాస్తమయం ${p.sunset}`,
    },
    {
      title: "తేదీని జూలియన్ డే (JD) గా మార్చడం",
      how: "ఖగోళ లెక్కలకు తేదీలు ఒకే సంఖ్యగా కావాలి: క్రీ.పూ. 4713 నుంచి ఎన్ని రోజులు గడిచాయో అదే జూలియన్ డే.",
      live: `సూర్యోదయం వద్ద JD ≈ ${r.jd.toFixed(3)}`,
    },
    {
      title: "సూర్య, చంద్ర రేఖాంశాలు",
      how: "సూర్యుడు రోజుకు ≈ 1°, చంద్రుడు రోజుకు ≈ 13° కదులుతారు. సూర్యుడికి 3 పదాలు, చంద్రుడికి 50 పదాల (Meeus) సూత్రం వాడతాం.",
      live: `సూర్యుడు ${r.sunT.toFixed(2)}°, చంద్రుడు ${r.moonT.toFixed(2)}° (సాయన)`,
    },
    {
      title: "అయనాంశ — నిరయన రేఖాంశం",
      how: "మన పంచాంగాలు నక్షత్రాల నేపథ్యంతో (నిరయన) లెక్కిస్తాయి. లాహిరీ అయనాంశ తీసివేస్తే నిరయన రేఖాంశం వస్తుంది.",
      live: `అయనాంశ ${r.ay.toFixed(3)}° → సూర్యుడు ${r.sunSid.toFixed(2)}°, చంద్రుడు ${r.moonSid.toFixed(2)}°`,
    },
    {
      title: "తిథి",
      how: "చంద్రుడు సూర్యుడికంటే ఎంత ముందున్నాడో (చంద్రుడు − సూర్యుడు) ఆ కోణాన్ని 12° తో భాగిస్తే తిథి. 1–15 శుక్ల పక్షం, 16–30 కృష్ణ పక్షం.",
      live: `${r.diff.toFixed(2)}° ÷ 12 → ${tNo}వ తిథి = ${p.pakshaFull} ${p.tithi} (${p.tithiEnd})`,
    },
    {
      title: "నక్షత్రం",
      how: "రాశిచక్రం 27 సమభాగాలు (ఒక్కొక్కటి 13°20′). చంద్రుడు ఏ భాగంలో ఉన్నాడో అదే నక్షత్రం.",
      live: `${r.moonSid.toFixed(2)}° ÷ 13.333 → ${Math.floor(r.moonSid / (360 / 27)) + 1}వ నక్షత్రం = ${p.nak}`,
    },
    {
      title: "యోగం",
      how: "సూర్య, చంద్ర నిరయన రేఖాంశాల మొత్తాన్ని 13°20′ తో భాగిస్తే యోగం (27 యోగాలు).",
      live: `${r.yogaSum.toFixed(2)}° ÷ 13.333 → ${Math.floor(r.yogaSum / (360 / 27)) + 1}వ యోగం = ${p.yoga}`,
    },
    {
      title: "కరణం",
      how: "తిథిలో సగం కరణం (6°). 60 కరణాల చక్రంలో 4 స్థిర కరణాలు, మిగతావి 7 పేర్లు మళ్ళీ మళ్ళీ.",
      live: `${r.diff.toFixed(2)}° ÷ 6 → ${Math.floor(r.diff / 6) + 1}వ కరణం = ${p.karana}`,
    },
    {
      title: "రాహుకాలం, యమగండం, గుళిక",
      how: "పగటి నిడివిని 8 భాగాలు చేస్తారు. వారాన్ని బట్టి ఏ భాగం రాహుకాలమో స్థిరం (ఆదివారం 8వ, సోమవారం 2వ …).",
      live: `${p.vara}: రాహుకాలం ${p.rahuKaal}`,
    },
    {
      title: "మాసం — అధిక, నిజ మాసాలు",
      how: "అమావాస్య నుంచి అమావాస్య వరకు ఒక మాసం (అమాంతం). ఆ మధ్యలో సూర్యుడు ఏ రాశిలోకి ప్రవేశిస్తాడో ఆ పేరు. సూర్యుడు రాశి మారని మాసం అధిక మాసం.",
      live: `${p.masa} మాసం · సూర్యుడు ${p.sunRashi} రాశిలో`,
    },
    {
      title: "సంవత్సరం, ఉగాది",
      how: "ఉగాది = చైత్ర శుక్ల పాడ్యమి. 60 సంవత్సరాల చక్రంలో (ప్రభవ నుంచి) శక సంవత్సరం బట్టి పేరు.",
      live: `శ్రీ ${p.samvatsara} నామ సంవత్సరం · ${p.ayana} · ${p.ritu} ఋతువు`,
    },
    {
      title: "వర్జ్యం, అమృతకాలం, దుర్ముహూర్తం",
      how: "ఇవి పట్టికల నుంచి: వర్జ్యం, అమృతకాలం నక్షత్రం మొదలైన ఎన్ని ఘటికల తర్వాతో (నక్షత్రాన్ని బట్టి); దుర్ముహూర్తం వారాన్ని బట్టి పగటి 15 ముహూర్తాల్లో ఏదో.",
      live: `వర్జ్యం ${p.varjyam} · అమృతకాలం ${p.amritakalam}`,
    },
  ];
  return (
    <section className="rb-pan-card" aria-labelledby="pan-guide">
      <h2 id="pan-guide" className="rb-pan-h2"><BookIcon size={22} aria-hidden="true" /> పంచాంగం ఎలా లెక్కిస్తారు?</h2>
      <p className="rb-pan-help">
        పై క్యాలెండర్‌లో ఎంచుకున్న రోజుకే ({x.date.getDate()} {MONTH_TE[x.date.getMonth()]} {x.date.getFullYear()}) ప్రతి దశ ఫలితం.
        ఏ దశ నొక్కినా వివరం తెరుచుకుంటుంది.
      </p>
      <ol className="rb-pan-steps">
        {steps.map((s, i) => (
          <li key={s.title}>
            <details className="rb-pan-step">
              <summary>
                <span className="rb-pan-step__n" aria-hidden="true">{i + 1}</span>
                <span className="rb-pan-step__t">{s.title}</span>
              </summary>
              <p className="rb-pan-step__how">{s.how}</p>
              <p className="rb-pan-step__live"><MoonIcon size={16} aria-hidden="true" /> ఈ రోజు: {s.live}</p>
            </details>
          </li>
        ))}
      </ol>
      <p className="rb-pan-small">
        సూత్రాలు: వాజసనేయీ సంధ్యావందనం పంచాంగం (Meeus ఖగోళ సూత్రాలు, లాహిరీ అయనాంశ). ఖచ్చితత్వం కోసం ముద్రిత పంచాంగంతో పోల్చుకోండి.
      </p>
    </section>
  );
}
