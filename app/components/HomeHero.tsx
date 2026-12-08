"use client";

/* ═══════════════════════════════════════════════════════════════
   ముంగిలి పై భాగం (మెనూ కిందే, చాట్ / క్లాసిక్ రెండింటిలోనూ)

   ┌ కవి బొమ్మ ┐  రత్నాలబాల — పద్యాలవాల — భావాలమాల   ┌ కవి బొమ్మ ┐
   │ (ఎడమ)    │  ━━━ కాషాయం ☸ తెలుపు ☸ ఆకుపచ్చ ━━━   │ (కుడి)    │
   └──────────┘  « సంస్కృతంబులోని చక్కెర పాకంబు … »  └──────────┘
                 🕰 తెలుగు గడియారం + పంచాంగం (మధ్యలో)

   • శీర్షిక మూడు మాటలు త్రివర్ణంలో (కాషాయం · నీలం చక్రం · ఆకుపచ్చ)
   • పద్యం ఎప్పుడూ కదులుతూ (marquee) — మౌస్ పెడితే / Tab తో ఆగుతుంది; కదలిక తగ్గించమన్నవారికి నిలకడగా
   • గడియారం: తెలుగు అంకెలు (౧ ౨ ౩), కింద చిన్నగా English అంకెలు (నేర్చుకోవడానికి);
     నొక్కితే అంకెలు మారతాయి. సూర్యోదయం నుంచి ఘడియలు · విఘడియలు, తిథి, నక్షత్రం
   • పేజీ ఎన్ని సెకన్లలో తెరుచుకుందో చిన్నగా
   • సమయం browser లోనే — server HTML లో ఖాళీ పలక (hydration తేడా లేదు)
   ═══════════════════════════════════════════════════════════════ */

import { useEffect, useState } from "react";
import { todayPanchang } from "@/lib/panchangam/todayCached";
import { toTeluguDigits } from "@/lib/teluguDigits";

const POEM = [
  "సంస్కృతంబులోని చక్కెర పాకంబు",
  "అరవ భాషలోని అమృత రాశి",
  "కన్నడంబులోని కస్తూరి వాసన",
  "కలిసిపోయె తేట తెలుగునందు !",
];

const TE_NUMS = ["౧౨", "౧", "౨", "౩", "౪", "౫", "౬", "౭", "౮", "౯", "౧౦", "౧౧"];

/** అశోక చక్రం: 24 ఆకులు */
function Chakra({ size = 22 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="-12 -12 24 24" aria-hidden="true" focusable="false" className="rb-hh__chakra">
      <circle r="10.5" fill="none" stroke="#0b3a8c" strokeWidth="1.6" />
      <circle r="1.8" fill="#0b3a8c" />
      {Array.from({ length: 24 }, (_, i) => (
        <line key={i} x1="0" y1="0" x2="0" y2="-10" stroke="#0b3a8c" strokeWidth=".7" transform={`rotate(${i * 15})`} />
      ))}
    </svg>
  );
}

function dayPart(h: number) {
  if (h < 4) return "రాత్రి";
  if (h < 12) return "ఉదయం";
  if (h < 16) return "మధ్యాహ్నం";
  if (h < 19) return "సాయంత్రం";
  return "రాత్రి";
}

