"use client";

import EmojiIcon from "@/app/components/EmojiIcon";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import {
  Stack,
  Typography,
  TextField,
  Chip,
  Box,
  Pagination,
  Container,
  CircularProgress,
  Alert,
  ToggleButtonGroup,
  ToggleButton,
  Button,
  Collapse,
  Divider,
  Drawer,
  IconButton,
  InputAdornment,
  LinearProgress,
  MenuItem,
  Select,
  Skeleton,
  alpha,
  useMediaQuery,
  useTheme,
} from "@yuktishaalaa/yuktai/ui";
import { CodeRounded as CodeRoundedIcon } from "../../lib/yuktai-icons";
import { TimerOutlined as TimerOutlinedIcon } from "@/lib/yuktai-icons";
import { CloudOutlined as CloudOutlinedIcon } from "../../lib/yuktai-icons";
import { HelpOutlineRounded as HelpOutlineRoundedIcon } from "@/lib/yuktai-icons";
import { AutoAwesomeRounded as AutoAwesomeRoundedIcon } from "@/lib/yuktai-icons";
import { TouchAppRounded as TouchAppRoundedIcon } from "../../lib/yuktai-icons";
import { RecordVoiceOverRounded as RecordVoiceOverRoundedIcon } from "@/lib/yuktai-icons";
import { ContrastRounded as ContrastRoundedIcon } from "@/lib/yuktai-icons";
import { PictureAsPdfRounded as PictureAsPdfRoundedIcon } from "@/lib/yuktai-icons";
import { GridOnRounded as GridOnRoundedIcon } from "@/lib/yuktai-icons";

// యుక్తి AI icons — సైట్ అంతా ఒకే రూపం
import { CloseIcon, SearchIcon } from "@yuktishaalaa/yuktai";
import type * as Yuktai from "@yuktishaalaa/yuktai";
import type { GridColumn, GridTheme, YuktaiGridRule } from "@yuktishaalaa/yuktai";

import AksharaPosterCard from "@/app/components/AksharaMalaPoster";
import { splitTeluguAksharas } from "@/lib/telugu-akshara-wasm";
import {
  FAMILY_FALLBACK_VOICE,
  FAMILY_VOICE_EVENT,
  getFamilyVoiceName,
  listRecordedLetters,
} from "@/lib/family-voice";

import { track } from "@/lib/track";
import { announceVoice, isAudioBlob, NO_TELUGU_VOICE, onOtherVoice, pickTeluguVoice, TTS_TIMEOUT_MS, unlockAudio } from "@/lib/voice";

import FamilyVoiceRecorder from "@/app/components/Familyvoicerecorder";
import { exportAksharasToExcel, exportAksharasToPdf } from "@/app/components/exportPoems";

/** యుక్తి AI పట్టిక — బ్రౌజర్‌లో మాత్రమే (server render లేదు) */
const YuktaiGrid = dynamic(() => import("@yuktishaalaa/yuktai").then((m) => m.YuktaiGrid), {
  ssr: false,
  loading: () => <Skeleton variant="rounded" width="100%" height={420} />,
}) as unknown as typeof Yuktai.YuktaiGrid;

/* ================= TYPES ================= */
type Akshara = {
  id: string;
  type: "swaralu" | "vyanjanalu" | "gunintalu";
  letter: string;
  word?: string;
  image?: string;
};

type SimilarResult = {
  clicked: { letter: string; word: string };
  same_type: Akshara[];
  related_from_json: any[];
  source: string;
};

/** "family" = recordings made with FamilyVoiceRecorder (stored on this device) */
type VoiceGender = "male" | "female" | "family";

type ViewMode = "cards" | "grid";

type AnalyzerStats = {
  text: string;
  bytes: number;
  count: number;
  ms: number;
};

type AiWord = {
  word: string;
  meaning_en?: string;
  emoji?: string;
  /** Rust split of the word; null if the WASM check wasn't available */
  aksharas: string[] | null;
};

type AiWordsState =
  | { status: "idle" }
  | { status: "loading"; letter: string }
  | { status: "ready"; letter: string; words: AiWord[]; rejected: number }
  | { status: "error"; letter: string };

/** పట్టికలో ఒక వరుస */
type AksharaRow = {
  id: string;
  letter: string;
  word: string;
  typeLabel: string;
  image: string;
};

/* ================= CONSTANTS ================= */

// Was 100 (all 44 cards mounted at once, each with TTS/canvas/audio refs),
// which caused an Out of Memory crash. 4 fills a 2×2 grid next to the panel.
const PAGE_SIZE = 4;
// పట్టిక వరుసలు తేలికైనవి — అన్ని అక్షరాలు తెస్తాం. సర్వర్ పరిమితిని బట్టి
// పెద్ద సైజు నుండి చిన్నదానికి ప్రయత్నిస్తాం (చివరిది కార్డుల సైజు, అది ఎప్పుడూ పనిచేస్తుంది).
const GRID_CHUNK_SIZES = [50, 20, PAGE_SIZE];
const DEBOUNCE_MS = 400;
const AI_TIMEOUT_MS = 20000;
const PANEL_WIDTH = 380;
const API_BASE = process.env.NEXT_PUBLIC_AI_SERVICE_URL || "/api";
const VIRAMA = "\u0c4d";
const TYPE_TE: Record<Akshara["type"], string> = {
  swaralu: "అచ్చు",
  vyanjanalu: "హల్లు",
  gunintalu: "గుణింతం",
};

const GRID_THEMES: { value: GridTheme; label: string }[] = [
  { value: "default", label: "సాధారణం" },
  { value: "dark", label: "చీకటి" },
  { value: "high-contrast", label: "అధిక కాంట్రాస్ట్" },
  { value: "color-blind", label: "రంగు అంధత్వం" },
  { value: "dyslexia", label: "డిస్లెక్సియా" },
];

const GRID_EXAMPLES = ["క పదం", "క వినిపించు", "క తెరువు", "అచ్చులు", "హల్లులు"];

/* ================= HELPERS ================= */

function useDebouncedValue<T>(value: T, delayMs: number): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delayMs);
    return () => clearTimeout(timer);
  }, [value, delayMs]);
  return debounced;
}

/** Browsers round performance.now() (often to 0.1 ms), so very fast runs can read as 0. */
function formatDuration(ms: number): string {
  if (ms <= 0) return "< 0.1 ms";
  if (ms < 1) return `${Math.round(ms * 1000)} µs`;
  if (ms < 1000) return `${ms.toFixed(1)} ms`;
  return `${(ms / 1000).toFixed(2)} s`;
}

/**
 * Rust check for AI words: the FIRST akshara must be this letter, or this
 * letter with a vowel sign (క → కా, కి are fine). A virama right after the
 * letter means a different conjunct (క → క్ష), so that word is rejected.
 */
function firstAksharaMatches(aksharas: string[], letter: string): boolean {
  const first = aksharas[0];
  if (!first || !first.startsWith(letter)) return false;
  return first.charAt(letter.length) !== VIRAMA;
}

const norm = (s: string) => s.normalize("NFC").trim();

/** ప్రశ్నలో ఏ అక్షరం ఉందో — పొడవైనది ముందు ("క్ష" ను "క" గా పొరబడకుండా) */
function findLetter(input: string, rows: AksharaRow[]): AksharaRow | undefined {
  const text = norm(input);
  return [...rows].sort((a, b) => b.letter.length - a.letter.length).find((r) => text.startsWith(norm(r.letter)));
}

/* ================= HOW-IT-WORKS PANEL ================= */

