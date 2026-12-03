"use client";

import { Container, Typography } from "@yuktishaalaa/yuktai/ui";
import TeluguNewsReader from "@/app/components/TeluguNewsReader";

export default function NewsReaderPage() {
  return (
    <Container maxWidth="sm" sx={{ py: 4 }}>
      <Typography component="h1" className="rb-page-title">
        తెలుగు న్యూస్ TTS రీడర్
      </Typography>

      {/* That's it — the component is fully self-contained:
          it manages its own text input, voice/speed controls,
          play/pause, visualizer, and MP3 download internally. */}
      <TeluguNewsReader />
    </Container>
  );
}