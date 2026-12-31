"use client";

/* ═══════════════════════════════════════════════════════════════
   రత్నాలబాల – జ్ఞానమాల — ముఖ పేజీ

   • Inline styles లేవు — రూపం అంతా globals.css లోని rb-* classes (§11, §12)
   • Icons: YuktAI icons మాత్రమే (lib/yuktai-icons)
   • మాలల జాబితా: lib/malas.ts (Navbar కూడా అదే) — 3 గుంపులు, 24 మాలలు
   ═══════════════════════════════════════════════════════════════ */

import TodayCard from "@/app/components/TodayCard";
import PictureStrip from "@/app/components/PictureStrip";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { BookIcon, GridIcon } from "@yuktishaalaa/yuktai/icons";
import { Button } from "@yuktishaalaa/yuktai/ui";
import type { SvgIconComponent } from "@yuktishaalaa/yuktai/ui";
import { AutoStoriesTwoTone as AutoStoriesTwoToneIcon } from "@/lib/yuktai-icons";
import { HeadphonesTwoTone as HeadphonesTwoToneIcon } from "@/lib/yuktai-icons";
import { SchoolTwoTone as SchoolTwoToneIcon } from "../../lib/yuktai-icons";
import { BrushTwoTone as BrushTwoToneIcon } from "@/lib/yuktai-icons";
import { ForumTwoTone as ForumTwoToneIcon } from "@/lib/yuktai-icons";
import { VolunteerActivismTwoTone as VolunteerActivismTwoToneIcon } from "../../lib/yuktai-icons";
import { LockTwoTone as LockTwoToneIcon } from "../../lib/yuktai-icons";
import { MALA_GROUPS, MALA_COUNT, toneClass } from "@/lib/malas";
interface Poem {
  title: string;
  content: string;
  slug?: string;
}

const STATS: [string, string][] = [
  ["1,280+", "మొత్తం పద్యాలు"],
  ["1037", "శతక పద్యాలు (10 శతకాలు)"],
  ["130", "కథలు"],
  ["108", "పరాభవమాల పద్యాలు"],
  ["34", "రత్నాలబాల పద్యాలు"],
  ["3", "మిరా పద్యాలు"],
  ["145", "తెలుగు పదాలు"],
  ["26", "సంధులు"],
  ["1140+", "AI పద్య విశ్లేషణలు"],
];

const PROMISES: { title: string; text: string; Icon: SvgIconComponent }[] = [
  { title: "ఉచితం", text: "వాణిజ్యేతర ప్రాజెక్ట్. చదవడానికి, వినడానికి డబ్బు లేదు.", Icon: VolunteerActivismTwoToneIcon },
  { title: "మీ గోప్యత", text: "మీరు చేర్చిన ఫాంట్లు మీ పరికరంలోనే ఉంటాయి. PDF ఫైల్ సేవ్ కాదు, దాని పాఠ్యం 24 గంటల్లో తొలగిపోతుంది.", Icon: LockTwoToneIcon },
];

/* మాలల గుంపు జాబితా: మొదటి 3 గుంపులు నేరుగా, మిగతావి <details> లో (ఎక్కువ లింకులతో గందరగోళం వద్దు) */
const MALA_GROUPS_FIRST = MALA_GROUPS.slice(0, 3);
const MALA_GROUPS_REST = MALA_GROUPS.slice(3);
const MALA_GROUPS_REST_COUNT = MALA_GROUPS_REST.reduce((n, g) => n + g.items.length, 0);

function MalaGroupList({ groups }: { groups: typeof MALA_GROUPS }) {
  return (
    <ul className="rb-mala-groups">
      {groups.map((g) => (
        <li key={g.label} className={`rb-mala-group ${toneClass(g.tone)}`}>
          <h3 className="rb-mala-group__h">
            <span className="rb-icon-box" aria-hidden>
              <g.Icon />
            </span>
            {g.label}
          </h3>
          <ul className="rb-mala-group__list">
            {g.items.map((m) => (
              <li key={m.path}>
                <Link href={m.path} className="rb-mala-chip" title={m.intro}>
                  {m.label}
                </Link>
              </li>
            ))}
          </ul>
        </li>
      ))}
    </ul>
  );
}