function HowItWorks({
  stats,
  wasmLoadMs,
}: {
  stats: AnalyzerStats | null;
  wasmLoadMs: number | null;
}) {
  const steps = [
    {
      title: "మీరు టైప్ చేస్తారు",
      detail: stats ? `"${stats.text}"` : "సెర్చ్ బాక్స్‌లో ఒక తెలుగు పదం టైప్ చేయండి",
    },
    {
      title: `${DEBOUNCE_MS} ms ఆగడం (debounce)`,
      detail: "ప్రతి కీ నొక్కినప్పుడు కాకుండా, టైపింగ్ ఆపిన తర్వాతే పని మొదలవుతుంది",
    },
    {
      title: "UTF-8 బైట్లుగా మార్చడం",
      detail: stats
        ? `${stats.bytes} బైట్లు (ప్రతి తెలుగు గుర్తుకు 3 బైట్లు)`
        : "TextEncoder తో పదాన్ని బైట్లుగా మారుస్తాం",
    },
    {
      title: "WebAssembly మెమరీలో రాయడం",
      detail: "input_ptr() చూపించే చోట బైట్లను నేరుగా రాస్తాం",
    },
    {
      title: "Rust analyze() పని చేస్తుంది",
      detail: stats
        ? `${stats.count} అక్షరాలుగా విడదీసింది — ${formatDuration(stats.ms)}`
        : "క్ + ష వంటి సంయుక్తాక్షరాలను ఒకే అక్షరంగా ఉంచుతుంది",
    },
    {
      title: "ఫలితం చదివి చూపించడం",
      detail: "output_ptr() నుండి చదివి, U+001F గుర్తు దగ్గర విడదీసి చిప్స్‌గా చూపిస్తాం",
    },
  ];

  const whyRust = [
    "వేగం — Rust నేరుగా WebAssembly గా కంపైల్ అవుతుంది; మెమరీ శుభ్రపరిచే విరామాలు (GC) ఉండవు",
    "భద్రత — బఫర్ పరిమితులు దాటకుండా Rust చూసుకుంటుంది",
    "చిన్న ఫైల్ — ఒక్కసారి డౌన్‌లోడ్ అయితే బ్రౌజర్ కాష్‌లో ఉంటుంది",
    "సర్వర్ అవసరం లేదు — విశ్లేషణ మొత్తం మీ బ్రౌజర్‌లోనే జరుగుతుంది",
    "AI తనిఖీ — AI సూచించిన పదాలను చూపించే ముందు Rust సరిచూస్తుంది",
  ];

  return (
    <Box
      sx={{
        mt: 1.5,
        p: 2,
        border: "1px dashed",
        borderColor: "secondary.main",
        borderRadius: 2,
        textAlign: "left",
      }}
    >
      <Typography variant="subtitle2" fontWeight={800} sx={{ mb: 1.5 }}>
        అక్షరాల విశ్లేషణ ఎలా జరుగుతుంది?
      </Typography>

      <Stack spacing={1.25}>
        {steps.map((step, i) => (
          <Stack key={step.title} direction="row" spacing={1.25} alignItems="flex-start">
            <Box
              sx={{
                minWidth: 24,
                height: 24,
                borderRadius: "50%",
                bgcolor: "secondary.main",
                color: "secondary.contrastText",
                display: "grid",
                placeItems: "center",
                fontSize: 12,
                fontWeight: 700,
              }}
            >
              {i + 1}
            </Box>
            <Box>
              <Typography variant="body2" fontWeight={700}>
                {step.title}
              </Typography>
              <Typography variant="caption" sx={{ opacity: 0.8 }}>
                {step.detail}
              </Typography>
            </Box>
          </Stack>
        ))}
      </Stack>

      {wasmLoadMs !== null && (
        <Typography variant="caption" sx={{ display: "block", mt: 1.5, opacity: 0.75 }}>
          <EmojiIcon e="📥" />WASM లోడ్ సమయం: {formatDuration(wasmLoadMs)} (పేజీ తెరిచినప్పుడు ఒక్కసారి మాత్రమే)
        </Typography>
      )}

      <Divider sx={{ my: 1.5 }} />

      <Typography variant="subtitle2" fontWeight={800} sx={{ mb: 1 }}>
        Rust ఎందుకు?
      </Typography>
      <Stack spacing={0.5}>
        {whyRust.map((line) => (
          <Typography key={line} variant="caption" sx={{ opacity: 0.85 }}>
            {line}
          </Typography>
        ))}
      </Stack>
    </Box>
  );
}

/* ================= AI WORDS PANEL ================= */

function AiWordsPanel({
  state,
  onSpeak,
  speaking,
  familyMode,
}: {
  state: Exclude<AiWordsState, { status: "idle" }>;
  onSpeak: (word: string) => void;
  /** the word being spoken now (null = silent) */
  speaking: string | null;
  familyMode: boolean;
}) {
  return (
    <Box sx={{ p: 2, borderRadius: "12px", border: "1px solid", borderColor: "divider", bgcolor: "background.paper" }}>
      <Stack direction="row" spacing={1} alignItems="center" useFlexGap flexWrap="wrap" sx={{ mb: 1.5 }}>
        <AutoAwesomeRoundedIcon color="secondary" fontSize="small" />
        <Typography fontWeight={700}>
          &quot;{state.letter}&quot; తో మొదలయ్యే పదాలు
        </Typography>
      </Stack>
      <Stack direction="row" spacing={0.75} useFlexGap flexWrap="wrap" sx={{ mb: 1.5 }}>
        <Chip size="small" label="AI · Groq" variant="outlined" />
        <Chip size="small" icon={<CodeRoundedIcon />} label="Rust తనిఖీ" variant="outlined" color="secondary" />
      </Stack>

      {state.status === "loading" && (
        <Stack direction="row" spacing={1} alignItems="center">
          <CircularProgress size={18} />
          <Typography variant="body2" sx={{ opacity: 0.7 }}>
            AI పదాలు వెతుకుతోంది...
          </Typography>
        </Stack>
      )}

      {state.status === "error" && (
        <Typography variant="body2" color="text.secondary">
          AI పదాలు ఇప్పుడు అందుబాటులో లేవు. కొద్దిసేపటి తర్వాత మళ్ళీ కార్డ్‌పై నొక్కండి.
        </Typography>
      )}

      {state.status === "ready" && state.words.length === 0 && (
        <Typography variant="body2" color="text.secondary">
          ఈ అక్షరానికి సరైన పదాలు దొరకలేదు.
        </Typography>
      )}

      {state.status === "ready" && state.words.length > 0 && (
        <>
          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fill, minmax(120px, 1fr))",
              gap: 1.25,
            }}
          >
            {state.words.map((w) => (
              <Box
                key={w.word}
                component="button"
                type="button"
                onClick={() => onSpeak(w.word)}
                aria-label={speaking === w.word ? `${w.word} — వినిపిస్తోంది` : `${w.word} వినండి`}
                aria-pressed={speaking === w.word}
                sx={{
                  p: 1.25,
                  minHeight: 48,
                  border: speaking === w.word ? "2px solid" : "1px solid",
                  borderColor: speaking === w.word ? "secondary.main" : "divider",
                  borderRadius: 2,
                  bgcolor: "background.paper",
                  font: "inherit",
                  color: "inherit",
                  textAlign: "center",
                  cursor: "pointer",
                  "&:hover": { borderColor: "secondary.main" },
                  "&:focus-visible": { outline: "2px solid", outlineColor: "secondary.main", outlineOffset: 2 },
                }}
              >
                {w.emoji && <Typography sx={{ fontSize: 26, lineHeight: 1.2 }}>{w.emoji}</Typography>}
                <Typography sx={{ fontWeight: 800, fontSize: "1.2rem" }}>
                  {speaking === w.word && <span aria-hidden><EmojiIcon e="🔊" /></span>}
                  {w.word}
                </Typography>
                {w.aksharas && w.aksharas.length > 1 && (
                  <Typography variant="caption" sx={{ display: "block", opacity: 0.75 }}>
                    {w.aksharas.join(" · ")}
                  </Typography>
                )}
                {w.meaning_en && (
                  <Typography variant="caption" sx={{ display: "block", opacity: 0.55 }}>
                    {w.meaning_en}
                  </Typography>
                )}
              </Box>
            ))}
          </Box>

          <Typography variant="caption" sx={{ display: "block", mt: 1, opacity: 0.6 }}>
            <EmojiIcon e="🔊" />పదంపై నొక్కితే వినిపిస్తుంది; మళ్ళీ నొక్కితే ఆగుతుంది
            {familyMode && " • మీ గొంతు రికార్డ్ చేసిన అక్షరాలకే — ఈ పదాలు కంప్యూటర్ స్వరంలో వినిపిస్తాయి"}
            {state.rejected > 0 &&
              ` • Rust తనిఖీలో ${state.rejected} సరిపోని పదం(లు) తొలగించబడ్డాయి`}
          </Typography>
        </>
      )}
    </Box>
  );
}

