"use client";

import Link from "next/link";
import { Typography, Box } from "@yuktishaalaa/yuktai/ui";

// వీడియోలు: ఇంకా ఇక్కడ ఏమీ లేవు. ఖాళీ పేజీ బదులు, వీడియోలు ఉన్న శైలిమాలకు దారి.
export default function VideoPage() {
  return (
    <Box className="rb-container rb-container--narrow rb-empty-page">
      <Typography component="h1" className="rb-page-title">
        వీడియోలు
      </Typography>
      <p className="rb-page-lead">రత్నాలబాల వీడియోలు త్వరలో ఇక్కడ వస్తాయి.</p>
      <p className="rb-page-lead">
        అప్పటిదాకా పాటలు, వీడియోలు <Link href="/shailimala" className="rb-link-strong">శైలిమాల</Link> లో చూడండి.
      </p>
    </Box>
  );
}
