"use client";

/* ═══════════════════════════════════════════════════════════════
   రత్నాలబాల – జ్ఞానమాల — ముఖ పేజీ

   • Inline styles లేవు — రూపం అంతా globals.css లోని rb-* classes (§11, §12)
   • Icons: YuktAI icons మాత్రమే (lib/yuktai-icons)
   • మాలల జాబితా: lib/malas.ts (Navbar కూడా అదే) — 3 గుంపులు, 24 మాలలు
   ═══════════════════════════════════════════════════════════════ */

import TodayCard from "@/app/components/TodayCard";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Button, CircularProgress, Collapse, Tab, Tabs } from "@yuktishaalaa/yuktai/ui";
import type { GridColumn } from "@yuktishaalaa/yuktai";
import type { SvgIconComponent } from "@yuktishaalaa/yuktai/ui";
import { ArrowForwardRounded as ArrowForwardRoundedIcon } from "@/lib/yuktai-icons";
import { ExpandMoreRounded as ExpandMoreRoundedIcon } from "@/lib/yuktai-icons";
import { ExpandLessRounded as ExpandLessRoundedIcon } from "@/lib/yuktai-icons";
import { DownloadRounded as DownloadRoundedIcon } from "@/lib/yuktai-icons";
import { ChatBubbleOutlineRounded as ChatBubbleOutlineRoundedIcon } from "@/lib/yuktai-icons";
import { AutoStoriesTwoTone as AutoStoriesTwoToneIcon } from "@/lib/yuktai-icons";
import { HeadphonesTwoTone as HeadphonesTwoToneIcon } from "@/lib/yuktai-icons";
import { SchoolTwoTone as SchoolTwoToneIcon } from "../../lib/yuktai-icons";
import { BrushTwoTone as BrushTwoToneIcon } from "@/lib/yuktai-icons";
import { ForumTwoTone as ForumTwoToneIcon } from "@/lib/yuktai-icons";
import { VolunteerActivismTwoTone as VolunteerActivismTwoToneIcon } from "../../lib/yuktai-icons";
import { LockTwoTone as LockTwoToneIcon } from "../../lib/yuktai-icons";
import { GridViewTwoTone as GridViewTwoToneIcon } from "@/lib/yuktai-icons";
import { PhoneAndroidTwoTone as PhoneAndroidTwoToneIcon } from "../../lib/yuktai-icons";
import { MALA_GROUPS, MALA_COUNT, toneClass, type Tone } from "@/lib/malas";
import YGrid from "./YuktaiGridClient";
import DownloadAllPosters from "./DownloadAllPosters";
import DownloadAllVoices from "./DownloadAllVoices";
import DownloadAllVideos from "./DownloadAllVideos";
import PoemRadio from "./Poemradio";
import WordSlideshow from "./WordSlideshow";
interface Poem {
  title: string;
  content: string;
  slug?: string;
}

const POETRY_NAME = "రత్నాలబాల – జ్ఞానమాల";
const AUTHORS: string | string[] = "మిరియాల వెంకటరత్నం";
const FEEDBACK_URL = "https://forms.gle/neSAQEpdRrQZPCCQ8";

const SOMANA = `అమిత యశస్క ఆద్యయన ఇద్రుచి ఈశ్వర ఉగ్ర ఊర్జిత
క్రమ ఋషభాంక ౠజిహర ఌస్తిత ౡస్మిత ఏకరుద్ర ఐం
ద్రమహిత రూప ఓమితి పదద్యుతి ఔర్వ లలాట అంబికా
సమరసభావ అఃకలిత వర్ణనుతం బసవేశ పాహిమాం!!`;

const DO_HERE: { title: string; text: string; path: string; Icon: SvgIconComponent; tone: Tone }[] = [
  { title: "చదవండి", text: "పద్యాలు, శతకాలు, కథలు", path: "/poems", Icon: AutoStoriesTwoToneIcon, tone: "maroon" },
  { title: "వినండి", text: "మగ, స్త్రీ స్వరాల్లో", path: "/swaramala", Icon: HeadphonesTwoToneIcon, tone: "gold" },
  { title: "నేర్చుకోండి", text: "అక్షరాలు, గుణింతాలు, సంధులు", path: "/aksharamala", Icon: SchoolTwoToneIcon, tone: "maroon" },
  { title: "సృష్టించండి", text: "పోస్టర్, వీడియో, PDF", path: "/khatiMala", Icon: BrushTwoToneIcon, tone: "gold" },
  { title: "అడగండి", text: "మీ PDF పై ప్రశ్నలు", path: "/prashnottari", Icon: ForumTwoToneIcon, tone: "maroon" },
];