/* ─── small parts ─── */
function SectionHead({ id, kicker, children }: { id: string; kicker?: string; children: React.ReactNode }) {
  return (
    <div className="rb-section-head">
      {kicker && <p className="rb-section-head__kicker">{kicker}</p>}
      <h2 id={id} className="rb-section-head__title">
        {children}
      </h2>
      <span className="rb-beads" aria-hidden />
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════ */

/* ─── అంకెలు: కనిపించగానే 0 నుంచి లెక్కపెడతాయి (motion తగ్గించమన్నవారికి నేరుగా అంకె) ─── */
const COUNT_STATS: { n: number; plus?: boolean; label: string }[] = [
  { n: 1280, plus: true, label: "పద్యాలు" },
  { n: 700, label: "గీత శ్లోకాలు" },
  { n: 130, label: "కథలు" },
  { n: MALA_COUNT, label: "మాలలు" },
  { n: 60, label: "తెలుగు ఫాంట్లు" },
];
const teluguNum = (n: number) => n.toLocaleString("en-IN");

function CountUpStats() {
  const ref = useRef<HTMLUListElement>(null);
  const [shown, setShown] = useState<number[]>(() => COUNT_STATS.map(() => 0));
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches || document.documentElement.dataset.motion === "off";
    if (still || !("IntersectionObserver" in window)) {
      setShown(COUNT_STATS.map((s) => s.n));
      return;
    }
    let raf = 0;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      const t0 = performance.now();
      const step = (t: number) => {
        const k = Math.min(1, (t - t0) / 1400);
        const ease = 1 - Math.pow(1 - k, 3);
        setShown(COUNT_STATS.map((s) => Math.round(s.n * ease)));
        if (k < 1) raf = requestAnimationFrame(step);
      };
      raf = requestAnimationFrame(step);
    }, { threshold: 0.4 });
    io.observe(el);
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
    };
  }, []);
  return (
    <section className="rb-container rb-countup" aria-label="రత్నాలబాలలో ఉన్నవి">
      <ul ref={ref} className="rb-countup__list">
        {COUNT_STATS.map((s, i) => (
          <li key={s.label}>
            <span className="rb-countup__n" aria-hidden="true">{teluguNum(shown[i])}{s.plus ? "+" : ""}</span>
            <span className="rb-sr-only">{teluguNum(s.n)}{s.plus ? "+" : ""} </span>
            <span className="rb-countup__label">{s.label}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** hideHero: ముఖ పేజీ "చాట్" రూపంలో పైన ప్రశ్న పెట్టె ఉంటుంది, అందుకే పెద్ద శీర్షిక (h1) రెండోసారి వద్దు */
/** బొమ్మల పలకల గ్రిడ్ (HERO_TILES) ఇక్కడ నుంచి తీసేశాం — ఇప్పుడు నావ్‌బార్‌లో ఇవే వర్గాలు
   డ్రాప్‌డౌన్ సబ్‌మెనూలుగా ఉన్నాయి (అక్షరాలు/వ్యాకరణం/పద్యాలు/చదువు/కళలు/పంచాంగం/ఆటలు) —
   ముంగిలిలో మళ్ళీ అవే కార్డులు చూపించడం నకిలీ (duplicate menu review, 2026-12) */

type HomeTab = "today" | "malas" | "kids" | "about";
const HOME_TABS: { id: HomeTab; label: string }[] = [
  { id: "today", label: "ఈ రోజు పాఠం" },
  { id: "malas", label: "మాలలు" },
  { id: "kids", label: "పిల్లల కోసం" },
  { id: "about", label: "గురించి" },
];

export default function RatnalabalaHighlights({ poets, hideHero = false }: { poets?: React.ReactNode; hideHero?: boolean }) {
  const [poems, setPoems] = useState<Poem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [pick, setPick] = useState(0);
  /* లాండింగ్ పేజీ గందరగోళంగా ఉండకూడదని — అన్నీ ఒకేసారి పేజీ నిండా కాకుండా, ట్యాబ్‌లుగా */
  const [tab, setTab] = useState<HomeTab>("today");
  const tabsRef = useRef<HTMLDivElement>(null);
  const goTab = (t: HomeTab) => {
    setTab(t);
    window.setTimeout(() => tabsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 0);
  };

  /* BrandBanner లోని "పాఠం N →" (ప్రతి పేజీలో కనిపించే header షార్ట్‌కట్) ముంగిలి మీదే ఉన్నప్పుడు
     ఇక్కడికి నేరుగా స్క్రోల్ చేయలేదు (#today-h id "ఈ రోజు పాఠం" ట్యాబ్ ఎంచుకున్నప్పుడే DOM లో ఉంటుంది) —
     అందుకే ఆ లింకు ఈ event పంపుతుంది, దీనికి ట్యాబ్ మారుస్తాం (hero-tile anchor fix, 2026-12) */
  useEffect(() => {
    const toToday = () => goTab("today");
    window.addEventListener("rb:goto-today", toToday);
    return () => window.removeEventListener("rb:goto-today", toToday);
  }, []);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        // పద్యాలమాల (poet_id 1) — /poems పేజీ వాడే అదే endpoint. పాత /api/poems కు poet_id
        // లేకుండా అడిగితే 400 వచ్చి "రోజు పద్యం" ఎప్పుడూ లోడ్ అయ్యేది కాదు.
        const res = await fetch("/api/getpoems?poet_id=1");
        if (!res.ok) throw new Error(String(res.status));
        const data: unknown = await res.json();
        const list = Array.isArray(data)
          ? data
              .filter((p): p is { title: string; content: string } => !!p && typeof p.title === "string" && typeof p.content === "string")
              .map((p) => ({ title: p.title, content: p.content, slug: p.title }))
          : Object.entries((data ?? {}) as Record<string, unknown>)
              .filter(([k, v]) => k !== "error" && typeof v === "string")
              .map(([title, content]) => ({ title, content: String(content), slug: title }));
        if (!alive) return;
        setPoems(list);
        // రోజుకొక పద్యం — సంవత్సరంలో ఎన్నో రోజో దాని ప్రకారం (అందరికీ ఒకటే)
        const now = new Date();
        const day = Math.floor((now.getTime() - new Date(now.getFullYear(), 0, 0).getTime()) / 86_400_000);
        if (list.length) setPick(day % list.length);
      } catch {
        if (alive) setError("పద్యాలు లోడ్ కాలేదు. ఇంటర్నెట్ చూసి పేజీని మళ్ళీ తెరవండి.");
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  return (
    <div>
      {/* ═══════════ 1. Hero (క్లాసిక్ రూపంలో మాత్రమే): ఏమిటి + రెండు బటన్లు ═══════════ */}
      {!hideHero && (
      <header className="rb-hero rb-hero--simple">
        <div className="rb-container rb-hero__center">
          <p className="rb-hero__lead">
            <strong>తెలుగు నేర్చుకోవడానికి ఉచిత వెబ్‌సైట్</strong> — పిల్లలకూ, పెద్దలకూ. ఏది కావాలో బొమ్మ నొక్కండి.
          </p>

          <div className="rb-row rb-row--center rb-row--stack-xs rb-hero__actions">
            <Button onClick={() => goTab("today")} className="rb-btn rb-btn--ink rb-btn--lg">
              <BookIcon size={20} aria-hidden="true" /> ఈ రోజు పాఠం
            </Button>
            <Button onClick={() => goTab("malas")} className="rb-btn rb-btn--outline rb-btn--lg">
              <GridIcon size={20} aria-hidden="true" /> అన్ని మాలలు
            </Button>
          </div>
        </div>
      </header>
      )}

      {/* ═══════════ 2ఎ. 2027 పంచాంగం + పద్యాల క్యాలెండర్ PDF — ఎప్పుడూ కనిపించే డౌన్‌లోడ్ బ్యానర్ ═══════════ */}
      <div className="rb-container">
        <div className="rb-panel rb-row rb-row--between rb-row--stack-xs">
          <div className="rb-stack">
            <h2>2027 పంచాంగం + పద్యాల క్యాలెండర్ (PDF)</h2>
            <p>12 నెలల తిథి, నక్షత్రం, పండుగలు — ప్రతి నెలకు 3 పద్యాలు మిరియాల వెంకటరత్నం గారివి కలిపి, ఒకే PDF లో.</p>
          </div>
          <a href="/downloads/Ratnalabala-Panchangam-2027.pdf" download="Ratnalabala-Panchangam-2027.pdf" className="rb-btn rb-btn--primary">
            PDF డౌన్‌లోడ్
          </a>
        </div>
      </div>

      {/* ═══════════ 2బి. ఒక్క చూపులో ఎంత ఉందో — అంకెలు (ఎప్పుడూ కనిపిస్తాయి, ట్యాబ్‌లతో సంబంధం లేకుండా) ═══════════ */}
      <CountUpStats />

      {/* ═══════════ 3. ముఖ్య భాగం — ఒకేసారి అంతా చూపిస్తే గందరగోళం కాబట్టి ట్యాబ్‌లుగా:
          ఈ రోజు పాఠం · మాలలు · పిల్లల కోసం · గురించి. కింద ఒక్కటే విభాగం కనిపిస్తుంది. ═══════════ */}
      <div className="rb-container" ref={tabsRef}>
        <div className="rb-hometabs" role="tablist" aria-label="ముంగిలి విభాగాలు">
          {HOME_TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              id={`hometab-${t.id}`}
              aria-selected={tab === t.id}
              aria-controls={`homepanel-${t.id}`}
              className={`rb-hometabs__tab${tab === t.id ? " is-active" : ""}`}
              onClick={() => setTab(t.id)}
            >
              {t.label}
            </button>
          ))}
        </div>

        {tab === "today" && (
          <div role="tabpanel" id="homepanel-today" aria-labelledby="hometab-today">
            <TodayCard poems={poems} poemsLoading={loading} />
          </div>
        )}

        {tab === "malas" && (
          <section className="rb-section" role="tabpanel" id="homepanel-malas" aria-labelledby="hometab-malas">
            <SectionHead id="malas-title" kicker={`${MALA_COUNT} మాలలు — ఏది కావాలో నొక్కండి`}>
              మాలలు అన్వేషించండి
            </SectionHead>

            {/* సరళంగా: మొదటి 3 గుంపులు నేరుగా కనిపిస్తాయి; మిగతావి "మరిన్ని" లో — అన్నీ ఒకేసారి చూపిస్తే గందరగోళం */}
            <MalaGroupList groups={MALA_GROUPS_FIRST} />
            {MALA_GROUPS_REST.length > 0 && (
              <details className="rb-fold">
                <summary>మరిన్ని మాలలు చూడండి ({MALA_GROUPS_REST_COUNT})</summary>
                <MalaGroupList groups={MALA_GROUPS_REST} />
              </details>
            )}
          </section>
        )}

        {tab === "kids" && (
          /* PictureStrip లోపలే దాని h2 ఉంది, కాబట్టి ఇక్కడ వేరే SectionHead వద్దు (రెండు శీర్షికలు వద్దు). */
          <section className="rb-section" role="tabpanel" id="homepanel-kids" aria-labelledby="hometab-kids">
            <PictureStrip />
            <p className="rb-row rb-row--center" style={{ marginTop: 14 }}>
              <Link href="/aatalu" className="rb-btn rb-btn--outline">అన్ని ఆటలు చూడండి →</Link>
            </p>
          </section>
        )}

        {tab === "about" && (
          <section className="rb-about rb-section" role="tabpanel" id="homepanel-about" aria-labelledby="hometab-about">
            {/* సరళంగా: ఏమిటి · ఎవరిది · ఏమున్నాయి · మా మాట · కృతజ్ఞతలు */}
            <div className="rb-panel rb-about-simple">
              <dl className="rb-about-list">
                <div>
                  <dt>ఇది ఏమిటి?</dt>
                  <dd>తెలుగు పద్యాలు, కథలు, సామెతలు, వ్యాకరణం, పంచాంగం — చదవడానికి, వినడానికి, నేర్చుకోవడానికి ఒకే చోట. పూర్తిగా ఉచితం, ప్రకటనలు లేవు, లాగిన్ అక్కర్లేదు.</dd>
                </div>
                <div>
                  <dt>ఎవరి కోసం?</dt>
                  <dd>పిల్లలు, పెద్దలు, తెలుగు నేర్చుకునేవారు — పెద్ద అక్షరాలతో, ఫోన్‌లోనూ సులభంగా.</dd>
                </div>
                <div>
                  <dt>ఏమేం ఉన్నాయి?</dt>
                  <dd>{STATS.slice(0, 5).map(([n, label]) => `${n} ${label}`).join(" · ")}.</dd>
                </div>
                <div>
                  <dt>మా మాట</dt>
                  <dd>{PROMISES.map(({ title }) => title).join(" · ")}.</dd>
                </div>
                <div>
                  <dt>కృతజ్ఞతలు</dt>
                  <dd>రత్నాలబాల పద్యాలు — మిరియాల వెంకటరత్నం గారు · మిరా పద్యాలు — డాక్టర్ శ్రీ మిరియాల రామకృష్ణ గారు · వేదిక — యుక్తిశాల AI · తెలుగు ఫాంట్లు — రూపకర్తలందరికీ: సిలికానాంధ్ర, FreeTeluguFonts.com, telugufonts.in, శ్రీ అప్పాజీ అంబరీష దర్భ గారు, శ్రీ పురుషోత్ కుమార్ గుత్తుల గారు, ఇంకా ప్రతి ఫాంట్ రూపకర్తకు.</dd>
                </div>
                <div>
                  <dt>సాంకేతికత</dt>
                  <dd>
                    మా సొంత ఓపెన్ సోర్స్{" "}
                    <a href="https://www.npmjs.com/package/@yuktishaalaa/yuktai" target="_blank" rel="noopener noreferrer" className="rb-link">YuktAI</a>{" "}
                    framework · స్వరాలు: Microsoft AI (Mohan, Shruti), Google TTS.
                  </dd>
                </div>
              </dl>
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
