/* తెలియని link తెరిస్తే — తెలుగులో "ఈ పేజీ లేదు" + ఎక్కువ వాడే మాలలు. */

import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "ఈ పేజీ లేదు | రత్నాలబాల",
  robots: { index: false },
};

const POPULAR = [
  { href: "/", label: "ముంగిలి", hint: "మొదటి పేజీ" },
  { href: "/aksharamala", label: "అక్షరమాల", hint: "అక్షరాలు నేర్చుకోండి" },
  { href: "/aatalu", label: "ఆటలమాల", hint: "పిల్లల ఆటలు" },
  { href: "/pustakamala", label: "పుస్తకమాల", hint: "పుస్తకాలు, వ్యాసాలు వినండి" },
  { href: "/panchangam", label: "పంచాంగం", hint: "ఈ రోజు తిథి" },
  { href: "/gurinchi", label: "అన్ని మాలలు", hint: "ఏమేమి ఉన్నాయి" },
];

export default function NotFound() {
  return (
    <div className="rb-container rb-404">
      <p className="rb-404__code" aria-hidden="true">404</p>
      <h1 className="rb-page-title">ఈ పేజీ లేదు</h1>
      <p className="rb-404__lead">మీరు తెరిచిన link తప్పు, లేదా ఆ పేజీ మారింది. ఇవి చూడండి:</p>
      <ul className="rb-404__list">
        {POPULAR.map((p) => (
          <li key={p.href}>
            <Link href={p.href}>
              <b>{p.label}</b>
              <span>{p.hint}</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