const HERO_STATS: [string, string][] = [
  ["1,280+", "పద్యాలు"],
  ["130", "కథలు"],
  [String(MALA_COUNT), "మాలలు"],
  ["50+", "ఫాంట్లు"],
];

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

const TECH: { group: string; items: { name: string; does: string }[] }[] = [
  {
    group: "మీరు చూసేది, వాడేది",
    items: [
      { name: "Next.js · React", does: "వెబ్‌సైట్ పునాది — పేజీలు వేగంగా తెరుచుకోవడానికి" },
      { name: "MUI", does: "బటన్లు, మెనూలు, కార్డులు — పెద్ద అక్షరాలు, స్పష్టమైన రంగులతో" },
      { name: "TypeScript", does: "code లో తప్పులను ముందే పట్టుకుంటుంది, site స్థిరంగా ఉంటుంది" },
      { name: "PWA (Serwist)", does: "phone లో app లా install చేసుకోవచ్చు; internet లేకపోయినా తెరుచుకుంటుంది" },
      { name: "Telugu Fonts API", does: "50+ తెలుగు ఫాంట్లు, మీ సొంత ఫాంట్ కూడా చేర్చుకోవచ్చు" },
    ],
  },
  {
    group: "వినడం, చదవడం",
    items: [
      { name: "Microsoft Edge స్వరాలు", does: "మగ (Mohan), స్త్రీ (Shruti) తెలుగు స్వరాల్లో పద్యాలు చదివి వినిపిస్తాయి" },
      { name: "Google TTS · Svara", does: "ఇంకో రెండు తెలుగు స్వరాలు — నచ్చిన స్వరం ఎంచుకోవచ్చు" },
      { name: "OCR (Tesseract)", does: "చిత్రంలోని తెలుగు అక్షరాలను పాఠ్యంగా మారుస్తుంది (లిపిమాల)" },
      { name: "Rust · WebAssembly", does: "తెలుగు అక్షర విశ్లేషణ — మీ browser లోనే, వేగంగా" },
    ],
  },
  {
    group: "AI, వెతకడం",
    items: [
      { name: "Python (Vercel)", does: "site వెనుక సర్వర్ — పద్యాలు, స్వరాలు, PDF పనులు" },
      { name: "Neon PostgreSQL · pgvector", does: "పద్యాలు, అర్థాల డేటాబేస్ — అర్థం ద్వారా పద్యాలు వెతకడం" },
      { name: "LangGraph · BAML · Groq", does: "భావాలమాల AI — పద్యాల అర్థం, సామెతలు, చదవడానికి సూచనలు" },
      { name: "సొంత RAG", does: "PDF ప్రశ్నోత్తరి — బయటి AI కి పంపకుండా, మీ PDF నుండే జవాబు" },
      { name: "WebMCP", does: "AI సహాయకులు కూడా ఈ site లో నేరుగా వెతకగలిగే కొత్త web ప్రమాణం" },
    ],
  },
  {
    group: "నడిచే చోటు",
    items: [
      { name: "Vercel", does: "site ఎప్పుడూ అందుబాటులో, ప్రపంచమంతా వేగంగా" },
      { name: "Vercel Analytics · Google Analytics", does: "ఎంతమంది, ఏ పేజీలు చదువుతున్నారో — site ను మెరుగుపరచడానికి" },
    ],
  },
];

/* ─── Yuktai Grid rows ─── */
type MalaRow = { id: string; name: string; intro: string; group: string; open: string };
const MALA_META = new Map(MALA_GROUPS.flatMap((g) => g.items.map((m) => [m.path, { Icon: m.Icon, tone: g.tone }] as const)));
const rowsFor = (gi: number): MalaRow[] =>
  (gi === 0 ? MALA_GROUPS : [MALA_GROUPS[gi - 1]]).flatMap((g) => g.items.map((m) => ({ id: m.path, name: m.label, intro: m.intro, group: g.label, open: m.path })));