/* ================= CARD RESULTS (side panel / bottom sheet) ================= */

function CardResults({
  selected,
  similar,
  similarLoading,
  aiWords,
  onSpeak,
  onPickLetter,
  card,
  isGrid = false,
  speaking,
  familyMode,
}: {
  speaking: string | null;
  familyMode: boolean;
  selected: Akshara | null;
  similar: SimilarResult | null;
  similarLoading: boolean;
  aiWords: AiWordsState;
  onSpeak: (word: string) => void;
  onPickLetter: (letter: string) => void;
  /** పట్టిక మోడ్‌లో: ఎంచుకున్న అక్షరం పూర్తి కార్డ్ (వినండి, చెప్పండి, రాయండి) */
  card?: React.ReactNode;
  isGrid?: boolean;
}) {
  if (!selected) {
    return (
      <Box
        sx={{
          p: 3,
          border: "1px dashed",
          borderColor: "divider",
          borderRadius: "12px",
          textAlign: "center",
        }}
      >
        <TouchAppRoundedIcon color="secondary" sx={{ fontSize: 36, mb: 1 }} />
        <Typography fontWeight={700}>
          {isGrid ? "పట్టికలో ఏదైనా అక్షరంపై నొక్కండి" : "ఏదైనా అక్షరం కార్డ్‌పై నొక్కండి"}
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
          {isGrid
            ? "ఆ అక్షరం కార్డ్ (వినండి, చెప్పండి, రాయండి), సంబంధిత అక్షరాలు, AI పదాలు ఇక్కడ కనిపిస్తాయి."
            : "సంబంధిత అక్షరాలు, AI సూచించిన కొత్త పదాలు ఇక్కడ కనిపిస్తాయి."}
        </Typography>
      </Box>
    );
  }

  return (
    <Stack spacing={2}>
      {/* పట్టిక మోడ్: పూర్తి కార్డ్ | కార్డుల మోడ్: చిన్న శీర్షిక (కార్డ్ ఇప్పటికే ఎడమ వైపు ఉంది) */}
      {card ? (
        <Box onClick={(e) => e.stopPropagation()}>{card}</Box>
      ) : (
      <Stack direction="row" spacing={2} alignItems="center">
        <Box
          sx={{
            minWidth: 64,
            height: 64,
            px: 1,
            borderRadius: "12px",
            bgcolor: "secondary.main",
            color: "secondary.contrastText",
            display: "grid",
            placeItems: "center",
            fontSize: 34,
            fontWeight: 900,
          }}
        >
          {selected.letter}
        </Box>
        <Box>
          <Typography variant="caption" color="text.secondary">
            ఎంచుకున్న అక్షరం
          </Typography>
          {selected.word && (
            <Typography variant="h6" fontWeight={800} sx={{ lineHeight: 1.2 }}>
              {selected.word}
            </Typography>
          )}
        </Box>
      </Stack>
      )}

      {/* Related letters */}
      <Box sx={{ p: 2, borderRadius: "12px", border: "1px solid", borderColor: "divider", bgcolor: "background.paper" }}>
        <Typography fontWeight={700} sx={{ mb: 1 }}>
          సంబంధిత అక్షరాలు
        </Typography>
        {similarLoading && <CircularProgress size={20} />}
        {!similarLoading && similar && similar.same_type.length > 0 && (
          <Stack direction="row" spacing={1} useFlexGap flexWrap="wrap">
            {similar.same_type.map((s) => (
              <Chip
                key={s.id}
                label={`${s.letter} — ${s.word || ""}`}
                clickable
                onClick={() => onPickLetter(s.letter)}
                aria-label={`${s.letter} అక్షరం చూడండి`}
              />
            ))}
          </Stack>
        )}
        {!similarLoading && (!similar || similar.same_type.length === 0) && (
          <Typography variant="body2" color="text.secondary">
            సంబంధిత అక్షరాలు దొరకలేదు.
          </Typography>
        )}
      </Box>

      {/* AI words */}
      {aiWords.status !== "idle" && <AiWordsPanel state={aiWords} onSpeak={onSpeak} speaking={speaking} familyMode={familyMode} />}
    </Stack>
  );
}

/* ================= YUKTAI GRID (అక్షరాల పట్టిక) ================= */

const GRID_COLUMNS: GridColumn<AksharaRow>[] = [
  {
    key: "image",
    label: "చిత్రం",
    sortable: false,
    hiddenOnMobile: true,
    width: 90,
    render: (value, row) =>
      value ? (
        <Box
          component="img"
          src={String(value)}
          alt={row.word || row.letter}
          loading="lazy"
          sx={{ width: 56, height: 56, objectFit: "contain", display: "block" }}
        />
      ) : null,
  },
  {
    key: "letter",
    label: "అక్షరం",
    width: 100,
    render: (value) => (
      <Box sx={{ fontSize: "2rem", fontWeight: 900, lineHeight: 1.2, color: "var(--primary, #1f4e8c)" }}>{String(value ?? "")}</Box>
    ),
  },
  {
    key: "word",
    label: "పదం",
    render: (value) => <Box sx={{ fontSize: "1.15rem", fontWeight: 700 }}>{String(value ?? "")}</Box>,
  },
  { key: "typeLabel", label: "వర్గం", width: 110 },
];

