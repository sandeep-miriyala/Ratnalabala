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
import { BookIcon, CalendarIcon, ChatIcon, GridIcon, ImageIcon, InfoIcon, QuoteIcon } from "@yuktishaalaa/yuktai/icons";
import { Button, Collapse } from "@yuktishaalaa/yuktai/ui";
import type { SvgIconComponent } from "@yuktishaalaa/yuktai/ui";
import { ExpandMoreRounded as ExpandMoreRoundedIcon } from "@/lib/yuktai-icons";
import { ExpandLessRounded as ExpandLessRoundedIcon } from "@/lib/yuktai-icons";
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

function Toggle({ open, onClick, icon, children, controls }: { open: boolean; onClick: () => void; icon?: React.ReactNode; children: React.ReactNode; controls: string }) {
  return (
    <Button
      onClick={onClick}
      aria-expanded={open}
      aria-controls={controls}
      startIcon={icon}
      endIcon={open ? <ExpandLessRoundedIcon /> : <ExpandMoreRoundedIcon />}
      className="rb-btn rb-btn--quiet rb-btn--sm"
    >
      {children}
    </Button>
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
/** ముంగిలి పైన పెద్ద బొమ్మల పలకలు: సైట్ ఏమిటో మొదటి చూపులోనే (English అక్షరాలు ఉన్న emoji వద్దు: 🔤, 📅) */
const HERO_TILES = [
  { Icon: null, name: "అక్షరాలు", line: "అ నుంచి ఱ వరకు", href: "/aksharamala" },
  { Icon: QuoteIcon, name: "పద్యాలు", line: "చదవండి, వినండి", href: "/poems" },
  { Icon: BookIcon, name: "కథలు", line: "నీతి కథలు", href: "/kathamala" },
  { Icon: ChatIcon, name: "సామెతలు", line: "అర్థంతో", href: "/sametalu" },
  { Icon: CalendarIcon, name: "పంచాంగం", line: "తిథి, నక్షత్రం", href: "/panchangam" },
  { Icon: ImageIcon, name: "రోజూ పోస్టర్", line: "WhatsApp లో పంపండి", href: "#today-h" },
] as const;

export default function RatnalabalaHighlights({ poets, hideHero = false }: { poets?: React.ReactNode; hideHero?: boolean }) {
  const [poems, setPoems] = useState<Poem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [pick, setPick] = useState(0);
  const [aboutOpen, setAboutOpen] = useState(false);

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
          {/* ఇది ఏమిటో ఒక్క చూపులో: పెద్ద బొమ్మలు, ఒక్కో మాట */}
          <ul className="rb-hero-tiles" aria-label="రత్నాలబాలలో ఏమున్నాయి">
            {HERO_TILES.map((t) => (
              <li key={t.href}>
                <Link href={t.href} className="rb-hero-tile">
                  <span className={`rb-hero-tile__icon${t.Icon ? "" : " rb-hero-tile__icon--letter"}`} aria-hidden="true">
                    {t.Icon ? <t.Icon size={40} /> : "అ"}
                  </span>
                  <span className="rb-hero-tile__name">{t.name}</span>
                  <span className="rb-hero-tile__line">{t.line}</span>
                </Link>
              </li>
            ))}
          </ul>

          <div className="rb-row rb-row--center rb-row--stack-xs rb-hero__actions">
            <Button component="a" href="#today-h" className="rb-btn rb-btn--ink rb-btn--lg">
              <BookIcon size={20} aria-hidden="true" /> ఈ రోజు పాఠం
            </Button>
            <Button component="a" href="#malas-title" className="rb-btn rb-btn--outline rb-btn--lg">
              <GridIcon size={20} aria-hidden="true" /> అన్ని మాలలు
            </Button>
          </div>
        </div>
      </header>
      )}

      {/* ═══════════ 2. ఈ రోజు తెలుగు నేర్చుకుందాం (పాఠం + WhatsApp పోస్టర్) ═══════════ */}
      <TodayCard poems={poems} poemsLoading={loading} />

      {/* ═══════════ 2బి. ఒక్క చూపులో ఎంత ఉందో — అంకెలు ═══════════ */}
      <CountUpStats />

      <div className="rb-container">
        {/* ═══════════ 3. అన్ని మాలలు — గుంపులు + పలకలు ═══════════ */}
        <section className="rb-section" aria-labelledby="malas-title">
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

        {/* ═══════════ 3బి. పిల్లల కోసం బొమ్మలు — దీని సొంత విభాగంలో (ముందు hero లో ఉండేది).
            PictureStrip లోపలే దాని h2 ఉంది, కాబట్టి ఇక్కడ వేరే SectionHead వద్దు (రెండు శీర్షికలు వద్దు). */}
        <section className="rb-section" aria-label="చిన్నారుల కోసం బొమ్మలతో తెలుగు">
          <PictureStrip />
        </section>

        {/* ═══════════ 4. ప్రాజెక్ట్ గురించి (ముడిచి) ═══════════ */}
        <section className="rb-about rb-section" aria-label="ప్రాజెక్ట్ గురించి">
          <div className="rb-row rb-row--center">
            <Toggle open={aboutOpen} onClick={() => setAboutOpen((v) => !v)} controls="about-panel">
              <InfoIcon size={18} aria-hidden="true" /> {aboutOpen ? "తక్కువగా చూపించు" : "ప్రాజెక్ట్ గురించి పూర్తిగా"}
            </Toggle>
          </div>

          <Collapse in={aboutOpen} timeout={200} unmountOnExit>
            {/* సరళంగా: ఏమిటి · ఎవరిది · ఏమున్నాయి · మా మాట · కృతజ్ఞతలు */}
            <div id="about-panel" className="rb-panel rb-about-simple">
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
          </Collapse>
        </section>
      </div>
    </div>
  );
}
