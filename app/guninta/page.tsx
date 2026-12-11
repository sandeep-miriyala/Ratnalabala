"use client";

import EmojiIcon from "@/app/components/EmojiIcon";
import React, { useState, useCallback, useRef } from "react";
import {
  Box, Typography, Card, CardContent, Chip,
  Stack, Button, alpha, IconButton, Tooltip,
} from "@yuktishaalaa/yuktai/ui";
import { AutoStoriesRounded as AutoStoriesRoundedIcon } from "@/lib/yuktai-icons";
import { VolumeUpRounded as VolumeUpRoundedIcon } from "@/lib/yuktai-icons";
import { StopRounded as StopRoundedIcon } from "@/lib/yuktai-icons";

import { GridSection, GunintaGrid } from "@/app/components/TeluguDataGrid";
import { say, sayAll, stopSpeaking } from "@/lib/speakTelugu";
import { GUNINTA_MARKS, GUNINTA_NAMES, GUNINTA_SWARALU, GUNINTA_VYANJANALU } from "@/data/bhashaMala";

/* ═══════════════════════════════════════════
   DATA
═══════════════════════════════════════════ */
// data → data/bhashaMala.ts (జ్ఞానమాల కూడా అదే వాడుతుంది)
const SWARALU = GUNINTA_SWARALU;
const VYANJANALU = GUNINTA_VYANJANALU;

// Generate gunintam for each vyanjana
// Special suffixes for అం (ం) and అః (ః)
function getGunintam(vyanjana: string, index: number): string {
  if (index === 0) return vyanjana;           // అ — base
  if (index === 14) return vyanjana + "ం";    // అం
  if (index === 15) return vyanjana + "ః";    // అః
  return vyanjana + GUNINTA_MARKS[index];     // others
}

/* ═══════════════════════════════════════════
   TTS — Microsoft శ్రుతి / మోహన్ (lib/speakTelugu).
   ముందు browser లోని speechSynthesis వాడేవాళ్ళం: చాలా ఫోన్‌లలో తెలుగు గొంతు లేక
   ఏమీ వినిపించేది కాదు, వరుసగా చదవడం మధ్యలో ఆగిపోయేది. ఇప్పుడు ఎక్కడైనా ఒకేలా.
═══════════════════════════════════════════ */
type Voice = "female" | "male";

function useTTS(voice: Voice) {
  const [speaking, setSpeaking] = useState<string | null>(null);
  const speak = useCallback(
    async (text: string) => {
      if (speaking === text) {
        stopSpeaking();
        setSpeaking(null);
        return;
      }
      setSpeaking(text);
      try {
        await say(text, { voice, rate: 0.9 });
      } catch {
        /* ఇంటర్నెట్ లేదు */
      }
      setSpeaking((cur) => (cur === text ? null : cur));
    },
    [speaking, voice],
  );
  const stop = useCallback(() => {
    stopSpeaking();
    setSpeaking(null);
  }, []);
  return { speak, stop, speaking, setSpeaking };
}

