"use client";

import EmojiIcon from "@/app/components/EmojiIcon";
import { useState } from "react";
import { Box,Typography } from "@yuktishaalaa/yuktai/ui";
import Swaramala from "@/app/components/swaramala";


/* =========================
   📦 TYPES
========================= */

type SwaramalaData = {
  text: string;
};

/* =========================
   🌸 SWARAMALA PAGE
========================= */

export default function SwaramalaPage() {
  const [data, setData] = useState<SwaramalaData | null>(null);

  // 🔄 force reset Swaramala component
  const [resetKey, setResetKey] = useState(0);

  return (
    <main className="rb-container rb-swara">
      <Typography component="h1" className="rb-page-title">
        <EmojiIcon e="🎙️" />స్వరమాల — మాటలతో అక్షరాలు
      </Typography>
      <p className="rb-page-lead">మాట్లాడండి • ఎడిట్ చేయండి • చిత్రంగా మార్చండి</p>

      <details className="rb-swara__how">
        <summary>స్వరమాల ఎలా ఉపయోగించాలి?</summary>
        <ol>
          <li><EmojiIcon e="🎙️" /><b>మాట్లాడండి</b> లేదా టైప్ చేయండి</li>
          <li><EmojiIcon e="✍️" />టెక్స్ట్‌ను కావలసిన విధంగా <b>ఎడిట్</b> చేయండి</li>
          <li><EmojiIcon e="🔤" />ఫాంట్ / <EmojiIcon e="🎨" />థీమ్ ఎంచుకోండి</li>
          <li><EmojiIcon e="🔊" />కావాలంటే మీ టెక్స్ట్‌ను <b>వినండి</b></li>
          <li><EmojiIcon e="⬇️" />పోస్టర్‌ను <b>డౌన్‌లోడ్</b> చేయండి</li>
          <li>
            <EmojiIcon e="🔒" /><b>గోప్యత:</b> మీ డేటా ఎక్కడా సేవ్ చేయబడదు. అన్నీ <b>మీ డివైస్‌లోనే</b> జరుగుతాయి.
          </li>
        </ol>
      </details>

      <Swaramala />
    </main>
  );
}