function TeluguClock() {
  const [now, setNow] = useState<Date | null>(null);
  const [te, setTe] = useState(true);

  useEffect(() => {
    setNow(new Date());
    let id = 0;
    const start = () => {
      window.clearInterval(id);
      if (document.visibilityState === "visible") id = window.setInterval(() => setNow(new Date()), 1000);
    };
    const onVis = () => {
      setNow(new Date());
      start();
    };
    start();
    document.addEventListener("visibilitychange", onVis);
    return () => {
      window.clearInterval(id);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, []);

  if (!now) return <div className="rb-clock rb-clock--wait" aria-hidden="true" />;

  let p: ReturnType<typeof todayPanchang> | null = null;
  try {
    p = todayPanchang(now);
  } catch {
    p = null;
  }

  const h = now.getHours();
  const m = now.getMinutes();
  const s = now.getSeconds();
  const h12 = h % 12 || 12;
  const pad = (n: number) => String(n).padStart(2, "0");
  const en = `${h12}:${pad(m)}:${pad(s)}`;
  const num = (x: string) => (te ? toTeluguDigits(x) : x);

  // సూర్యోదయం నుంచి ఘడియలు: 1 ఘడియ = 24 నిమిషాలు, 1 విఘడియ = 24 సెకన్లు
  let ghadi = "";
  if (p) {
    const hoursNow = h + m / 60 + s / 3600;
    let since = hoursNow - p.srH;
    if (since < 0) since += 24; // సూర్యోదయానికి ముందు: నిన్నటి సూర్యోదయం నుంచి
    const vig = Math.floor((since * 3600) / 24);
    ghadi = `${num(String(Math.floor(vig / 60)))} ఘడియలు ${num(String(vig % 60))} విఘడియలు`;
  }

  const hourDeg = (h % 12) * 30 + m * 0.5;
  const minDeg = m * 6 + s * 0.1;
  const secDeg = s * 6;

  return (
    <div className="rb-clock">
      <button
        type="button"
        className="rb-clock__face-btn"
        onClick={() => setTe((v) => !v)}
        aria-label={`తెలుగు గడియారం: ${dayPart(h)} ${en}. నొక్కితే ${te ? "English" : "తెలుగు"} అంకెలు`}
        title={te ? "నొక్కండి: English అంకెలు" : "నొక్కండి: తెలుగు అంకెలు"}
      >
        <svg viewBox="-60 -60 120 120" className="rb-clock__face" aria-hidden="true" focusable="false">
          <circle r="57" className="rb-clock__rim" />
          <circle r="52" className="rb-clock__dial" />
          {TE_NUMS.map((t, i) => {
            const a = (i * 30 * Math.PI) / 180;
            const x = Math.sin(a) * 41;
            const y = -Math.cos(a) * 41;
            return (
              <g key={i}>
                <text x={x} y={y + 4} textAnchor="middle" className="rb-clock__te">{te ? t : String(i === 0 ? 12 : i)}</text>
                <text x={Math.sin(a) * 29} y={-Math.cos(a) * 29 + 2.5} textAnchor="middle" className="rb-clock__en">{te ? String(i === 0 ? 12 : i) : t}</text>
              </g>
            );
          })}
          <line y2="-24" className="rb-clock__h" transform={`rotate(${hourDeg})`} />
          <line y2="-36" className="rb-clock__m" transform={`rotate(${minDeg})`} />
          <line y1="8" y2="-42" className="rb-clock__s" transform={`rotate(${secDeg})`} />
          <circle r="3" className="rb-clock__pin" />
        </svg>
      </button>
      <div className="rb-clock__text">
        <p className="rb-clock__kicker">తెలుగు గడియారం</p>
        <p className="rb-clock__time" aria-live="off">
          {num(en)} <span className="rb-clock__part">{dayPart(h)}</span>
        </p>
        {te && <p className="rb-clock__en-line">({en})</p>}
        {p && (
          <>
            <p className="rb-clock__ghadi">🌅 సూర్యోదయం నుంచి {ghadi}</p>
            <p className="rb-clock__pan">
              {p.vara} · {/అమావాస్య|పౌర్ణమి/.test(p.tithi) ? p.tithi : `${p.pakshaFull} ${p.tithi}`} · {p.nak} నక్షత్రం
            </p>
            <p className="rb-clock__sun">
              సూర్యోదయం {num(p.sunrise)} · సూర్యాస్తమయం {num(p.sunset)}
            </p>
          </>
        )}
        <button type="button" className="rb-clock__toggle" onClick={() => setTe((v) => !v)} aria-pressed={!te}>
          {te ? "English అంకెలు చూపించు (123)" : "తెలుగు అంకెలు చూపించు (౧౨౩)"}
        </button>
      </div>
    </div>
  );
}

/** ఈ పేజీ ఎన్ని సెకన్లలో తెరుచుకుంది (Navigation Timing; పరికరంలోనే, ఎక్కడికీ పంపం) */
function LoadTime() {
  const [sec, setSec] = useState<string | null>(null);
  useEffect(() => {
    const read = () => {
      const nav = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
      const ms = nav && nav.domContentLoadedEventEnd > 0 ? nav.domContentLoadedEventEnd : performance.now();
      setSec((ms / 1000).toFixed(1));
    };
    if (document.readyState === "complete") read();
    else window.addEventListener("load", read, { once: true });
    return () => window.removeEventListener("load", read);
  }, []);
  if (!sec) return null;
  return (
    <p className="rb-hh__load">
      ⚡ ఈ పేజీ {toTeluguDigits(sec)} ({sec}) సెకన్లలో తెరుచుకుంది
    </p>
  );
}

/** asH1: క్లాసిక్ రూపంలో ఇదే పేజీ శీర్షిక (h1); చాట్ రూపంలో ప్రశ్న పెట్టెకు h1 ఉంది */
export default function HomeHero({ asH1 = false }: { asH1?: boolean }) {
  const Title = asH1 ? "h1" : "p";
  const [paused, setPaused] = useState(false);
  return (
    <section className="rb-hh" aria-label="రత్నాలబాల పరిచయం">
      <div className="rb-hh__inner">
        <img src="/kavi-hero.webp" alt="" width={240} height={360} className="rb-hh__kavi rb-hh__kavi--l" decoding="async" fetchPriority="low" />

        <div className="rb-hh__mid">
          <Title className="rb-hh__title" lang="te">
            <span className="rb-hh__w rb-hh__w--saffron">రత్నాలబాల</span>
            <span className="rb-hh__dash" aria-hidden="true">—</span>
            <span className="rb-hh__w rb-hh__w--navy">పద్యాలవాల</span>
            <span className="rb-hh__dash" aria-hidden="true">—</span>
            <span className="rb-hh__w rb-hh__w--green">భావాలమాల</span>
          </Title>
          <div className="rb-hh__ribbon" aria-hidden="true">
            <span className="rb-hh__band rb-hh__band--saffron" />
            <Chakra />
            <span className="rb-hh__band rb-hh__band--green" />
          </div>

          {/* పద్యం: ఎప్పుడూ కదులుతూ (రెండు సార్లు వరుసగా → అతుకు లేకుండా) */}
          <div className={`rb-hh__marquee${paused ? " is-paused" : ""}`}>
            <p className="rb-sr-only">{POEM.join(", ")}</p>
            <div className="rb-hh__track" aria-hidden="true">
              {[0, 1].map((k) => (
                <span key={k} className="rb-hh__poem">
                  {POEM.map((l) => (
                    <span key={l} className="rb-hh__line">
                      {l}
                      <span className="rb-hh__sep">✿</span>
                    </span>
                  ))}
                </span>
              ))}
            </div>
            <button type="button" className="rb-hh__pause" onClick={() => setPaused((v) => !v)} aria-pressed={paused} aria-label={paused ? "పద్యం కదలిక మొదలుపెట్టు" : "పద్యం కదలిక ఆపు"}>
              {paused ? "▶" : "⏸"}
            </button>
          </div>

          <TeluguClock />
          <LoadTime />
        </div>

        <img src="/kavi-hero.webp" alt="" width={240} height={360} className="rb-hh__kavi rb-hh__kavi--r" decoding="async" fetchPriority="low" />
      </div>
    </section>
  );
}
