"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Typography, Box } from "@yuktishaalaa/yuktai/ui";
import { DemoPlayer, loadManifest, type DemoEntry } from "@/app/components/PageDemo";

// వీడియోలు: ప్రతి మాల ఎలా వాడాలో చూపించే చిన్న వీడియోలు అన్నీ ఒకే చోట.
// (public/videos/manifest.json నుంచి; ప్రతి పేజీ పైన ఉండే "▶ చూసి నేర్చుకోండి" వీడియోలే ఇవి.)
// ఒక్కో వీడియో ఎవరైనా తెరిచినప్పుడే load అవుతుంది.
export default function VideoPage() {
  const [videos, setVideos] = useState<[string, DemoEntry][] | null>(null);
  const [open, setOpen] = useState<string | null>(null);

  useEffect(() => {
    loadManifest().then((v) => setVideos(Object.entries(v)));
  }, []);

  return (
    <Box className="rb-container rb-container--narrow">
      <Typography component="h1" className="rb-page-title">
        వీడియోలు: చూసి నేర్చుకోండి
      </Typography>
      <p className="rb-page-lead">
        ప్రతి మాల ఎలా వాడాలో చూపించే చిన్న వీడియోలు. తెలుగు captions వస్తాయి; &quot;🔊 మాటతో చూడండి&quot; నొక్కితే అవే మాటగా వినిపిస్తాయి.
      </p>

      {videos === null && <p role="status">వీడియోలు తెస్తున్నాం…</p>}
      {videos?.length === 0 && (
        <p className="rb-page-lead">
          వీడియోలు త్వరలో. అప్పటిదాకా పాటలు, వీడియోలు <Link href="/shailimala" className="rb-link-strong">శైలిమాల</Link> లో చూడండి.
        </p>
      )}

      <ul className="rb-video-list">
        {videos?.map(([slug, v]) => (
          <li key={slug} className="rb-video-item">
            <details open={open === slug} onToggle={(e) => (e.currentTarget as HTMLDetailsElement).open ? setOpen(slug) : open === slug && setOpen(null)}>
              <summary>▶ {v.label ?? slug}</summary>
              {open === slug && <DemoPlayer entry={v} />}
              {v.path && (
                <p className="rb-video-go">
                  <Link href={v.path} className="rb-link-strong">
                    {v.label ?? slug} తెరవండి →
                  </Link>
                </p>
              )}
            </details>
          </li>
        ))}
      </ul>
    </Box>
  );
}