function buildAksharaRules(onOpen: (row: AksharaRow) => void, onSpeak: (text: string) => void): YuktaiGridRule<AksharaRow>[] {
  const byType = (data: AksharaRow[], type: string) => data.filter((r) => r.typeLabel === type);
  return [
    {
      name: "help",
      phrases: ["ఏం అడగవచ్చు", "ఏమి అడగవచ్చు", "సహాయం", "help"],
      description: "What can be asked.",
      execute: () => `ఇలా అడగండి: ${GRID_EXAMPLES.join(" • ")}`,
    },
    {
      name: "vowels",
      phrases: ["అచ్చులు"],
      description: "List the vowels (highlighted).",
      execute: ({ data, executeTool }) => {
        const list = byType(data, TYPE_TE.swaralu);
        if (!list.length) return "ఈ జాబితాలో అచ్చులు లేవు.";
        void executeTool("highlight", { ids: list.map((r) => r.id) });
        return `${list.length} అచ్చులు: ${list.map((r) => r.letter).join(" ")}`;
      },
    },
    {
      name: "consonants",
      phrases: ["హల్లులు"],
      description: "List the consonants (highlighted).",
      execute: ({ data, executeTool }) => {
        const list = byType(data, TYPE_TE.vyanjanalu);
        if (!list.length) return "ఈ జాబితాలో హల్లులు లేవు.";
        void executeTool("highlight", { ids: list.map((r) => r.id) });
        return `${list.length} హల్లులు: ${list.map((r) => r.letter).join(" ")}`;
      },
    },
    {
      name: "word-of-letter",
      phrases: ["పదం", "పదము", "word"],
      description: "The word for a letter.",
      execute: ({ input, data, executeTool }) => {
        const row = findLetter(input, data);
        if (!row) return 'ఏ అక్షరం? ఉదా: "క పదం".';
        void executeTool("highlight", { ids: [row.id] });
        return row.word ? `"${row.letter}" — ${row.word}` : `"${row.letter}" కు పదం లేదు.`;
      },
    },
    {
      name: "speak",
      phrases: ["వినిపించు", "వినిపించండి", "చదువు", "speak"],
      description: "Say a letter and its word aloud.",
      execute: ({ input, data }) => {
        const row = findLetter(input, data);
        if (!row) return 'ఏ అక్షరం? ఉదా: "క వినిపించు".';
        onSpeak(row.word ? `${row.letter} ... ${row.word}` : row.letter);
        return `"${row.letter}" వినిపిస్తున్నాను.`;
      },
    },
    {
      // General "open" — LAST, so the specific rules win
      name: "open-letter",
      phrases: ["తెరువు", "తెరవండి", "చూపించు", "చూపించండి", "open", "show"],
      description: "Open a letter (related letters + AI words).",
      execute: ({ input, data }) => {
        const row = findLetter(input, data);
        if (!row) return 'ఏ అక్షరం? ఉదా: "క తెరువు".';
        onOpen(row);
        return `"${row.letter}" తెరుస్తున్నాను.`;
      },
    },
  ];
}

/* ================= MAIN COMPONENT ================= */

