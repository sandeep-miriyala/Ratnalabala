import type { Metadata } from "next";
import Link from "next/link";
import { MALA_GROUPS } from "@/lib/malas";

export const metadata: Metadata = {
  title: "గురించి — రత్నాలబాల జ్ఞానమాల ప్రాజెక్టు",
  description: "రత్నాలబాల – జ్ఞానమాల: ఎవరు, ఎందుకు, ఏమేమి ఉన్నాయి, ఎలా తయారైంది. ఉచిత తెలుగు నేర్చుకునే వేదిక.",
};

const TECH: [string, string][] = [
  ["వెబ్‌సైట్", "Next.js (React) — వేగంగా, ఫోన్‌లోనూ; ఇన్‌స్టాల్ చేసుకునే యాప్ (PWA), Android APK"],
  ["సర్వర్", "Python (Vercel functions) — పంచాంగం, శోధన, అక్షరాల ఫాంట్లు, ప్రవేశం"],
  ["Database", "Neon PostgreSQL — పేరు లేని సందర్శన గణాంకాలు; ప్రవేశించినవారి ఖాతా (ఐచ్ఛికం)"],
  ["గొంతు", "Microsoft తెలుగు గొంతులు (శ్రుతి, మోహన్); అవసరమైతే Google గొంతు"],
  ["AI", "Groq లోని ఓపెన్ మోడల్స్ — ప్రశ్నలకు జవాబులు, సామెతలు, admin సారాంశం"],
  ["బొమ్మలు", "Cloudflare Workers AI తో పదాల కార్టూన్లు; GitHub Actions తనంతట తానే గ్యాలరీలోకి"],
  ["రూపం", "యుక్తి (yuktai) — మా సొంత UI, బొమ్మల (icons) లైబ్రరీ; 60+ ఉచిత తెలుగు ఫాంట్లు"],
];

export default function AboutPage() {
  const malaCount = MALA_GROUPS.reduce((n, g) => n + g.items.length, 0);
  return (
    <div className="rb-container rb-about">
      <h1 className="rb-page-title">రత్నాలబాల – జ్ఞానమాల</h1>
      <p className="rb-about__lead">తెలుగు నేర్చుకోవడానికి, చదవడానికి, వినడానికి, పంచుకోవడానికి — ఒకే ఉచిత వేదిక.</p>

      <section>
        <h2>ఎందుకు?</h2>
        <p>
          శ్రీ మిరియాల వెంకటరత్నం గారు పిల్లల కోసం రాసిన &ldquo;రత్నాల బాల — పద్యాలవాల — భావాలమాల&rdquo; పద్యాల పుస్తకం ఈ ప్రాజెక్టుకు మూలం. ఆ పద్యాలను,
          తెలుగు అక్షరాలను, మన సామెతలను, కథలను ఈ తరం పిల్లలకు, దూరాన ఉన్న తెలుగు కుటుంబాలకు ఫోన్‌లోనే అందించాలనేది లక్ష్యం. మూడు తరాల కుటుంబం కలిసి చేస్తున్న ప్రయత్నం.
        </p>
      </section>

      <section>
        <h2>ఏమేమి ఉన్నాయి? ({malaCount} మాలలు)</h2>
        <ul className="rb-about__groups">
          {MALA_GROUPS.map((g) => (
            <li key={g.label}>
              <h3>{g.label}</h3>
              <ul>
                {g.items.map((m) => (
                  <li key={m.path}>
                    <Link href={m.path}>{m.label}</Link> — {m.intro}
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
      </section>

      <section>
        <h2>ఎలా వాడాలి?</h2>
        <ul>
          <li>ఖాతా అక్కర్లేదు — ఏ పేజీ అయినా నేరుగా చదవండి, వినండి.</li>
          <li>కావాలంటే Google తో ప్రవేశించి &ldquo;నా పేజీ&rdquo;లో మీ ఫాంట్, అక్షర పరిమాణం, రంగు దాచుకోవచ్చు; పదాలకు మీ బొమ్మలు పంపవచ్చు.</li>
          <li>ఫోన్‌లో: బ్రౌజర్ మెనూ → &ldquo;Add to Home screen&rdquo;, లేదా పేజీ కింద Android యాప్ (APK).</li>
          <li>అక్షరాలు చిన్నగా ఉంటే: కుడి కింది సెట్టింగ్‌లు → అక్షరాలు.</li>
        </ul>
      </section>

      <section>
        <h2>ఎలా తయారైంది?</h2>
        <dl className="rb-about__tech">
          {TECH.map(([k, v]) => (
            <div key={k}>
              <dt>{k}</dt>
              <dd>{v}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section>
        <h2>ఎవరు?</h2>
        <ul>
          <li>పద్యాలు: శ్రీ మిరియాల వెంకటరత్నం గారు (&ldquo;రత్నాల బాల&rdquo;), డాక్టర్ శ్రీ మిరియాల రామకృష్ణ గారు (మిరా పద్యాలు).</li>
          <li>రూపకల్పన, నిర్మాణం: సందీప్ మిరియాల — యుక్తిశాల AI ల్యాబ్ (Yuktishaalaa AI Lab).</li>
          <li>ఫాంట్లు: సిలికానాంధ్ర, FreeTeluguFonts.com, telugufonts.in, ఇతర రూపకర్తలు — <Link href="/shailimala">శైలిమాల</Link>.</li>
        </ul>
      </section>

      <section>
        <h2>గోప్యత, అభిప్రాయం</h2>
        <p>
          ప్రకటనలు లేవు, మీ సమాచారం అమ్మము. వివరాలు: <Link href="/privacy">గోప్యతా విధానం</Link>. సలహాలు, తప్పులు:{" "}
          <a href="https://forms.gle/neSAQEpdRrQZPCCQ8" target="_blank" rel="noopener noreferrer">
            అభిప్రాయం form
          </a>
          .
        </p>
      </section>
    </div>
  );
}