const MALA_COLUMNS: GridColumn<MalaRow>[] = [
  {
    key: "name",
    label: "మాల",
    sortable: true,
    render: (_v, r) => {
      const meta = MALA_META.get(r.id)!;
      return (
        <Link href={r.open} className={`rb-mala-link ${toneClass(meta.tone)}`}>
          <span className="rb-icon-box" aria-hidden>
            <meta.Icon />
          </span>
          {r.name}
        </Link>
      );
    },
  },
  { key: "intro", label: "ఇందులో ఏముంది" },
  { key: "group", label: "గుంపు", type: "badge", sortable: true, hiddenOnMobile: true },
  {
    key: "open",
    label: "",
    align: "right",
    render: (_v, r) => (
      <Button component={Link} href={r.open} endIcon={<ArrowForwardRoundedIcon />} aria-label={`${r.name} తెరవండి`} className="rb-btn rb-btn--outline rb-btn--sm">
        తెరవండి
      </Button>
    ),
  },
];

type TechRow = { id: string; name: string; group: string; does: string };
const TECH_ROWS: TechRow[] = TECH.flatMap((g) => g.items.map((t) => ({ id: t.name, name: t.name, group: g.group, does: t.does })));
const TECH_COLUMNS: GridColumn<TechRow>[] = [
  { key: "name", label: "సాంకేతికత", sortable: true, render: (v) => <strong>{String(v)}</strong> },
  { key: "does", label: "మీకు ఏం చేస్తుంది" },
  { key: "group", label: "విభాగం", type: "badge", sortable: true, hiddenOnMobile: true },
];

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
  { icon: "అ", name: "అక్షరాలు", line: "అ నుంచి ఱ వరకు", href: "/aksharamala" },
  { icon: "📜", name: "పద్యాలు", line: "చదవండి, వినండి", href: "/poems" },
  { icon: "📖", name: "కథలు", line: "నీతి కథలు", href: "/kathamala" },
  { icon: "🗣️", name: "సామెతలు", line: "అర్థంతో", href: "/sametalu" },
  { icon: "🌙", name: "పంచాంగం", line: "తిథి, నక్షత్రం", href: "/panchangam" },
  { icon: "🖼️", name: "రోజూ పోస్టర్", line: "WhatsApp లో పంపండి", href: "#today-h" },
] as const;