/** ఒక వరుస, లేదా అన్ని వరుసలు (పూర్తి గుణింతం) — ప్రతి రూపం విడిగా, చిన్న విరామంతో */
function useSpeakRow(voice: Voice, setSpeaking: (t: string | null) => void) {
  const [runningRow, setRunningRow] = useState<string | null>(null);
  const [runningAll, setRunningAll] = useState(false);
  const stopRef = useRef(false);

  const formsOf = (v: string) => GUNINTA_MARKS.map((_, i) => getGunintam(v, i));

  const speakRow = async (vyanjana: string, forms: string[]) => {
    if (runningRow === vyanjana) {
      stopSpeaking();
      setRunningRow(null);
      setSpeaking(null);
      return;
    }
    setRunningAll(false);
    setRunningRow(vyanjana);
    await sayAll(forms, { voice, rate: 0.9, gapMs: 120, onIndex: (i) => setSpeaking(forms[i]) }).catch(() => false);
    setRunningRow((cur) => (cur === vyanjana ? null : cur));
    setSpeaking(null);
  };

  const speakAll = async (list: string[]) => {
    if (runningAll) {
      stopRef.current = true;
      stopSpeaking();
      setRunningAll(false);
      setRunningRow(null);
      setSpeaking(null);
      return;
    }
    stopRef.current = false;
    setRunningAll(true);
    for (const v of list) {
      if (stopRef.current) break;
      setRunningRow(v);
      document.getElementById(`gun-${v}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
      const forms = formsOf(v);
      const done = await sayAll(forms, { voice, rate: 0.9, gapMs: 120, onIndex: (i) => setSpeaking(forms[i]) }).catch(() => false);
      if (!done) break;
    }
    setRunningAll(false);
    setRunningRow(null);
    setSpeaking(null);
  };

  const stopRow = () => {
    stopRef.current = true;
    stopSpeaking();
    setRunningRow(null);
    setRunningAll(false);
    setSpeaking(null);
  };

  return { speakRow, stopRow, runningRow, speakAll, runningAll };
}

/* ═══════════════════════════════════════════
   GUNINTA CELL
═══════════════════════════════════════════ */
function GunintaCell({
  form, name, speak, speaking,
}: {
  form: string;
  name: string;
  speak: (t: string) => void;
  speaking: string | null;
}) {
  const active = speaking === form;
  const color  = "#2d6a4f";

  return (
    <Tooltip title={name} arrow placement="top">
      <Box
        onClick={() => speak(form)}
        sx={{
          display: "flex", flexDirection: "column",
          alignItems: "center", justifyContent: "center",
          minWidth: { xs: 44, sm: 52 }, minHeight: { xs: 52, sm: 60 },
          borderRadius: "10px", cursor: "pointer",
          border: `1.5px solid ${alpha(color, active ? 0.9 : 0.18)}`,
          background: active ? color : alpha(color, 0.05),
          transition: "transform 0.15s, background-color 0.15s, border-color 0.15s, box-shadow 0.15s",
          "&:hover": { background: alpha(color, 0.15), transform: "scale(1.06)" },
          "&:active": { transform: "scale(0.96)" },
          px: 0.5,
        }}
      >
        <Typography sx={{
          fontFamily: "'Noto Serif Telugu', serif",
          fontSize: { xs: "1.1rem", sm: "1.25rem" },
          fontWeight: 700,
          color: active ? "#fff" : color,
          lineHeight: 1.3,
        }}>
          {form}
        </Typography>
        {active && (
          <VolumeUpRoundedIcon sx={{ fontSize: 13, color: "#fff", mt: 0.2 }} />
        )}
      </Box>
    </Tooltip>
  );
}

/* ═══════════════════════════════════════════
   GUNINTA ROW
═══════════════════════════════════════════ */
function GunintaRow({
  vyanjana, speak, speaking, speakRow, stopRow, runningRow,
}: {
  vyanjana: string;
  speak: (t: string) => void;
  speaking: string | null;
  speakRow: (v: string, f: string[]) => void;
  stopRow: () => void;
  runningRow: string | null;
}) {
  const forms = GUNINTA_MARKS.map((_, i) => getGunintam(vyanjana, i));
  const isRunning = runningRow === vyanjana;
  const color = "#2d6a4f";

  return (
    <Card id={`gun-${vyanjana}`} elevation={0} sx={{
      border: `1px solid ${alpha(isRunning ? "#c0392b" : color, isRunning ? 0.6 : 0.15)}`, borderRadius: "14px",
      overflow: "hidden", mb: 1.5, scrollMarginTop: 120,
    }}>
      {/* Row header */}
      <Box sx={{ background: alpha(color, 0.07), px: 2, py: 1, borderBottom: `1px solid ${alpha(color, 0.1)}` }}>
        <Stack direction="row" alignItems="center" justifyContent="space-between">
          <Stack direction="row" alignItems="center" spacing={1.5}>
            <Box sx={{
              width: 40, height: 40, borderRadius: "10px", background: color,
              display: "flex", alignItems: "center", justifyContent: "center",
            }}>
              <Typography sx={{ fontWeight: 800, fontSize: "1.2rem", color: "#fff", fontFamily: "'Noto Serif Telugu', serif" }}>
                {vyanjana}
              </Typography>
            </Box>
            <Typography sx={{ fontWeight: 700, fontSize: "0.95rem", color, fontFamily: "'Noto Serif Telugu', serif" }}>
              {vyanjana} గుణింతము
            </Typography>
          </Stack>
          <Tooltip title={isRunning ? "ఆపు" : `${vyanjana} గుణింతం అన్నీ వినండి`} arrow>
            <IconButton
              size="small"
              onClick={() => isRunning ? stopRow() : speakRow(vyanjana, forms)}
              sx={{
                color: isRunning ? "#c0392b" : color,
                border: `1px solid ${alpha(isRunning ? "#c0392b" : color, 0.3)}`,
                borderRadius: "8px", p: 0.8,
                background: isRunning ? alpha("#c0392b", 0.08) : "transparent",
              }}
            >
              {isRunning ? <StopRoundedIcon sx={{ fontSize: 16 }} /> : <VolumeUpRoundedIcon sx={{ fontSize: 16 }} />}
            </IconButton>
          </Tooltip>
        </Stack>
      </Box>

      {/* Guninta forms */}
      <CardContent sx={{ p: "12px 14px !important" }}>
        <Stack direction="row" flexWrap="wrap" gap={0.8} useFlexGap>
          {forms.map((form, i) => (
            <GunintaCell
              key={i} form={form} name={GUNINTA_NAMES[i]}
              speak={speak} speaking={speaking}
            />
          ))}
        </Stack>
      </CardContent>
    </Card>
  );
}

/* ═══════════════════════════════════════════
   MAIN PAGE
═══════════════════════════════════════════ */
export default function GunintaMala() {
  const [selectedVyanjana, setSelectedVyanjana] = useState<string | null>(null);
  const [voice, setVoice] = useState<Voice>("female");
  const { speak, speaking, setSpeaking } = useTTS(voice);
  const { speakRow, stopRow, runningRow, speakAll, runningAll } = useSpeakRow(voice, setSpeaking);
  const color = "#2d6a4f";

  const visibleList = selectedVyanjana ? [selectedVyanjana] : VYANJANALU;

  return (
    <Box sx={{ maxWidth: 960, mx: "auto", px: { xs: 2, sm: 3 }, py: { xs: 3, sm: 4 } }}>

      {/* Header */}
      <Box sx={{ textAlign: "center", mb: 3 }}>
        <Stack direction="row" justifyContent="center" alignItems="center" spacing={1.5} mb={1}>
          <AutoStoriesRoundedIcon sx={{ color, fontSize: 30 }} />
          <Typography component="h1" className="rb-page-title">
            గుణింత మాల
          </Typography>
        </Stack>
        <Typography sx={{ fontSize: "0.95rem", color: "text.secondary", fontFamily: "'Noto Serif Telugu', serif", lineHeight: 1.8, maxWidth: 600, mx: "auto" }}>
          గుణింతం అంటే హల్లుకి అచ్చు కూడటంవలన వచ్చే శబ్దాల అమరిక — <EmojiIcon e="🔊" />ప్రతి రూపం వినవచ్చు
        </Typography>
        <Stack direction="row" justifyContent="center" gap={1} mt={1.5} flexWrap="wrap" useFlexGap>
          <Chip label={`${VYANJANALU.length} వ్యంజనాలు`} size="small"
            sx={{ background: alpha(color, 0.1), color, fontWeight: 700, fontFamily: "'Noto Serif Telugu', serif" }} />
          <Chip label="16 గుణింత రూపాలు ప్రతి అక్షరానికి" size="small"
            sx={{ background: alpha("#1a5276", 0.1), color: "#1a5276", fontWeight: 700, fontFamily: "'Noto Serif Telugu', serif" }} />
        </Stack>
      </Box>

      {/* Guninta marks reference */}
      <Card elevation={0} sx={{ border: `1px solid ${alpha(color, 0.15)}`, borderRadius: "14px", mb: 3 }}>
        <CardContent sx={{ p: "14px 16px !important" }}>
          <Typography sx={{ fontSize: 14, fontWeight: 700, color: "text.secondary", mb: 1.5, letterSpacing: 0.5, textTransform: "uppercase" }}>
            అచ్చుల గుర్తులు (Guninta Marks)
          </Typography>
          <Stack direction="row" flexWrap="wrap" gap={0.8} useFlexGap>
            {SWARALU.map((s, i) => (
              <Box key={i} sx={{
                display: "flex", flexDirection: "column", alignItems: "center",
                px: 1.2, py: 0.8, borderRadius: "8px",
                background: alpha(color, 0.06), border: `1px solid ${alpha(color, 0.15)}`,
                minWidth: 44,
              }}>
                <Typography sx={{ fontSize: "1.1rem", fontWeight: 700, color, fontFamily: "'Noto Serif Telugu', serif" }}>
                  {s}
                </Typography>
                <Typography sx={{ fontSize: 13, color: "text.secondary", fontFamily: "'Noto Serif Telugu', serif", textAlign: "center", mt: 0.2 }}>
                  {GUNINTA_MARKS[i] || "ᖋ"}
                </Typography>
              </Box>
            ))}
          </Stack>
        </CardContent>
      </Card>

      {/* Vyanjana filter */}
      <Card elevation={0} sx={{ border: `1px solid ${alpha(color, 0.15)}`, borderRadius: "14px", mb: 3 }}>
        <CardContent sx={{ p: "14px 16px !important" }}>
          <Stack direction="row" alignItems="center" justifyContent="space-between" mb={1.5}>
            <Typography sx={{ fontSize: 13, fontWeight: 700, color: "text.secondary", fontFamily: "'Noto Serif Telugu', serif" }}>
              అక్షరం ఎంచుకోండి
            </Typography>
            {selectedVyanjana && (
              <Button size="small" onClick={() => setSelectedVyanjana(null)}
                sx={{ fontSize: 14, textTransform: "none", color: "text.secondary" }}>
                అన్నీ చూడండి <EmojiIcon e="✕" />
              </Button>
            )}
          </Stack>
          <Stack direction="row" flexWrap="wrap" gap={0.8} useFlexGap>
            {VYANJANALU.map(v => (
              <Chip key={v} label={v} size="small"
                onClick={() => setSelectedVyanjana(selectedVyanjana === v ? null : v)}
                sx={{
                  fontFamily: "'Noto Serif Telugu', serif", fontSize: 15,
                  fontWeight: 700, cursor: "pointer", height: 36, minWidth: 40,
                  ...(selectedVyanjana === v
                    ? { background: color, color: "#fff" }
                    : { background: alpha(color, 0.07), color, border: `1px solid ${alpha(color, 0.2)}` }),
                  "&:hover": { background: selectedVyanjana === v ? color : alpha(color, 0.18) },
                }} />
            ))}
          </Stack>
        </CardContent>
      </Card>

      {/* ▶ పూర్తి గుణింతం వినండి + గొంతు */}
      <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5} alignItems="center" justifyContent="center" sx={{ mb: 2.5 }}>
        <Button
          variant="contained"
          size="large"
          onClick={() => void speakAll(visibleList)}
          startIcon={runningAll ? <StopRoundedIcon /> : <VolumeUpRoundedIcon />}
          sx={{ background: runningAll ? "#c0392b" : color, fontWeight: 800, fontSize: "1.05rem", px: 3, minHeight: 52, borderRadius: "14px", textTransform: "none" }}
        >
          {runningAll ? "ఆపు" : selectedVyanjana ? `${selectedVyanjana} గుణింతం పూర్తిగా వినండి` : "అన్ని గుణింతాలూ పూర్తిగా వినండి"}
        </Button>
        <Stack direction="row" role="group" aria-label="గొంతు" sx={{ border: `1px solid ${alpha(color, 0.35)}`, borderRadius: "12px", p: 0.4 }}>
          {(["female", "male"] as const).map((v) => (
            <Button key={v} size="small" aria-pressed={voice === v} onClick={() => setVoice(v)}
              sx={{ textTransform: "none", fontWeight: 700, minHeight: 40, borderRadius: "9px", px: 1.6, ...(voice === v ? { background: color, color: "#fff", "&:hover": { background: color } } : { color }) }}>
              {v === "female" ? "స్త్రీ స్వరం" : "మగ స్వరం"}
            </Button>
          ))}
        </Stack>
      </Stack>
      {runningAll && runningRow && (
        <Typography role="status" sx={{ textAlign: "center", mb: 2, fontWeight: 700, color }}>
          ఇప్పుడు: {runningRow} గుణింతం · {speaking ?? ""}
        </Typography>
      )}

      {/* Tip */}
      <Box sx={{ mb: 2.5, p: 1.5, borderRadius: "10px", background: alpha("#1a5276", 0.05), border: `1px dashed ${alpha("#1a5276", 0.2)}` }}>
        <Typography sx={{ fontSize: 14, color: "text.secondary", fontFamily: "'Noto Serif Telugu', serif", textAlign: "center" }}>
          గుణింత రూపం నొక్కితే వినిపిస్తుంది · వరుస పక్కన గొంతు గుర్తు నొక్కితే ఆ అక్షరం గుణింతం అంతా వినిపిస్తుంది
        </Typography>
      </Box>

      {/* 📊 యుక్తి AI పట్టిక · PDF · Excel */}
      <GridSection>
        <GunintaGrid vyanjanalu={VYANJANALU} marks={GUNINTA_MARKS} names={GUNINTA_NAMES} />
      </GridSection>

      {/* Rows */}
      <Stack spacing={0}>
        {visibleList.map(v => (
          <GunintaRow
            key={v} vyanjana={v}
            speak={speak} speaking={speaking}
            speakRow={speakRow} stopRow={stopRow} runningRow={runningRow}
          />
        ))}
      </Stack>
    </Box>
  );
}