"use client";

import EmojiIcon from "@/app/components/EmojiIcon";
// మన తిథులు: పుట్టినరోజు, పెళ్ళిరోజు, పెద్దల స్మరణ, ఇతర శుభదినాలు — తెలుగు తిథి ప్రకారం
// ఏ సంవత్సరం నుంచైనా ఎన్ని సంవత్సరాలకైనా తేదీలు · ఫోన్ calendar లోకి (.ics) · backup / restore.
// అన్నీ ఈ పరికరంలోనే — పేర్లు, తేదీలు ఏ server కీ వెళ్ళవు.
// లెక్కల engine: lib/tithulu (వాజసనేయీ సంధ్యావందనం పంచాంగం నుంచి). Inline styles లేవు — globals.css §19 (rb-tithi-*).
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { calcForDate, tithiAtTime } from "@/lib/panchangam/engine";
import { ALL_PLACES, isIndiaTime, placesForDevice } from "@/lib/panchangam/places";
import {
  MASAS, PAKSHAS, TITHIS_15, KINDS, KIND_ORDER, CITIES, KEY, tithiName, tithiDates, tithiFromDate, kindOf,
  savedLocation, saveLocation, loadEntries, saveEntries,
  type TithiEntry, type TithiDate, type TithiKind, type Loc,
} from "@/lib/tithulu/tithulu";
import { buildIcs, downloadText, type IcsEvent } from "@/lib/tithulu/ics";

const WEEK = ["ఆదివారం", "సోమవారం", "మంగళవారం", "బుధవారం", "గురువారం", "శుక్రవారం", "శనివారం"];
const MONTHS = ["జనవరి", "ఫిబ్రవరి", "మార్చి", "ఏప్రిల్", "మే", "జూన్", "జూలై", "ఆగస్టు", "సెప్టెంబర్", "అక్టోబర్", "నవంబర్", "డిసెంబర్"];
/** ఎన్ని సంవత్సరాలు చూపించాలి */
const SPANS = [1, 5, 10, 20, 30];

const fmtDate = (d: Date) => `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}, ${WEEK[d.getDay()]}`;
const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const entryLabel = (e: Pick<TithiEntry, "masa" | "paksha" | "tithi">) =>
  `${MASAS[e.masa]} ${PAKSHAS[e.paksha]} ${tithiName(e.paksha, e.tithi)}`;
const daysUntil = (d: Date) => {
  const t = new Date();
  return Math.round((new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime() - new Date(t.getFullYear(), t.getMonth(), t.getDate()).getTime()) / 864e5);
};
/** లెక్క పూర్తయ్యేలోపు పేజీ బిగుసుకోకుండా */
const later = <T,>(fn: () => T) => new Promise<T>((res) => setTimeout(() => res(fn()), 20));

type Range = { from: number; span: number };
const rangeEnd = (r: Range) => r.from + r.span - 1;
const rangeLabel = (r: Range) => (r.span === 1 ? `${r.from}` : `${r.from}–${rangeEnd(r)}`);

