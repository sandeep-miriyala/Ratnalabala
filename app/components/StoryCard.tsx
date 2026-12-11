"use client";

import EmojiIcon from "@/app/components/EmojiIcon";
import React, { useRef, useState } from "react";
import { usePathname } from "next/navigation";
import {
  Box,
  Typography,
  Card,
  CardContent,
  Divider,
  Button,
  Collapse,
  IconButton,
  alpha,
  useTheme,
} from "@yuktishaalaa/yuktai/ui";

import { VolumeUp as VolumeUpIcon } from "@/lib/yuktai-icons";
import { StopCircle as StopCircleIcon } from "@/lib/yuktai-icons";
import { AutoAwesomeRounded as AutoAwesomeRoundedIcon } from "@/lib/yuktai-icons";
import { ExpandLessRounded as ExpandLessRoundedIcon } from "@/lib/yuktai-icons";
import { ExpandMoreRounded as ExpandMoreRoundedIcon } from "@/lib/yuktai-icons";

import ShareButtons from "@/app/components/ShareBar";
import TeluguVoice from "@/app/components/TeluguVoice";
import type { KathamalaStory } from "@/app/types/kathamala";
import ReadingEntryButton from "@/app/components/ReadingEntryButton";

type Props = {
  story: KathamalaStory;
  enableRead?: boolean;
  seriesName?: string;
};

const StoryCard: React.FC<Props> = ({
  story,
  enableRead = true,
  seriesName = "కథామాల",
}) => {
  const storyRef = useRef<HTMLDivElement>(null);
  const theme = useTheme();
  const pathname = usePathname() || "/kathamala";
  const [voiceOpen, setVoiceOpen] = useState(false);
  const readingEntry = {
    id: `story:${story.story_id}`,
    kind: "story" as const,
    title: story.title,
    module: seriesName,
    href: pathname,
  };

  const voiceText = `${story.title}. ${story.story_text.join(" ")}. సందేశం: ${story.moral}`;

  const speak = () => {
    if (!("speechSynthesis" in window)) return;

    window.speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(voiceText);
    utterance.lang = "te-IN";
    utterance.rate = 0.9;

    window.speechSynthesis.speak(utterance);
  };

  const stop = () => {
    if ("speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
  };

  return (
    <Card
      data-reading-entry={readingEntry.id}
      sx={{
        mb: 3,
        borderRadius: 3,
        boxShadow: "0 4px 12px rgba(0,0,0,0.08)",
      }}
    >
      <CardContent>
        {/* Story */}
        <Box
          ref={storyRef}
          data-poster-root
          sx={{
            px: { xs: 2, sm: 4 },
            py: { xs: 2.5, sm: 4 },
          }}
        >
          {/* Title */}
          <Typography
            sx={{
              textAlign: "center",
              fontWeight: 700,
              fontSize: { xs: "1.15rem", sm: "1.35rem" },
              mb: 2,
            }}
          >
            {story.title}
          </Typography>

          <Divider sx={{ mb: 2 }} />

          {/* Story Text */}
          <Box sx={{ textAlign: "center" }}>
            {story.story_text.map((line, idx) => (
              <Typography
                key={idx}
                sx={{
                  lineHeight: 1.9,
                  fontSize: { xs: "0.95rem", sm: "1.05rem" },
                  mb: 0.5,
                }}
              >
                {line}
              </Typography>
            ))}
          </Box>

          {/* Moral */}
          <Typography
            sx={{
              mt: 3,
              textAlign: "center",
              fontWeight: 600,
              fontSize: { xs: "0.9rem", sm: "1rem" },
              color: "success.main",
            }}
          >
            <EmojiIcon e="🌼" />సందేశం: {story.moral}
          </Typography>

          {/* Footer */}
          {seriesName && (
            <Box
              sx={{
                mt: 3,
                pt: 1.5,
                borderTop: "1px solid #eee",
                textAlign: "center",
              }}
            >
              <Typography
                sx={{
                  fontSize: "0.8rem",
                  fontWeight: 600,
                  opacity: 0.8,
                }}
              >
                {seriesName}
              </Typography>
            </Box>
          )}
        </Box>

        {/* Controls */}
        <Box
          sx={{
            mt: 1,
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
          }}
        >
          {enableRead && (
            <Box>
              <IconButton onClick={speak} aria-label="కథ వినండి">
                <VolumeUpIcon color="primary" />
              </IconButton>

              <IconButton onClick={stop} aria-label="ఆపండి">
                <StopCircleIcon color="error" />
              </IconButton>
            </Box>
          )}

          <ShareButtons targetRef={storyRef} />
          <ReadingEntryButton entry={readingEntry} />
        </Box>

        {/* AI Tools */}
        <Button
          fullWidth
          variant="outlined"
          onClick={() => setVoiceOpen((v) => !v)}
          startIcon={<AutoAwesomeRoundedIcon />}
          endIcon={
            voiceOpen ? (
              <ExpandLessRoundedIcon />
            ) : (
              <ExpandMoreRoundedIcon />
            )
          }
          sx={{
            mt: 2,
            borderRadius: 2,
            textTransform: "none",
            fontWeight: 600,
            borderColor: alpha(theme.palette.secondary.main, 0.4),
            color: "secondary.main",
          }}
        >
          <EmojiIcon e="✨" />AI సాధనలు
        </Button>

        {/* AI Panel */}
        <Collapse in={voiceOpen}>
          <Box
            sx={{
              mt: 2,
              p: 2,
              borderRadius: 2,
              background: alpha(theme.palette.background.default, 0.6),
              border: `1px solid ${alpha(theme.palette.secondary.main, 0.2)}`,
            }}
          >
            <Typography
              sx={{
                fontSize: "0.85rem",
                fontWeight: 700,
                color: "secondary.main",
                mb: 1,
              }}
            >
              ధ్వని · కళ · వీడియో
            </Typography>

            <TeluguVoice initialText={voiceText} />
          </Box>
        </Collapse>
      </CardContent>
    </Card>
  );
};

export default StoryCard;