"use client";

/* ═══════════════════════════════════════════════════════════════
   పేరు పట్టీ (BrandBanner) — ప్రతి పేజీలో అన్నింటికంటే పైన

   • "ర" గుర్తు + పెద్ద రత్నాలబాల + జ్ఞానమాల + ఒక సరళ వాక్యం: సైట్ ఏమిటో మొదటి చూపులో
   • కుడివైపు పిల్లల కార్టూన్ (పోస్టర్‌లోని అదే బొమ్మ): పెద్దవాళ్ళకూ, పిల్లలకూ ఆత్మీయంగా
   • స్క్రోల్ చేస్తే పైకి వెళ్ళిపోతుంది; మెనూ పట్టీ (Navbar) మాత్రం అంటుకుని ఉంటుంది
   • ?tour=1 (demo వీడియో రికార్డింగ్) లోనూ ఉంటుంది: వీడియోల్లో కూడా పేరు కనిపించాలి
   • Styles: globals.css "rb-brand-*"
   ═══════════════════════════════════════════════════════════════ */

import Link from "next/link";

export default function BrandBanner() {
  return (
    <div className="rb-brand">
      <div className="rb-brand__inner">
        <Link href="/" className="rb-brand__home" aria-label="రత్నాలబాల జ్ఞానమాల, ముంగిలి">
          <span className="rb-brand__mark" aria-hidden="true">ర</span>
          <span className="rb-brand__words">
            <span className="rb-brand__name">
              రత్నాలబాల <span className="rb-brand__sub">జ్ఞానమాల</span>
            </span>
            <span className="rb-brand__line">తెలుగు నేర్చుకోవడానికి ఉచిత వెబ్‌సైట్ · పిల్లలకూ, పెద్దలకూ</span>
          </span>
        </Link>
        <img src="/cartoonkids-banner.webp" alt="" width={240} height={119} className="rb-brand__kids" decoding="async" />
      </div>
    </div>
  );
}