export default function TithuluMala() {
  const [ready, setReady] = useState(false);
  const [loc, setLoc] = useState<Loc>(null);
  const [entries, setEntries] = useState<TithiEntry[]>([]);
  // ఈ సంవత్సరం నుంచి 10 సంవత్సరాలు; ఏ సంవత్సరం నుంచైనా మార్చుకోవచ్చు.
  // ఈ సంవత్సరం పరికరంలోనే తెలుస్తుంది (prerender లో తేదీ వాడకూడదు) — అప్పటిదాకా 0.
  const [range, setRange] = useState<Range>({ from: 0, span: 10 });
  const [dates, setDates] = useState<Record<string, TithiDate[]>>({});
  const rangeKey = `${range.from}+${range.span}`;

  useEffect(() => {
    setLoc(savedLocation());
    setEntries(loadEntries());
    setRange((r) => ({ ...r, from: new Date().getFullYear() }));
    setReady(true);
  }, []);

  // ప్రతి తిథికి ఎంచుకున్న కాలంలో తేదీలు (ఒక్కొక్కటిగా, పేజీ బిగుసుకోకుండా)
  useEffect(() => {
    if (!ready || !range.from) return;
    let stop = false;
    try {
    (async () => {
      for (const e of entries) {
        if (stop) return;
        const k = `${e.id}@${rangeKey}`;
        if (dates[k]) continue;
        const list = await later(() => tithiDates(e, range.from, rangeEnd(range), loc));
        if (!stop) setDates((m) => ({ ...m, [k]: list }));
      }
    })().catch((err) => console.error("[tithulu] తేదీల లెక్క విఫలం", err));
    } catch (err) {
      console.error("[tithulu] తేదీల లెక్క విఫలం", err);
    }
    return () => { stop = true; };
  }, [ready, entries, loc, dates, range, rangeKey]);

  const update = (list: TithiEntry[]) => {
    setEntries(list);
    saveEntries(list);
  };
  const datesOf = (e: TithiEntry) => dates[`${e.id}@${rangeKey}`];
  const changeLoc = (l: Loc) => {
    setLoc(l);
    saveLocation(l);
    setDates({}); // సూర్యోదయం మారింది — మళ్ళీ లెక్కించాలి
  };

  return (
    <main className="rb-container rb-container--narrow rb-tithi">
      <header className="rb-tithi__head">
        <h1 className="rb-tithi__title"><EmojiIcon e="🌼" />మన తిథులు</h1>
        <p className="rb-tithi__lead">
          పుట్టినరోజు, పెళ్ళిరోజు, పెద్దల స్మరణ — తెలుగు తిథి ప్రకారం ప్రతి సంవత్సరం ఏ తేదీకి వస్తుందో తెలుసుకోండి.
          ఫోన్ calendar లోకి గుర్తులు కూడా. పేర్లు, తేదీలు ఏ server కీ వెళ్ళవు — అన్నీ మీ పరికరంలోనే.
        </p>
      </header>

      {range.from ? (
        <>
          <RangePicker range={range} onChange={setRange} loc={loc} onLoc={changeLoc} />
          <TithiSection ready={ready} loc={loc} range={range} entries={entries} datesOf={datesOf} onChange={update} />
          <CalendarSection ready={ready} loc={loc} range={range} entries={entries} datesOf={datesOf} />
          <ListFileSection entries={entries} onChange={update} />
        </>
      ) : (
        <p className="rb-tithi__small" role="status">సిద్ధం చేస్తోంది…</p>
      )}
    </main>
  );
}

/* ───────────── కాలం: ఏ సంవత్సరం నుంచి, ఎన్ని సంవత్సరాలు ───────────── */

function RangePicker({ range, onChange, loc, onLoc }: { range: Range; onChange: (r: Range) => void; loc: Loc; onLoc: (l: Loc) => void }) {
  const ids = useId();
  const now = new Date().getFullYear();
  // గతం (పాత తేదీలు సరిచూసుకోవడానికి) నుంచి భవిష్యత్తు వరకు
  const years = useMemo(() => Array.from({ length: 81 }, (_, i) => now - 30 + i), [now]);
  return (
    <div className="rb-tithi-range" role="group" aria-labelledby={`${ids}-l`}>
      <span id={`${ids}-l`} className="rb-tithi-range-label">ఏ కాలానికి:</span>
      <label className="rb-tithi-field">
        <span>నుంచి</span>
        <select value={range.from} onChange={(e) => onChange({ ...range, from: Number(e.target.value) })}>
          {years.map((y) => <option key={y} value={y}>{y}{y === now ? " (ఈ ఏడాది)" : ""}</option>)}
        </select>
      </label>
      <label className="rb-tithi-field">
        <span>ఎన్ని సంవత్సరాలు</span>
        <select value={range.span} onChange={(e) => onChange({ ...range, span: Number(e.target.value) })}>
          {SPANS.map((n) => <option key={n} value={n}>{n}</option>)}
        </select>
      </label>
      <label className="rb-tithi-field">
        <span>ఊరు (సూర్యోదయం కోసం)</span>
        <select
          value={loc?.city && ALL_PLACES.some((x) => x.city === loc.city) ? loc.city : !loc ? CITIES[0].city : "__me"}
          onChange={(e) => {
            const c = ALL_PLACES.find((x) => x.city === e.target.value);
            onLoc(!c || (isIndiaTime() && c.city === CITIES[0].city) ? null : { city: c.city, lat: c.lat, lng: c.lng });
          }}
        >
          {!isIndiaTime() && placesForDevice().length > 0 && (
            <optgroup label="మీ ప్రాంతం">
              {placesForDevice().map((c) => <option key={c.city} value={c.city}>{c.city}</option>)}
            </optgroup>
          )}
          <optgroup label={isIndiaTime() ? "ఊర్లు" : "భారత్"}>
            {CITIES.map((c) => <option key={c.city} value={c.city}>{c.city}</option>)}
          </optgroup>
          {loc?.city && !ALL_PLACES.some((x) => x.city === loc.city) && <option value="__me">{loc.city}</option>}
        </select>
      </label>
      {range.from !== now && (
        <button type="button" className="rb-tithi-btn" onClick={() => onChange({ ...range, from: now })}>ఈ ఏడాది నుంచి</button>
      )}
    </div>
  );
}