export default function RatnalabalaHighlights({ poets, hideHero = false }: { poets?: React.ReactNode; hideHero?: boolean }) {
  const [poems, setPoems] = useState<Poem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [pick, setPick] = useState(0);
  const [group, setGroup] = useState(0); // 0 = అన్నీ
  const [toolsOpen, setToolsOpen] = useState(false);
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

  const selTone = group === 0 ? "ink" : MALA_GROUPS[group - 1].tone;

  return (
    <div>
      {/* ═══════════ 1. Hero (క్లాసిక్ రూపంలో మాత్రమే): ఏమిటి + రెండు బటన్లు ═══════════ */}
      {!hideHero && (
      <header className="rb-hero rb-hero--simple">
        <div className="rb-container rb-hero__center">
          <span className="rb-hero__badge">🪔 ఉచిత తెలుగు సాహిత్య వేదిక</span>
          <h1 className="rb-hero__title">
            రత్నాలబాల<span className="rb-hero__title-sub">జ్ఞానమాల</span>
          </h1>
          <p className="rb-hero__lead">
            <strong>తెలుగు నేర్చుకోవడానికి ఉచిత వెబ్‌సైట్</strong> — పిల్లలకూ, పెద్దలకూ. ఏది కావాలో బొమ్మ నొక్కండి.
          </p>
          {/* ఇది ఏమిటో ఒక్క చూపులో: పెద్ద బొమ్మలు, ఒక్కో మాట */}
          <ul className="rb-hero-tiles" aria-label="రత్నాలబాలలో ఏమున్నాయి">
            {HERO_TILES.map((t) => (
              <li key={t.href}>
                <Link href={t.href} className="rb-hero-tile">
                  <span className={`rb-hero-tile__icon${t.icon === "అ" ? " rb-hero-tile__icon--letter" : ""}`} aria-hidden="true">{t.icon}</span>
                  <span className="rb-hero-tile__name">{t.name}</span>
                  <span className="rb-hero-tile__line">{t.line}</span>
                </Link>
              </li>
            ))}
          </ul>

          <WordSlideshow />

          <div className="rb-row rb-row--center rb-row--stack-xs rb-hero__actions">
            <Button component="a" href="#today-h" className="rb-btn rb-btn--ink rb-btn--lg">
              📘 ఈ రోజు పాఠం
            </Button>
            <Button component="a" href="#malas-title" className="rb-btn rb-btn--outline rb-btn--lg">
              📚 అన్ని మాలలు
            </Button>
          </div>
        </div>
      </header>
      )}

      {/* ═══════════ అంకెలు: కనిపించగానే 0 నుంచి లెక్కపెడతాయి ═══════════ */}
      <CountUpStats />

      {/* ═══════════ 2. ఈ రోజు తెలుగు నేర్చుకుందాం (పాఠం + WhatsApp పోస్టర్) ═══════════ */}
      <TodayCard poems={poems} poemsLoading={loading} />

      <div className="rb-container">
        {/* ═══════════ 3. అన్ని మాలలు — గుంపులు + పలకలు ═══════════ */}
        <section className="rb-section" aria-labelledby="malas-title">
          <SectionHead id="malas-title" kicker={`${MALA_COUNT} మాలలు — ఏది కావాలో నొక్కండి`}>
            మాలలు అన్వేషించండి
          </SectionHead>

          <div className="rb-seg-wrap">
            <Tabs
              value={group}
              onChange={(_, v: number) => setGroup(v)}
              variant="scrollable"
              scrollButtons="auto"
              allowScrollButtonsMobile
              aria-label="మాలల గుంపులు"
              className={`rb-seg ${toneClass(selTone)}`}
            >
              <Tab id="mala-tab-0" aria-controls="mala-panel" label={`అన్నీ (${MALA_COUNT})`} />
              {MALA_GROUPS.map((g, i) => (
                <Tab key={g.label} id={`mala-tab-${i + 1}`} aria-controls="mala-panel" icon={<g.Icon />} iconPosition="start" label={`${g.label} (${g.items.length})`} />
              ))}
            </Tabs>
          </div>

          <div id="mala-panel" role="tabpanel" aria-labelledby={`mala-tab-${group}`}>
            <ul className="rb-mala-tiles">
              {rowsFor(group).map((r) => {
                const meta = MALA_META.get(r.id)!;
                return (
                  <li key={r.id}>
                    <Link href={r.open} className={`rb-mala-tile ${toneClass(meta.tone)}`}>
                      <span className="rb-icon-box" aria-hidden>
                        <meta.Icon />
                      </span>
                      <span className="rb-mala-tile__text">
                        <span className="rb-mala-tile__name">{r.name}</span>
                        <span className="rb-mala-tile__intro">{r.intro}</span>
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        </section>

        {/* ═══════════ 4. ప్రాజెక్ట్ గురించి (ముడిచి) ═══════════ */}
        <section className="rb-about rb-section" aria-label="ప్రాజెక్ట్ గురించి">
          <p className="rb-about__lead">తెలుగు పద్యాలు, కథలు పుస్తకాల్లో, జ్ఞాపకాల్లో మాత్రమే ఉండిపోకూడదు — తర్వాతి తరాలకు అందించడానికే ఈ ఉచిత, వాణిజ్యేతర వేదిక.</p>
          <ul className="rb-about__links" aria-label="ఇంకా">
            <li><Link href="/poems">🎧 పద్యాలు వినండి</Link></li>
            <li><Link href="/mira">✍️ మా కవులు</Link></li>
            <li><Link href="/shailimala#apk">📲 యాప్, ఫాంట్లు, రింగ్‌టోన్లు</Link></li>
          </ul>
          <div className="rb-row rb-row--center rb-row--stack-xs">
            <Toggle open={aboutOpen} onClick={() => setAboutOpen((v) => !v)} controls="about-panel">
              {aboutOpen ? "తక్కువగా చూపించు" : "ప్రాజెక్ట్ గురించి పూర్తిగా"}
            </Toggle>
            <Button component="a" href={FEEDBACK_URL} target="_blank" rel="noopener noreferrer" startIcon={<ChatBubbleOutlineRoundedIcon />} className="rb-btn rb-btn--ink rb-btn--sm">
              అభిప్రాయం చెప్పండి
              <span className="rb-sr-only"> (కొత్త ట్యాబ్‌లో)</span>
            </Button>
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