export default function AksharamalaParent() {
  const theme = useTheme();
  const isDesktop = useMediaQuery(theme.breakpoints.up("md"));

  const [search, setSearch] = useState("");
  const debouncedSearch = useDebouncedValue(search, DEBOUNCE_MS);

  // Rust / WASM analyzer
  const [aksharas, setAksharas] = useState<string[]>([]);
  const [analyzerState, setAnalyzerState] = useState<"idle" | "loading" | "ready" | "error">("idle");
  const [stats, setStats] = useState<AnalyzerStats | null>(null);
  const [wasmLoadMs, setWasmLoadMs] = useState<number | null>(null);
  const [showHowItWorks, setShowHowItWorks] = useState(false);
  const wasmReadyRef = useRef<Promise<void> | null>(null);

  // List / filters
  const [page, setPage] = useState(1);
  const [typeFilter, setTypeFilter] = useState<"all" | "swaralu" | "vyanjanalu">("all");
  const [voiceGender, setVoiceGender] = useState<VoiceGender>("female");

  // కార్డులు / యుక్తి AI పట్టిక
  const [viewMode, setViewMode] = useState<ViewMode>("cards");
  const [gridTheme, setGridTheme] = useState<GridTheme>("default");
  // PDF / Excel డౌన్‌లోడ్ — 10% → 100% తెలుగు సందేశాలతో
  const [exportJob, setExportJob] = useState<{ percent: number; message: string } | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);

  // Family voice recordings
  const [recorderOpen, setRecorderOpen] = useState(false);
  const [familyCount, setFamilyCount] = useState(0);
  const [familyName, setFamilyName] = useState("");

  const [items, setItems] = useState<Akshara[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [pageCount, setPageCount] = useState(1);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [apiMs, setApiMs] = useState<number | null>(null);

  const [sametaluMatches, setSametaluMatches] = useState<string[]>([]);

  // Card click → side panel (desktop) / bottom sheet (mobile)
  const [selected, setSelected] = useState<Akshara | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [similar, setSimilar] = useState<SimilarResult | null>(null);
  const [similarLoading, setSimilarLoading] = useState(false);
  const [aiWords, setAiWords] = useState<AiWordsState>({ status: "idle" });
  const clickIdRef = useRef(0); // ignores late answers from an older click
  const audioRef = useRef<HTMLAudioElement | null>(null);

  // Speaking: one sound at a time; a newer tap always wins over an older one
  const [speaking, setSpeaking] = useState<string | null>(null);
  const speakingRef = useRef<string | null>(null);
  const speakIdRef = useRef(0);
  const ttsAbortRef = useRef<AbortController | null>(null);
  const audioUrlRef = useRef<string | null>(null);
  const [voiceNotice, setVoiceNotice] = useState<string | null>(null);

  const isGrid = viewMode === "grid";

  /* 1. Preload WASM once, so the search timer measures only the analysis */
  useEffect(() => {
    if (wasmReadyRef.current) return;
    const t0 = performance.now();
    wasmReadyRef.current = splitTeluguAksharas("అ")
      .then(() => setWasmLoadMs(performance.now() - t0))
      .catch(() => {
        /* a real failure will show up on the first search */
      });
  }, []);

  /** Stops whatever this page is saying (server audio, device voice, pending request) */
  const stopSpeaking = useCallback(() => {
    speakIdRef.current++; // any answer still on its way is now ignored
    ttsAbortRef.current?.abort();
    ttsAbortRef.current = null;
    audioRef.current?.pause();
    if (audioUrlRef.current) {
      URL.revokeObjectURL(audioUrlRef.current); // was leaking when a sound was cut short
      audioUrlRef.current = null;
    }
    if ("speechSynthesis" in window) window.speechSynthesis.cancel();
    speakingRef.current = null;
    setSpeaking(null);
  }, []);

  // Leaving the page → silence.
  // A letter card (or any other player on the page) starts → our word stops, so two voices never overlap.
  useEffect(() => {
    const onOtherPlay = (e: Event) => {
      if (e.target !== audioRef.current && speakingRef.current) stopSpeaking();
    };
    document.addEventListener("play", onOtherPlay, true); // media in the page (videos …) — capture
    const off = onOtherVoice("aksharamala-ai-words", () => speakingRef.current && stopSpeaking()); // letter cards
    return () => {
      document.removeEventListener("play", onOtherPlay, true);
      off();
      stopSpeaking();
    };
  }, [stopSpeaking]);

  // Keep the family-voice option in sync with what has been recorded
  useEffect(() => {
    const refresh = async () => {
      setFamilyCount((await listRecordedLetters()).length);
      setFamilyName(getFamilyVoiceName());
    };
    refresh();
    window.addEventListener(FAMILY_VOICE_EVENT, refresh);
    return () => window.removeEventListener(FAMILY_VOICE_EVENT, refresh);
  }, []);

  // If every recording was deleted, switch back to a computer voice
  useEffect(() => {
    if (familyCount === 0 && voiceGender === "family") setVoiceGender("female");
  }, [familyCount, voiceGender]);

  // Close the mobile sheet if the screen becomes wide (rotation, resize)
  useEffect(() => {
    if (isDesktop) setSheetOpen(false);
  }, [isDesktop]);

  /* 2. Split the search text with Rust, and time it */
  useEffect(() => {
    const text = debouncedSearch.trim();
    if (!/[\u0c00-\u0c7f]/u.test(text)) {
      setAksharas([]);
      setStats(null);
      setAnalyzerState("idle");
      return;
    }

    let active = true;
    setAnalyzerState("loading");

    (async () => {
      try {
        await wasmReadyRef.current;
        const t0 = performance.now();
        const segments = await splitTeluguAksharas(text);
        const ms = performance.now() - t0;
        if (!active) return;

        track("search");
        setAksharas(segments);
        setStats({
          text,
          bytes: new TextEncoder().encode(text).length,
          count: segments.length,
          ms,
        });
        setAnalyzerState("ready");
      } catch {
        if (active) setAnalyzerState("error");
      }
    })();

    return () => {
      active = false;
    };
  }, [debouncedSearch]);

  /* 3. Fetch the list from the server, and time it.
        Cards: 4 per page. Grid: every letter — fetched in pages the server allows
        (tries 50, then 20, then 4 per request), so a server page-size limit never breaks it. */
  useEffect(() => {
    const controller = new AbortController();

    const resetResults = () => {
      setItems([]);
      setTotalCount(0);
      setPageCount(1);
      setSametaluMatches([]);
      setApiMs(null);
    };

    type PageResult =
      | { ok: true; data: { items?: Akshara[]; total_count?: number; page_count?: number; sametalu_matches?: string[] } }
      | { ok: false; status: number; statusText: string; body: string };

    const getPage = async (p: number, size: number): Promise<PageResult> => {
      const url = `${API_BASE}/aksharamala?${new URLSearchParams({
        search: debouncedSearch,
        type: typeFilter,
        page: String(p),
        page_size: String(size),
      })}`;
      const res = await fetch(url, { signal: controller.signal });
      if (!res.ok) return { ok: false, status: res.status, statusText: res.statusText, body: await res.text() };
      return { ok: true, data: await res.json() };
    };

    const showError = (r: Extract<PageResult, { ok: false }>) => {
      console.error(`[Aksharamala] ${r.status} ${r.statusText}\n${r.body}`);
      setErrorMsg(`API ఎర్రర్ (${r.status}): ${r.body.slice(0, 200) || r.statusText}`);
      resetResults();
    };

    const fetchData = async () => {
      setLoading(true);
      setErrorMsg(null);
      const t0 = performance.now();

      try {
        if (!isGrid) {
          const r = await getPage(page, PAGE_SIZE);
          if (controller.signal.aborted) return;
          if (!r.ok) return showError(r);
          setApiMs(performance.now() - t0);
          setItems(r.data.items || []);
          setTotalCount(r.data.total_count || 0);
          setPageCount(r.data.page_count || 1);
          setSametaluMatches(r.data.sametalu_matches || []);
          return;
        }

        // Grid: largest page size the server accepts, then the remaining pages
        let lastError: Extract<PageResult, { ok: false }> | null = null;
        for (const size of GRID_CHUNK_SIZES) {
          const first = await getPage(1, size);
          if (controller.signal.aborted) return;
          if (!first.ok) {
            lastError = first;
            if (first.status === 400 || first.status === 422) continue; // too big — try smaller
            break;
          }

          const all: Akshara[] = [...(first.data.items || [])];
          const pages = first.data.page_count || 1;
          for (let p = 2; p <= pages; p++) {
            const next = await getPage(p, size);
            if (controller.signal.aborted) return;
            if (!next.ok) return showError(next);
            all.push(...(next.data.items || []));
          }

          setApiMs(performance.now() - t0);
          setItems(all);
          setTotalCount(first.data.total_count || all.length);
          setPageCount(1);
          setSametaluMatches(first.data.sametalu_matches || []);
          return;
        }
        if (lastError) showError(lastError);
      } catch (err) {
        if (controller.signal.aborted) return; // a newer search replaced this one
        console.error("[Aksharamala] fetch failed:", err);
        setErrorMsg(err instanceof Error ? err.message : "తెలియని ఎర్రర్ వచ్చింది.");
        resetResults();
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    };

    fetchData();
    return () => controller.abort();
  }, [debouncedSearch, typeFilter, page, isGrid]);

  /* 4. Card click: similar letters (fast) and AI words (slower), in parallel */

  const loadSimilar = async (a: Akshara, clickId: number) => {
    setSimilarLoading(true);
    setSimilar(null);
    try {
      const params = new URLSearchParams({ endpoint: "similar", letter: a.letter, word: a.word || "" });
      const res = await fetch(`${API_BASE}/aksharamala?${params}`);
      if (!res.ok) {
        console.error(`[Aksharamala Similar] ${res.status} ${res.statusText}`);
        return;
      }
      const data = await res.json();
      if (clickId === clickIdRef.current) setSimilar(data);
    } catch (err) {
      console.error("[Aksharamala Similar] fetch failed:", err);
    } finally {
      if (clickId === clickIdRef.current) setSimilarLoading(false);
    }
  };

  const loadAiWords = async (a: Akshara, clickId: number) => {
    setAiWords({ status: "loading", letter: a.letter });

    // Don't spin forever if Groq is slow: give up after AI_TIMEOUT_MS
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), AI_TIMEOUT_MS);

    try {
      const params = new URLSearchParams({ endpoint: "ai_words", letter: a.letter, word: a.word || "" });
      const res = await fetch(`${API_BASE}/aksharamala?${params}`, { signal: controller.signal });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.detail || data.error || `AI words ${res.status}`);

      // Rust check: keep only words whose first akshara really is this letter.
      // If WASM isn't available, keep the word (the server already checked it).
      const checked: AiWord[] = await Promise.all(
        (data.words || []).map(async (w: Omit<AiWord, "aksharas">) => ({
          ...w,
          aksharas: await splitTeluguAksharas(w.word).catch(() => null),
        }))
      );
      const valid = checked.filter((w) => w.aksharas === null || firstAksharaMatches(w.aksharas, a.letter));

      if (clickId !== clickIdRef.current) return;
      setAiWords({
        status: "ready",
        letter: a.letter,
        words: valid,
        rejected: checked.length - valid.length,
      });
    } catch (err) {
      console.error("[Aksharamala AI words] failed:", err);
      if (clickId === clickIdRef.current) setAiWords({ status: "error", letter: a.letter });
    } finally {
      clearTimeout(timer);
    }
  };

  const handleCardClick = (a: Akshara) => {
    const clickId = ++clickIdRef.current;
    track("letter_open", { letter: a.letter });
    stopSpeaking(); // the previous letter's word must not keep talking
    setSelected(a);
    if (!isDesktop) setSheetOpen(true);
    loadSimilar(a, clickId);
    loadAiWords(a, clickId);
  };

  /** A related-letter chip was tapped: show that letter's card. */
  const handlePickLetter = (letter: string) => {
    setSheetOpen(false);
    setTypeFilter("all");
    setViewMode("cards");
    setSearch(letter);
    setPage(1);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  /** Device voice — only when the TTS server fails. Says plainly when the device has no Telugu voice. */
  const speakWithDevice = async (text: string, id: number) => {
    if (!("speechSynthesis" in window)) {
      setVoiceNotice("ఈ బ్రౌజర్‌లో స్వరం అందుబాటులో లేదు. ఇంటర్నెట్ చూసి మళ్ళీ నొక్కండి.");
      return stopSpeaking();
    }
    const voice = await pickTeluguVoice(voiceGender === "family" ? "female" : voiceGender);
    if (id !== speakIdRef.current) return;
    const utterance = new SpeechSynthesisUtterance(text);
    // A Telugu voice if the list shows one. Android often lists none but still
    // speaks Telugu when asked with lang "te-IN" — so try anyway.
    if (voice) utterance.voice = voice;
    utterance.lang = voice?.lang ?? "te-IN";
    utterance.rate = 0.8; // slower for older listeners
    const end = () => {
      if (id === speakIdRef.current) {
        speakingRef.current = null;
        setSpeaking(null);
      }
    };
    utterance.onend = end;
    utterance.onerror = () => {
      end();
      if (id === speakIdRef.current) setVoiceNotice(NO_TELUGU_VOICE);
    };
    window.speechSynthesis.speak(utterance);
  };

  /** Speaks an AI word: same TTS as the cards; device voice as fallback.
      Tapping the word that is playing stops it. */
  const speakWord = async (text: string) => {
    if (speakingRef.current === text) return stopSpeaking();

    track("ai_word_speak", { letter: selected?.letter });
    stopSpeaking();
    setVoiceNotice(null);
    // the letter cards (and any player on the page) go quiet
    announceVoice("aksharamala-ai-words");
    document.querySelectorAll<HTMLMediaElement>("audio, video").forEach((m) => m.pause());

    const id = speakIdRef.current;
    speakingRef.current = text;
    setSpeaking(text);

    // Unlock audio NOW, inside the tap (iPhone blocks play() after an await)
    const audio = unlockAudio(audioRef.current);
    audioRef.current = audio;

    const controller = new AbortController();
    ttsAbortRef.current = controller;
    const timer = setTimeout(() => controller.abort(), TTS_TIMEOUT_MS);

    try {
      const res = await fetch("/api/tts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          text,
          source: "edge",
          // AI words aren't recorded, so the family option uses a computer voice here
          voice: voiceGender === "family" ? FAMILY_FALLBACK_VOICE : voiceGender,
        }),
      });
      if (!res.ok) throw new Error(`TTS API ${res.status}`);
      const blob = await res.blob();
      if (id !== speakIdRef.current) return; // a newer tap took over
      // a 200 with an error page / empty body is not sound
      if (!isAudioBlob(blob)) throw new Error(`TTS gave ${blob.type || "nothing"} (${blob.size} bytes)`);

      const url = URL.createObjectURL(blob);
      audioUrlRef.current = url;
      audio.onended = () => {
        if (id === speakIdRef.current) stopSpeaking();
      };
      audio.onerror = () => {
        if (id === speakIdRef.current && audio.src === url) void speakWithDevice(text, id);
      };
      audio.src = url;
      await audio.play();
    } catch (err) {
      if (id !== speakIdRef.current) return; // stopped or replaced — stay quiet
      console.warn("[Aksharamala] TTS failed, using device voice:", err);
      await speakWithDevice(text, id);
    } finally {
      clearTimeout(timer);
    }
  };

  const handleFilter = (type: "all" | "swaralu" | "vyanjanalu") => {
    setTypeFilter(type);
    setPage(1);
  };

  /* Grid rows + AI rules (rules call the latest handlers through a ref) */
  const gridRows = useMemo<AksharaRow[]>(
    () =>
      items.map((a) => ({
        id: a.id,
        letter: a.letter,
        word: a.word || "",
        typeLabel: TYPE_TE[a.type] ?? a.type,
        image: a.image || "",
      })),
    [items]
  );

  const handlersRef = useRef({ open: (_r: AksharaRow) => {}, speak: (_t: string) => {} });
  handlersRef.current = {
    open: (row) => {
      const a = items.find((x) => x.id === row.id);
      if (a) handleCardClick(a);
    },
    speak: (text) => {
      void speakWord(text);
    },
  };
  const gridRules = useMemo(
    () =>
      buildAksharaRules(
        (row) => handlersRef.current.open(row),
        (text) => handlersRef.current.speak(text)
      ),
    []
  );

  const resultsPanel = (
    <CardResults
      selected={selected}
      similar={similar}
      similarLoading={similarLoading}
      aiWords={aiWords}
      onSpeak={speakWord}
      onPickLetter={handlePickLetter}
      isGrid={isGrid}
      speaking={speaking}
      familyMode={voiceGender === "family"}
      card={
        // పట్టికలో కార్డులు లేవు — ఎంచుకున్న ఒక్క అక్షరం కార్డ్ మాత్రమే (memory సురక్షితం).
        // key = అక్షరం id → వేరే అక్షరం ఎంచుకుంటే కార్డ్ కొత్తగా మొదలవుతుంది (పాత ఆడియో, రాత ఆగుతాయి)
        isGrid && selected ? (
          <AksharaPosterCard key={selected.id} akshara={selected} enableRead={true} voiceGender={voiceGender} />
        ) : undefined
      }
    />
  );

  const gridBorder = alpha(theme.palette.divider, 0.9);

  /* ---------- PDF / Excel: పట్టికలో ఉన్న అక్షరాలు (పై filter, search తో) ---------- */
  const exportBusy = exportJob !== null && exportJob.percent < 100;
  const exportTitle =
    typeFilter === "swaralu" ? "తెలుగు అక్షరమాల — అచ్చులు" : typeFilter === "vyanjanalu" ? "తెలుగు అక్షరమాల — హల్లులు" : "తెలుగు అక్షరమాల";

  const runExport = (kind: "pdf" | "excel") => {
    if (exportBusy || !gridRows.length) return;
    setExportError(null);
    const onProgress = (percent: number, message: string) => setExportJob({ percent, message });
    // await లేకుండా నేరుగా పిలుపు — iPhone లో PDF tab బటన్ నొక్కిన వెంటనే తెరుచుకోవాలి
    const job = kind === "pdf" ? exportAksharasToPdf(exportTitle, gridRows, onProgress) : exportAksharasToExcel(exportTitle, gridRows, onProgress);
    job
      .then(() => setTimeout(() => setExportJob(null), 3000))
      .catch((err: unknown) => {
        console.error(`[Aksharamala] ${kind} export failed:`, err);
        setExportJob(null);
        setExportError(
          err instanceof Error && err.message === "Popup blocked"
            ? "బ్రౌజర్ కొత్త tab ను ఆపింది. ఈ సైట్‌కి popups అనుమతించి మళ్ళీ ప్రయత్నించండి."
            : `${kind === "pdf" ? "PDF" : "Excel"} తయారు కాలేదు. మళ్ళీ ప్రయత్నించండి.`
        );
      });
  };

  return (
    <Container maxWidth="lg">
      <Stack spacing={4} sx={{ py: 6 }}>
        {/* HEADER (kept narrow so the search box doesn't stretch too wide) */}
        <Box textAlign="center" sx={{ maxWidth: 760, mx: "auto", width: "100%" }}>
          <Stack direction="row" spacing={1} justifyContent="center" flexWrap="wrap" sx={{ mb: 2 }}>
            <Chip label="అన్నీ" clickable color={typeFilter === "all" ? "primary" : "default"} onClick={() => handleFilter("all")} />
            <Chip label="అచ్చులు" clickable color={typeFilter === "swaralu" ? "primary" : "default"} onClick={() => handleFilter("swaralu")} />
            <Chip label="హల్లులు" clickable color={typeFilter === "vyanjanalu" ? "primary" : "default"} onClick={() => handleFilter("vyanjanalu")} />
          </Stack>

          <Stack
            direction="row"
            spacing={1}
            justifyContent="center"
            alignItems="center"
            useFlexGap
            flexWrap="wrap"
            sx={{ mb: 2 }}
          >
            <Typography id="voice-label" variant="body2" sx={{ color: "text.secondary" }}><EmojiIcon e="🔊" />స్వరం:</Typography>
            <ToggleButtonGroup
              size="small"
              value={voiceGender}
              exclusive
              aria-labelledby="voice-label"
              onChange={(_, v) => {
                if (!v) return;
                stopSpeaking(); // the old voice must not keep talking
                setVoiceNotice(null);
                setVoiceGender(v);
                if (v === "family") track("family_voice_on");
              }}
              sx={{ flexWrap: "wrap", justifyContent: "center" }}
            >
              <ToggleButton value="male" sx={{ textTransform: "none", px: { xs: 1.25, sm: 2 } }}><EmojiIcon e="🎙️" />మగ స్వరం</ToggleButton>
              <ToggleButton value="female" sx={{ textTransform: "none", px: { xs: 1.25, sm: 2 } }}><EmojiIcon e="👩" />స్త్రీ స్వరం</ToggleButton>
              {familyCount > 0 && (
                <ToggleButton value="family" sx={{ textTransform: "none", px: { xs: 1.25, sm: 2 } }}>
                  <EmojiIcon e="🏠" />{familyName || "కుటుంబ గొంతు"}
                </ToggleButton>
              )}
            </ToggleButtonGroup>
            <Button
              size="small"
              variant={familyCount > 0 ? "text" : "outlined"}
              color="secondary"
              startIcon={<RecordVoiceOverRoundedIcon />}
              onClick={() => setRecorderOpen(true)}
              sx={{ textTransform: "none", fontWeight: 700, minHeight: 40 }}
            >
              {familyCount > 0 ? `మీ గొంతు (${familyCount})` : "మీ గొంతుతో రికార్డ్ చేయండి"}
            </Button>
          </Stack>

          {voiceNotice && (
            <Alert severity="info" role="status" onClose={() => setVoiceNotice(null)} sx={{ mb: 2, borderRadius: "12px", textAlign: "left" }}>
              {voiceNotice}
            </Alert>
          )}

          <Stack direction="row" spacing={1.5} justifyContent="center" useFlexGap flexWrap="wrap" sx={{ mb: 3 }}>
            <Chip label={`మొత్తం: ${totalCount}`} color="secondary" sx={{ fontWeight: 800 }} />
            {!isGrid && <Chip label={`పేజీ: ${page} / ${pageCount}`} color="primary" variant="outlined" sx={{ fontWeight: 800 }} />}
            {apiMs !== null && !loading && !errorMsg && (
              <Chip
                icon={<CloudOutlinedIcon />}
                label={`సర్వర్: ${formatDuration(apiMs)}`}
                variant="outlined"
                sx={{ fontWeight: 700 }}
              />
            )}
          </Stack>

          <TextField
            fullWidth
            placeholder="అక్షరం లేదా పదం వెతకండి…"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            inputProps={{ "aria-label": "అక్షరం లేదా పదం వెతకండి" }}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <SearchIcon size={22} color="currentColor" label="శోధన" />
                </InputAdornment>
              ),
              endAdornment: search ? (
                <InputAdornment position="end">
                  <IconButton edge="end" size="small" aria-label="క్లియర్" onClick={() => { setSearch(""); setPage(1); }}>
                    <CloseIcon size={18} color="currentColor" />
                  </IconButton>
                </InputAdornment>
              ) : null,
            }}
            // background.paper, not "white": in dark mode the light text was invisible on white
            sx={{ bgcolor: "background.paper", borderRadius: "12px", "& .MuiOutlinedInput-root": { borderRadius: "12px" } }}
          />

          {/* కార్డులు / యుక్తి AI పట్టిక */}
          <Stack direction="row" justifyContent="center" sx={{ mt: 1.5 }}>
            <ToggleButtonGroup
              size="small"
              exclusive
              value={viewMode}
              onChange={(_, v: ViewMode | null) => {
                if (!v) return;
                setViewMode(v);
              }}
              aria-label="చూపే విధానం"
            >
              <ToggleButton value="cards" sx={{ textTransform: "none", px: 2 }}>కార్డులు</ToggleButton>
              <ToggleButton value="grid" sx={{ textTransform: "none", px: 2 }}>యుక్తి AI పట్టిక</ToggleButton>
            </ToggleButtonGroup>
          </Stack>

          {analyzerState !== "idle" && (
            <Box
              sx={{
                mt: 1.5,
                p: 1.5,
                border: "1px solid",
                borderColor: "divider",
                borderRadius: 2,
                textAlign: "left",
              }}
            >
              <Stack
                direction={{ xs: "column", sm: "row" }}
                spacing={1}
                alignItems={{ xs: "flex-start", sm: "center" }}
                useFlexGap
                flexWrap="wrap"
              >
                <Typography variant="caption" fontWeight={700}>
                  విభజించిన అక్షరాలు
                </Typography>
                <Chip
                  size="small"
                  icon={<CodeRoundedIcon />}
                  label="Rust · WebAssembly"
                  variant="outlined"
                  color="secondary"
                />
                {analyzerState === "ready" && stats && (
                  <Chip
                    size="small"
                    icon={<TimerOutlinedIcon />}
                    label={formatDuration(stats.ms)}
                    variant="outlined"
                    color="success"
                  />
                )}
                {analyzerState === "loading" && <CircularProgress size={18} />}
                {analyzerState === "error" && (
                  <Typography variant="caption" color="text.secondary">
                    విశ్లేషణ అందుబాటులో లేదు
                  </Typography>
                )}
                {analyzerState === "ready" && (
                  <Stack direction="row" spacing={0.75} useFlexGap flexWrap="wrap">
                    {aksharas.map((akshara, index) => (
                      <Chip
                        key={`${index}-${akshara}`}
                        label={akshara}
                        size="small"
                        clickable
                        aria-label={`అక్షరం ${akshara} కోసం వెతకండి`}
                        onClick={() => {
                          setSearch(akshara);
                          setPage(1);
                        }}
                      />
                    ))}
                  </Stack>
                )}
              </Stack>
            </Box>
          )}

          <Button
            size="small"
            color="secondary"
            startIcon={<HelpOutlineRoundedIcon />}
            onClick={() => {
              if (!showHowItWorks) track("how_it_works");
              setShowHowItWorks((v) => !v);
            }}
            sx={{ mt: 1, textTransform: "none" }}
            aria-expanded={showHowItWorks}
          >
            {showHowItWorks ? "వివరణ దాచండి" : "ఎలా పనిచేస్తుంది?"}
          </Button>

          <Collapse in={showHowItWorks} unmountOnExit>
            <HowItWorks stats={stats} wasmLoadMs={wasmLoadMs} />
          </Collapse>
        </Box>

        {errorMsg && !loading && (
          <Alert severity="error" sx={{ borderRadius: "12px" }}>
            {errorMsg}
            <br />
            <Typography variant="caption" sx={{ opacity: 0.8 }}>
              బ్రౌజర్ కన్సోల్ (F12) లో పూర్తి వివరాలు చూడండి.
            </Typography>
          </Alert>
        )}

        {/* MAIN: cards / grid on the left, results panel on the right (desktop) */}
        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: { xs: "minmax(0, 1fr)", md: `minmax(0, 1fr) ${PANEL_WIDTH}px` },
            gap: 3,
            alignItems: "start",
          }}
        >
          {/* Left column */}
          <Stack spacing={3}>
            {isGrid ? (
              errorMsg ? null : (
                <Stack spacing={1.25} sx={{ minWidth: 0 }}>
                  {/* Grid header: రూపం + ఉదాహరణ ప్రశ్నలు */}
                  <Stack
                    direction={{ xs: "column", sm: "row" }}
                    spacing={1}
                    alignItems={{ xs: "stretch", sm: "center" }}
                    justifyContent="space-between"
                    sx={{ p: 1.25, borderRadius: 2.5, border: `1px solid ${gridBorder}`, bgcolor: "background.paper" }}
                  >
                    <Box>
                      <Typography sx={{ fontWeight: 800, lineHeight: 1.4 }}>అక్షరాల పట్టిక</Typography>
                      <Typography variant="caption" color="text.secondary">
                        AI ని అడగండి: {GRID_EXAMPLES.join(" • ")}
                      </Typography>
                    </Box>
                    <Stack direction="row" spacing={1} alignItems="center" useFlexGap flexWrap="wrap">
                      <Select
                        size="small"
                        value={gridTheme}
                        onChange={(e) => setGridTheme(e.target.value as GridTheme)}
                        inputProps={{ "aria-label": "పట్టిక రూపం" }}
                        startAdornment={<ContrastRoundedIcon fontSize="small" sx={{ mr: 0.75, color: "text.secondary" }} />}
                        sx={{ minWidth: 170, minHeight: 40, flex: { xs: "1 1 100%", sm: "none" } }}
                      >
                        {GRID_THEMES.map((o) => (
                          <MenuItem key={o.value} value={o.value} sx={{ minHeight: 44 }}>
                            {o.label}
                          </MenuItem>
                        ))}
                      </Select>
                      <Button
                        size="small"
                        variant="outlined"
                        color="error"
                        disabled={loading || !gridRows.length || exportBusy}
                        onClick={() => runExport("pdf")}
                        startIcon={<PictureAsPdfRoundedIcon fontSize="small" />}
                        sx={{ textTransform: "none", fontWeight: 700, minHeight: 40, borderRadius: "10px", flex: { xs: 1, sm: "none" } }}
                      >
                        PDF
                      </Button>
                      <Button
                        size="small"
                        variant="outlined"
                        color="success"
                        disabled={loading || !gridRows.length || exportBusy}
                        onClick={() => runExport("excel")}
                        startIcon={exportBusy ? <CircularProgress size={16} color="inherit" /> : <GridOnRoundedIcon fontSize="small" />}
                        sx={{ textTransform: "none", fontWeight: 700, minHeight: 40, borderRadius: "10px", flex: { xs: 1, sm: "none" } }}
                      >
                        Excel
                      </Button>
                    </Stack>
                  </Stack>

                  {exportJob && (
                    <Box role="status" aria-live="polite" sx={{ px: 0.5 }}>
                      <Stack direction="row" justifyContent="space-between" sx={{ mb: 0.5 }}>
                        <Typography variant="body2" fontWeight={600}>
                          {exportJob.message}
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                          {exportJob.percent}%
                        </Typography>
                      </Stack>
                      <LinearProgress
                        variant="determinate"
                        value={exportJob.percent}
                        color={exportJob.percent >= 100 ? "success" : "primary"}
                        sx={{ height: 6, borderRadius: 3 }}
                      />
                    </Box>
                  )}

                  {exportError && (
                    <Alert severity="error" onClose={() => setExportError(null)} sx={{ borderRadius: "12px" }}>
                      {exportError}
                    </Alert>
                  )}

                  {!exportJob && (
                    <Typography variant="caption" color="text.secondary" sx={{ px: 0.5 }}>
                      <EmojiIcon e="📄" />PDF: ఒక పేజీకి 12 అక్షరాలు, చిత్రాలతో. Print window లో &quot;Save as PDF&quot; ఎంచుకోండి. <EmojiIcon e="📊" />Excel: అక్షరం, పదం, వర్గం.
                    </Typography>
                  )}

                  <Box
                    sx={{
                      width: "100%",
                      minWidth: 0,
                      overflow: "hidden",
                      borderRadius: { xs: 2, sm: 3 },
                      border: `1px solid ${gridBorder}`,
                      // Voice input is always Telugu here — hide the input-language picker
                      '& div:has(> select[aria-label="ఇన్‌పుట్ భాష"]), & div:has(> select[aria-label="Input language"])': {
                        display: "none !important",
                      },
                      "& div:has(> table)": { maxHeight: { xs: "62vh", md: "70vh" }, overflowY: "auto", overscrollBehavior: "contain" },
                      "& thead th": { position: "sticky", top: 0, zIndex: 2, boxShadow: `inset 0 -1px 0 ${gridBorder}`, fontWeight: 800 },
                      "& tbody tr": { cursor: "pointer" },
                    }}
                  >
                    <YuktaiGrid<AksharaRow>
                      data={gridRows}
                      columns={GRID_COLUMNS}
                      rowKey="id"
                      view="table"
                      theme={gridTheme}
                      locale="te-IN"
                      inputLanguage="te-IN"
                      customRules={gridRules}
                      engine="rust" showSearchTime 
                      search
                      pagination={{ pageSize: 10, showSizeChanger: true, sizeOptions: [10, 20, 50, 100] }}
                      loading={loading}
                      highlightIds={selected ? [selected.id] : []}
                      onRowClick={(row) => handlersRef.current.open(row)}
                      ai
                      webmcp
                      toolName="aksharamala"
                      toolDescriptions={{
                        search: "Search Telugu letters (aksharas) by letter or by their example word.",
                        open: "Open one letter to show related letters and AI-suggested words.",
                        get_row: "Get one letter by its ID: letter, example word, type (vowel/consonant), image.",
                      }}
                      empty="అక్షరాలు కనబడలేదు."
                    />
                  </Box>
                </Stack>
              )
            ) : loading ? (
              <Box textAlign="center" sx={{ py: 10 }}>
                <CircularProgress />
              </Box>
            ) : errorMsg ? null : items.length === 0 ? (
              <Box textAlign="center" sx={{ py: 10 }}>
                <Typography variant="h6" sx={{ opacity: 0.5 }}>క్షమించండి! ఏమీ దొరకలేదు.</Typography>
              </Box>
            ) : (
              <Box
                sx={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))",
                  gap: 3,
                }}
              >
                {items.map((a) => {
                  const isSelected = selected?.id === a.id;
                  return (
                    <Box
                      key={a.id}
                      onClick={() => handleCardClick(a)}
                      sx={{
                        cursor: "pointer",
                        borderRadius: 4,
                        outline: isSelected ? "3px solid" : "3px solid transparent",
                        outlineColor: isSelected ? "secondary.main" : "transparent",
                        outlineOffset: 3,
                        transition: "outline-color 0.2s ease",
                      }}
                    >
                      <AksharaPosterCard akshara={a} enableRead={true} voiceGender={voiceGender} />
                    </Box>
                  );
                })}
              </Box>
            )}

            {sametaluMatches.length > 0 && !loading && (
              <Box sx={{ p: 2, borderRadius: "12px", border: "1px solid", borderColor: "divider" }}>
                <Typography fontWeight={700} sx={{ mb: 1 }}>సంబంధిత సామెతలు:</Typography>
                <Stack spacing={0.5}>
                  {sametaluMatches.map((s, i) => (
                    <Typography key={i} sx={{ opacity: 0.85 }}>• {s}</Typography>
                  ))}
                </Stack>
              </Box>
            )}

            {!isGrid && pageCount > 1 && (
              <Box display="flex" justifyContent="center">
                <Pagination
                  count={pageCount}
                  page={page}
                  onChange={(_, v) => {
                    setPage(v);
                    window.scrollTo({ top: 0, behavior: "smooth" });
                  }}
                  color="primary"
                  size="large"
                  shape="rounded"
                />
              </Box>
            )}
          </Stack>

          {/* Right column: stays in view while scrolling (desktop only) */}
          <Box
            sx={{
              display: { xs: "none", md: "block" },
              position: "sticky",
              top: 16,
              maxHeight: "calc(100vh - 32px)",
              overflowY: "auto",
            }}
          >
            {resultsPanel}
          </Box>
        </Box>
      </Stack>

      {/* Mobile: results open as a bottom sheet over the page */}
      <Drawer
        anchor="bottom"
        open={sheetOpen}
        onClose={() => {
          stopSpeaking();
          setSheetOpen(false);
        }}
        PaperProps={{
          sx: {
            borderTopLeftRadius: 16,
            borderTopRightRadius: 16,
            maxHeight: "80vh",
            px: 2,
            pt: 1,
            pb: "calc(16px + env(safe-area-inset-bottom, 0px))",
          },
        }}
      >
        <Box sx={{ width: 40, height: 4, borderRadius: 2, bgcolor: "divider", mx: "auto", mb: 1 }} />
        <Box sx={{ display: "flex", justifyContent: "flex-end" }}>
          <IconButton
            onClick={() => {
              stopSpeaking();
              setSheetOpen(false);
            }}
            aria-label="మూసివేయండి"
            sx={{ width: 48, height: 48 }}
          >
            <CloseIcon size={20} color="currentColor" />
          </IconButton>
        </Box>
        {resultsPanel}
      </Drawer>

      {recorderOpen && (
        <FamilyVoiceRecorder
          open={recorderOpen}
          onClose={() => setRecorderOpen(false)}
          startLetter={selected?.letter}
        />
      )}
    </Container>
  );
}