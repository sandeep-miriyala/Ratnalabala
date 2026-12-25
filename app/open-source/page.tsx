import type { Metadata } from "next";
import Link from "next/link";
import OpenSourceDemo from "@/app/components/OpenSourceDemo";

export const metadata: Metadata = {
  title: "ఓపెన్ సోర్స్ — రత్నాలబాల జ్ఞానమాల",
  description:
    "రత్నాలబాల నుంచి పుట్టిన ఓపెన్ సోర్స్ Rust crate: telugu-akshara — తెలుగు వచనాన్ని అక్షరాలుగా విడగొట్టే లైబ్రరీ, crates.io లో అందరికీ ఉచితం.",
  openGraph: {
    title: "telugu-akshara — రత్నాలబాల ఓపెన్ సోర్స్ (Rust)",
    description:
      "తెలుగు వచనాన్ని వత్తులు, గుణింతాలు విరిగిపోకుండా మనం చదువుకునే అక్షరాలుగా విడగొట్టే zero-dependency Rust లైబ్రరీ.",
    type: "website",
    locale: "te_IN",
  },
};

export default function OpenSourcePage() {
  return (
    <div className="rb-container rb-opensource">
      <h1 className="rb-page-title">ఓపెన్ సోర్స్</h1>
      <p className="rb-about__lead">
        రత్నాలబాల లోపలి పని నుంచి పుట్టి, ఇప్పుడు ప్రపంచంలో ఎవరైనా వాడుకోగలిగే ఉచిత Rust లైబ్రరీ.
      </p>

      <section>
        <h2>telugu-akshara (crates.io)</h2>
        <p>
          తెలుగు వచనాన్ని <strong>అక్షరాలు</strong> (కంటికి కనిపించే అక్షర యూనిట్లు — ఒక హల్లు +
          గుణింతం + వత్తుల గొలుసు) గా విడగొట్టే చిన్న, ఆధారపడాల్సిన అవసరం లేని (zero-dependency) Rust
          crate. రత్నాలబాల వెబ్‌సైట్ లోపల అక్షర-వారీ ఆటలు, లెక్కింపు కోసం వాడిన లాజిక్ నుంచి వేరుచేసి,
          ఎవరైనా Rust ప్రాజెక్టులో వాడుకునేలా విడిగా ప్రచురించాం.
        </p>

        <ul className="rb-pills" aria-label="ప్రాజెక్ట్ లింకులు">
          <li>
            <a
              className="rb-pill"
              href="https://crates.io/crates/telugu-akshara"
              target="_blank"
              rel="noopener noreferrer"
            >
              crates.io ↗
            </a>
          </li>
          <li>
            <a
              className="rb-pill"
              href="https://github.com/sandeep-miriyala/telugu-akshara"
              target="_blank"
              rel="noopener noreferrer"
            >
              GitHub ↗
            </a>
          </li>
          <li>
            <a
              className="rb-pill"
              href="https://docs.rs/telugu-akshara"
              target="_blank"
              rel="noopener noreferrer"
            >
              docs.rs ↗
            </a>
          </li>
        </ul>

        <div className="rb-card rb-opensource__quickstart">
          <p className="rb-opensource__label">త్వరగా వాడుకోవడానికి (Rust):</p>
          <pre>
            <code>cargo add telugu-akshara</code>
          </pre>
          <p className="rb-opensource__meta-line">
            <strong>29 యూనిట్ టెస్టులు</strong> · <strong>Zero dependencies</strong> ·{" "}
            <strong>MIT / Apache-2.0</strong>
          </p>
        </div>

        <p>
          వేమన శతకం, సుమతీ శతకం, భద్రాచల రామదాసు కీర్తన, పోతన భాగవతం లోని రెండు కష్టమైన పద్యాలు
          (దట్టమైన సమాస గొలుసులు), మరియు వత్తుల, గుణింతాల, తెలుగు అంకెల విభిన్న సందర్భాలతో సహా —
          నిజమైన తెలుగు పద్యాలపై verify చేశాం, కేవలం నిఘంటువు పదాలపై మాత్రమే కాదు.
        </p>
      </section>

      <section>
        <h2>ఎందుకు అవసరం?</h2>
        <div className="rb-opensource__compare-grid">
          <div className="rb-card">
            <p>
              ❌ <strong>సాధారణ <code>.chars()</code>:</strong> ప్రతి హల్లు, గుణింతం, విసర్గ
              విడివిడిగా విరిగిపోతాయి.
            </p>
            <p lang="te">
              <code>దుఃఖ</code> → ద, ు, ః, ఖ
            </p>
          </div>
          <div className="rb-card">
            <p>
              ✅ <strong><code>telugu-akshara</code>:</strong> మనం చదువుకునే అసలైన అక్షరాలుగా
              నీట్‌గా విడిపోతాయి.
            </p>
            <p lang="te">
              <code>దుఃఖ</code> → దుః, ఖ
            </p>
          </div>
        </div>
      </section>

      <section>
        <h2>ప్రత్యక్షంగా చూడండి</h2>
        <p>
          కింద టైప్ చేయండి — ఇదే virama-joining నియమాలు (ఇప్పుడు ఈ వెబ్‌సైట్‌లో{" "}
          <Link href="/mira">మిరా</Link> ద్వారా నడుస్తున్నవి) crates.io లోని crate లోనూ, మరియు
          Rust ప్రపంచంలో విస్తృతంగా వాడే <code>unicode-segmentation</code> లైబ్రరీ లోనూ ఒకేలా
          పనిచేస్తాయని మేము verify చేశాం.
        </p>
        <OpenSourceDemo />
      </section>

      <section>
        <h2>Rust ప్రపంచానికి తోడ్పాటు</h2>
        <p>
          ఈ పని చేస్తున్నప్పుడు, Rust యొక్క అతి ముఖ్యమైన <code>unicode-segmentation</code> crate
          (నెలకు మిలియన్ల డౌన్‌లోడ్లు) ఇప్పటికే తెలుగు వత్తులను సరిగ్గా గుర్తిస్తుందని కనుగొన్నాం —
          కానీ దానికి తెలుగు-ప్రత్యేక టెస్ట్ కేసులు లేవు. మూడు తెలుగు టెస్ట్ కేసులు (విద్య, కృష్ణ,
          స్త్రీ వంటి వత్తుల కలయికలతో) సిద్ధం చేశాం — త్వరలో ఆ ప్రాజెక్టుకు pull request పంపబోతున్నాం.
        </p>
      </section>

      <p className="rb-opensource__footnote">
        ఇదంతా <Link href="/gurinchi">రత్నాలబాల</Link> లో తెలుగు కోసం చేస్తున్న విస్తృత ప్రయత్నంలో ఒక
        చిన్న భాగం.
      </p>
    </div>
  );
}