/* ───────────── 1. మన తిథులు ───────────── */

function TithiSection({
  ready, loc, range, entries, datesOf, onChange,
}: {
  ready: boolean; loc: Loc; range: Range; entries: TithiEntry[];
  datesOf: (e: TithiEntry) => TithiDate[] | undefined; onChange: (l: TithiEntry[]) => void;
}) {
  const ids = useId();
  const [kind, setKind] = useState<TithiKind>("janma");
  const [name, setName] = useState("");
  const [masa, setMasa] = useState(0);
  const [paksha, setPaksha] = useState(0);
  const [tithi, setTithi] = useState(0);
  const [fromDate, setFromDate] = useState("");
  const [fromTime, setFromTime] = useState("");
  const [found, setFound] = useState<{ label: string; adhika: boolean } | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const [confirmDel, setConfirmDel] = useState<string | null>(null);
  const K = KINDS[kind];

  const add = () => {
    const e: TithiEntry = { id: Date.now().toString(36), name: name.trim() || K.short, kind, masa, paksha, tithi };
    onChange([...entries, e]);
    setName("");
    setFound(null);
  };

  const findTithi = () => {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(fromDate);
    if (!m) return;
    const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
    const t = /^(\d{2}):(\d{2})$/.exec(fromTime);
    const r = tithiFromDate(d, t ? Number(t[1]) + Number(t[2]) / 60 : null, loc, kind);
    setMasa(r.masa);
    setPaksha(r.paksha);
    setTithi(r.tithi);
    setFound({ label: entryLabel(r), adhika: r.adhika });
  };

  return (
    <section className="rb-tithi-card" aria-labelledby={`${ids}-h`}>
      <h2 id={`${ids}-h`} className="rb-tithi-h2"><EmojiIcon e="📿" />తిథి జోడించండి</h2>
      <p className="rb-tithi-help">
        మాసం, పక్షం, తిథి ఒక్కసారి ఇవ్వండి — {rangeLabel(range)} లో ప్రతి సంవత్సరం ఏ తేదీకి వస్తుందో చూపిస్తుంది.
      </p>

      <fieldset className="rb-tithi-kinds">
        <legend>ఏ తిథి</legend>
        {KIND_ORDER.map((k) => (
          <label key={k} className={`rb-tithi-kind${kind === k ? " is-on" : ""}`}>
            <input type="radio" name={`${ids}-kind`} value={k} checked={kind === k} onChange={() => { setKind(k); setFound(null); }} />
            <EmojiIcon e={KINDS[k].icon} /> {KINDS[k].label}
          </label>
        ))}
      </fieldset>

      <div className="rb-tithi-form">
        <label className="rb-tithi-field rb-tithi-wide">
          <span>ఎవరి కోసం (ఐచ్ఛికం)</span>
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder={K.whoHint} maxLength={40} />
        </label>
        <label className="rb-tithi-field">
          <span>మాసం</span>
          <select value={masa} onChange={(e) => setMasa(Number(e.target.value))}>
            {MASAS.map((m, i) => <option key={m} value={i}>{m}</option>)}
          </select>
        </label>
        <label className="rb-tithi-field">
          <span>పక్షం</span>
          <select value={paksha} onChange={(e) => setPaksha(Number(e.target.value))}>
            {PAKSHAS.map((p, i) => <option key={p} value={i}>{p} పక్షం</option>)}
          </select>
        </label>
        <label className="rb-tithi-field">
          <span>తిథి</span>
          <select value={tithi} onChange={(e) => setTithi(Number(e.target.value))}>
            {[...TITHIS_15, tithiName(paksha, 14)].map((t, i) => <option key={i} value={i}>{t}</option>)}
          </select>
        </label>
        <button type="button" className="rb-tithi-btn rb-tithi-primary" onClick={add} disabled={!ready}>
          ＋ జోడించు
        </button>
      </div>

      <details className="rb-tithi-details">
        <summary>తిథి తెలియదా? {K.fromDate} నుంచి కనుక్కోండి</summary>
        <div className="rb-tithi-form">
          <label className="rb-tithi-field">
            <span>{K.fromDate}</span>
            <input type="date" value={fromDate} onChange={(e) => setFromDate(e.target.value)} min="1900-01-01" max={iso(new Date())} />
          </label>
          <label className="rb-tithi-field">
            <span>సమయం (తెలిస్తే)</span>
            <input type="time" value={fromTime} onChange={(e) => setFromTime(e.target.value)} />
          </label>
          <button type="button" className="rb-tithi-btn" onClick={findTithi} disabled={!ready || !fromDate}>
            తిథి కనుక్కో
          </button>
        </div>
        {found && (
          <p className="rb-tithi-found" role="status">
            ఆ సమయంలో తిథి: <strong>{found.label}</strong>
            {found.adhika && " (అధిక మాసం — ప్రతి ఏడాది నిజ మాసంలో వస్తుంది)"} — పైన నింపాను, సరిచూసుకుని &quot;జోడించు&quot; నొక్కండి.
          </p>
        )}
        <p className="rb-tithi-small">
          సమయం ఇవ్వకపోతే {K.rule === "udaya" ? "ఆ రోజు సూర్యోదయ సమయంలో ఉన్న" : "ఆ రోజు మధ్యాహ్నం 12 గంటల"} తిథి తీసుకుంటాను.
        </p>
      </details>

      {entries.length > 0 && (
        <ul className="rb-tithi-list">
          {entries.map((e) => {
            const k = KINDS[kindOf(e)];
            const list = datesOf(e);
            const next = list?.find((x) => x.date && daysUntil(x.date) >= 0);
            const n = next?.date ? daysUntil(next.date) : null;
            return (
              <li key={e.id} className="rb-tithi-entry">
                <div className="rb-tithi-entry-head">
                  <div>
                    <p className="rb-tithi-entry-name"><EmojiIcon e={k.icon} /> {e.name}</p>
                    <p className="rb-tithi-entry-tithi">{k.short} · {entryLabel(e)}</p>
                  </div>
                  {confirmDel === e.id ? (
                    <span className="rb-tithi-del-confirm">
                      <button type="button" className="rb-tithi-btn rb-tithi-danger" onClick={() => { onChange(entries.filter((x) => x.id !== e.id)); setConfirmDel(null); }}>తీసేయి</button>
                      <button type="button" className="rb-tithi-btn" onClick={() => setConfirmDel(null)}>వద్దు</button>
                    </span>
                  ) : (
                    <button type="button" className="rb-tithi-icon-btn" aria-label={`${e.name} తీసేయి`} onClick={() => setConfirmDel(e.id)}><EmojiIcon e="✕" /></button>
                  )}
                </div>

                {!list ? (
                  <p className="rb-tithi-small" role="status">లెక్కిస్తోంది…</p>
                ) : next?.date ? (
                  <p className="rb-tithi-next">
                    తదుపరి: <strong>{fmtDate(next.date)}</strong>
                    <span className="rb-tithi-in">{n === 0 ? "ఈరోజే" : n === 1 ? "రేపు" : `${n} రోజుల్లో`}</span>
                  </p>
                ) : (
                  <p className="rb-tithi-small">{rangeLabel(range)} లో రాబోయే తేదీ లేదు.</p>
                )}
                {next?.note && <p className="rb-tithi-warn"><EmojiIcon e="⚠" />{next.note}</p>}

                {list && list.length > 0 && (
                  <>
                    <button type="button" className="rb-tithi-link" aria-expanded={open === e.id} onClick={() => setOpen(open === e.id ? null : e.id)}>
                      {open === e.id ? "▲ దాచు" : `▼ ${rangeLabel(range)} అన్ని తేదీలు`}
                    </button>
                    {open === e.id && (
                      <table className="rb-tithi-table">
                        <thead><tr><th scope="col">సంవత్సరం</th><th scope="col">తేదీ</th></tr></thead>
                        <tbody>
                          {list.map((x, i) => (
                            <tr key={i} className={x.date && next?.date && iso(x.date) === iso(next.date) ? "is-next" : ""}>
                              <td>{x.year}</td>
                              <td>
                                {x.date ? fmtDate(x.date) : "—"}
                                {x.note && <span className="rb-tithi-warn-inline"> <EmojiIcon e="⚠" />{x.note}</span>}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    )}
                  </>
                )}
              </li>
            );
          })}
        </ul>
      )}

      <p className="rb-tithi-small">
        నియమం: జన్మ, వివాహ, ఇతర తిథులు <strong>సూర్యోదయ తిథి</strong> ప్రకారం (రెండు రోజులూ ఉంటే మొదటి రోజు).
        పెద్దల స్మరణ తిథి <strong>అపరాహ్ణ కాలంలో</strong> (పగలు 5 భాగాల్లో 4వది) ఉన్న రోజు; రెండు రోజులూ ఉంటే ఎక్కువ సేపు ఉన్న రోజు.
        అధిక మాసం వస్తే నిజ మాసంలోనే. {`${loc?.city ?? "హైదరాబాద్"} సూర్యోదయం ఆధారంగా`} లెక్కించినది —
        మీ కుటుంబ సంప్రదాయం, పురోహితుని నిర్ణయమే ప్రధానం.
      </p>
    </section>
  );
}

/* ───────────── 2. ఫోన్ calendar (.ics) ───────────── */

type Extra = "ekadashi" | "purnima" | "amavasya";
type CalKind = "tithulu" | Extra;
const KIND_TE: Record<Extra, string> = { ekadashi: "ఏకాదశి", purnima: "పౌర్ణమి", amavasya: "అమావాస్య" };
const TARGETS: Record<Extra, number[]> = { ekadashi: [10, 25], purnima: [14], amavasya: [29] };

/**
 * సూర్యోదయ తిథి ప్రకారం (10 సం. క్యాలెండర్ లాగే). రెండు సూర్యోదయాల్లో వస్తే మొదటి రోజు.
 * ఏ సూర్యోదయాన్నీ తాకని తిథి (క్షయం) ని వదలకుండా, అది నడిచిన రోజున "తిథి క్షయం" అని చూపిస్తాం.
 */
function tithiDays(year: number, kinds: Extra[], loc: Loc): IcsEvent[] {
  const out: IcsEvent[] = [];
  const srIdx = (d: Date) => {
    const p = calcForDate(d, loc?.lat, loc?.lng) as { srH: number; masa: string };
    const at = new Date(d.getFullYear(), d.getMonth(), d.getDate(), 0, 0, 0);
    return { t: tithiAtTime(new Date(at.getTime() + p.srH * 3600000)).tIdx, masa: p.masa };
  };
  let prev = srIdx(new Date(year, 0, 0));
  let cur = srIdx(new Date(year, 0, 1));
  for (let d = new Date(year, 0, 1); d.getFullYear() === year; d.setDate(d.getDate() + 1)) {
    const next = srIdx(new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1));
    for (const k of kinds) {
      for (const T of TARGETS[k]) {
        const starts = cur.t === T && prev.t !== T;
        // ఈ రోజు సూర్యోదయం T కి ముందు తిథి, రేపు సూర్యోదయం T తర్వాతిది → T ఈ రోజే మొదలై ముగిసింది
        const kshaya = (T - cur.t + 30) % 30 === 1 && (next.t - cur.t + 30) % 30 === 2;
        if (!starts && !kshaya) continue;
        const pk = T < 15 ? "శుక్ల" : "కృష్ణ";
        out.push({
          uid: `${k}-${iso(d)}`,
          date: new Date(d),
          title: `${k === "ekadashi" ? `${pk} ` : ""}${KIND_TE[k]}${kshaya ? " (తిథి క్షయం)" : ""} · ${cur.masa}`,
          description: kshaya
            ? "ఈ తిథి ఏ సూర్యోదయాన్నీ తాకలేదు — వ్రత దినం కోసం పండుగల క్యాలెండర్ / పురోహితుని చూడండి"
            : "సూర్యోదయ తిథి ప్రకారం — రత్నాలబాల",
        });
      }
    }
    prev = cur;
    cur = next;
  }
  return out;
}

function CalendarSection({ ready, loc, range, entries, datesOf }: {
  ready: boolean; loc: Loc; range: Range; entries: TithiEntry[]; datesOf: (e: TithiEntry) => TithiDate[] | undefined;
}) {
  const ids = useId();
  const years = useMemo(() => Array.from({ length: range.span }, (_, i) => range.from + i), [range]);
  const [year, setYear] = useState<number | "all">("all");
  const [kinds, setKinds] = useState<Record<CalKind, boolean>>({ tithulu: true, ekadashi: true, purnima: false, amavasya: false });
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const tithuluReady = entries.every((e) => datesOf(e));

  // కాలం మారితే ఎంచుకున్న సంవత్సరం ఆ కాలంలో లేకపోతే "అన్నీ"
  useEffect(() => {
    if (year !== "all" && !years.includes(year)) setYear("all");
  }, [years, year]);

  const make = async () => {
    setBusy(true);
    setMsg(null);
    const yrs = year === "all" ? years : [year];
    const events: IcsEvent[] = [];
    if (kinds.tithulu) {
      for (const e of entries) {
        const k = KINDS[kindOf(e)];
        for (const x of datesOf(e) ?? []) {
          if (!x.date || !yrs.includes(x.date.getFullYear())) continue;
          events.push({
            uid: `tithi-${e.id}-${iso(x.date)}`,
            date: x.date,
            title: `${k.icon} ${k.title(e.name)} (${entryLabel(e)})`,
            description: x.note ? x.note : `${k.rule === "udaya" ? "సూర్యోదయ" : "అపరాహ్ణ"} తిథి ప్రకారం — రత్నాలబాల`,
            remindDayBefore: true,
          });
        }
      }
    }
    const tk = (["ekadashi", "purnima", "amavasya"] as const).filter((k) => kinds[k]);
    if (tk.length) for (const y of yrs) events.push(...(await later(() => tithiDays(y, [...tk], loc))));
    events.sort((a, b) => a.date.getTime() - b.date.getTime());
    if (!events.length) {
      setMsg("ఎంచుకున్న వాటిలో ఏ తేదీలూ లేవు.");
    } else {
      downloadText(buildIcs(events), `ratnalabala-tithulu-${year === "all" ? rangeLabel(range) : year}.ics`, "text/calendar;charset=utf-8");
      setMsg(`${events.length} గుర్తులతో file తయారైంది. దాన్ని తెరిస్తే మీ calendar లోకి చేరుతాయి.`);
    }
    setBusy(false);
  };

  const box = (k: CalKind, label: string) => (
    <label className="rb-tithi-check">
      <input type="checkbox" checked={kinds[k]} onChange={(e) => setKinds({ ...kinds, [k]: e.target.checked })} />
      {label}
    </label>
  );

  return (
    <section className="rb-tithi-card" aria-labelledby={`${ids}-h`}>
      <h2 id={`${ids}-h`} className="rb-tithi-h2"><EmojiIcon e="📅" />ఫోన్ calendar లోకి</h2>
      <p className="rb-tithi-help">ఒక file డౌన్‌లోడ్ అవుతుంది. దాన్ని తెరిస్తే Google / ఫోన్ calendar లోకి చేరుతాయి — గుర్తులు అక్కడి నుంచే వస్తాయి.</p>

      <div className="rb-tithi-form">
        <label className="rb-tithi-field">
          <span>సంవత్సరం</span>
          <select value={year} onChange={(e) => setYear(e.target.value === "all" ? "all" : Number(e.target.value))}>
            {years.length > 1 && <option value="all">{rangeLabel(range)} అన్నీ</option>}
            {years.map((y) => <option key={y} value={y}>{y}</option>)}
          </select>
        </label>
        <fieldset className="rb-tithi-checks">
          <legend>ఏవి</legend>
          {box("tithulu", `మన తిథులు (${entries.length})`)}
          {box("ekadashi", "ఏకాదశులు")}
          {box("purnima", "పౌర్ణమిలు")}
          {box("amavasya", "అమావాస్యలు")}
        </fieldset>
        <button type="button" className="rb-tithi-btn rb-tithi-primary" onClick={make} disabled={!ready || busy || (kinds.tithulu && !tithuluReady)}>
          {busy ? "తయారవుతోంది…" : "calendar file"}
        </button>
      </div>
      {msg && <p className="rb-tithi-found" role="status">{msg}</p>}
      <p className="rb-tithi-small">
        మన తిథులకు ముందు రోజు సాయంత్రం గుర్తు వస్తుంది. ఏకాదశి / పౌర్ణమి / అమావాస్య సూర్యోదయ తిథి ప్రకారం;
        వ్రత నిర్ణయానికి మీ పంచాంగం / పురోహితుని చూడండి.
      </p>
    </section>
  );
}

/* ───────────── 3. జాబితా file — కొత్త ఫోన్‌కి / వేరే వాళ్ళకి ───────────── */

function ListFileSection({ entries, onChange }: { entries: TithiEntry[]; onChange: (l: TithiEntry[]) => void }) {
  const ids = useId();
  const fileRef = useRef<HTMLInputElement>(null);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const save = () => {
    const file = { app: "ratnalabala", key: KEY, version: 1, created: new Date().toISOString(), entries };
    downloadText(JSON.stringify(file, null, 1), `ratnalabala-tithulu-${iso(new Date())}.json`, "application/json");
    setMsg({ ok: true, text: `${entries.length} తిథులతో file తయారైంది. Drive / WhatsApp లో మీకు మీరే దాచుకోండి.` });
  };

  const load = async (f: File | undefined) => {
    setMsg(null);
    if (!f) return;
    try {
      if (f.size > 1024 * 1024) throw new Error("ఈ file చాలా పెద్దది.");
      const obj = JSON.parse(await f.text()) as { app?: string; entries?: unknown };
      const list = Array.isArray(obj?.entries) ? obj.entries : null;
      const ok = (x: unknown): x is TithiEntry => {
        const e = x as TithiEntry;
        return !!e && typeof e.id === "string" && typeof e.name === "string" &&
          Number.isInteger(e.masa) && e.masa >= 0 && e.masa < 12 &&
          (e.paksha === 0 || e.paksha === 1) && Number.isInteger(e.tithi) && e.tithi >= 0 && e.tithi < 15 &&
          (e.kind === undefined || e.kind in KINDS);
      };
      if (obj?.app !== "ratnalabala" || !list || !list.every(ok)) throw new Error("ఇది మన తిథుల file కాదు.");
      // ఉన్నవి అలాగే; కొత్తవి మాత్రమే చేరుస్తాం
      const have = new Set(entries.map((e) => e.id));
      const add = list.filter((e) => !have.has(e.id)).map((e) => ({ ...e, name: e.name.slice(0, 40) }));
      onChange([...entries, ...add]);
      setMsg({ ok: true, text: add.length ? `${add.length} తిథులు చేరాయి.` : "ఈ file లోని తిథులన్నీ ఇప్పటికే ఉన్నాయి." });
    } catch (err) {
      console.error("[tithulu] జాబితా file చదవలేకపోయాం", err);
      setMsg({ ok: false, text: err instanceof SyntaxError ? "ఇది సరైన file కాదు." : (err as Error).message });
    } finally {
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  return (
    <section className="rb-tithi-card" aria-labelledby={`${ids}-h`}>
      <h2 id={`${ids}-h`} className="rb-tithi-h2"><EmojiIcon e="💾" />జాబితా దాచుకోండి</h2>
      <p className="rb-tithi-help">కొత్త ఫోన్‌కి మారుతున్నారా, లేదా ఇంట్లో వాళ్ళకి ఇవ్వాలా? మీ తిథుల జాబితా ఒక file గా — మళ్ళీ అదే file తో తెచ్చుకోవచ్చు.</p>
      <div className="rb-tithi-form">
        <button type="button" className="rb-tithi-btn rb-tithi-primary" onClick={save} disabled={!entries.length}><EmojiIcon e="⬇" />జాబితా file</button>
        <input ref={fileRef} type="file" accept="application/json,.json" className="rb-sr-only" id={`${ids}-file`} onChange={(e) => load(e.target.files?.[0])} />
        <label htmlFor={`${ids}-file`} className="rb-tithi-btn"><EmojiIcon e="📂" />file నుంచి తెచ్చుకోండి</label>
      </div>
      {msg && <p className={msg.ok ? "rb-tithi-found" : "rb-tithi-warn"} role="status">{msg.text}</p>}
    </section>
  );
}
