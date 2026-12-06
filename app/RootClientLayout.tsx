"use client";

import dynamic from "next/dynamic";
import BrandBanner from "@/app/components/BrandBanner";
import { useCallback, useEffect, useRef, useState } from "react";
import { Box, Button, CircularProgress, ClickAwayListener, Fab, IconButton, Stack, TextField, Typography } from "@yuktishaalaa/yuktai/ui";
import { CloseRounded as CloseRoundedIcon } from "@/lib/yuktai-icons";
import { AutoAwesomeRounded as AutoAwesomeRoundedIcon } from "@/lib/yuktai-icons";
import { TravelExploreRounded as TravelExploreRoundedIcon } from "@/lib/yuktai-icons";
import { SettingsRounded as SettingsRoundedIcon, TextFieldsRounded as TextFieldsRoundedIcon } from "@/lib/yuktai-icons";
import { SwapHorizRounded as SwapHorizRoundedIcon } from "../lib/yuktai-icons";
import Navbar from "@/app/components/Navbar";
import FontControlsTelugu from "@/app/components/FontSelection";
import Footer from "@/app/components/Footer";
import GoToTopButton from "@/app/components/GoToTopButton";
import type { TeluguFont } from "@/app/types/fonts";
import { FAB_EDGE, FAB_GAP, FAB_HEIGHT, FAB_Z, fabSx } from "@/lib/floating";
import NextLink from "next/link";
import { usePathname } from "next/navigation";
import { useSiteStyle } from "@/lib/ask/style";
import { YuktAIWrapper } from "@yuktishaalaa/yuktai";
import AskPageClient from "@/app/components/AskPageClient";
import { initWebMCP, isWebMCPAvailable, searchBhavalamala, TOOL_NAME, type SearchResult } from "@/lib/webmcp";
import yuktai from "@/yuktai.config";

const PageDemo = dynamic(() => import("@/app/components/PageDemo"), { ssr: false });
const ChatbotWindow = dynamic(() => import("@/app/components/ChatbotWindow"), { ssr: false });
const PwaInstallPrompt = dynamic(() => import("@/app/components/PwaInstallPrompt"), { ssr: false });

/* ═══════════════════════════════════════════
   Floating buttons on every page — ONE button, one group

   Before: AI on the left, పైకి / ఇన్‌స్టాల్ / శోధన stacked on the right —
   up to 4 buttons covering the text on a phone.
   Now   : one small ⚙ settings button (bottom right). Tap → the group opens above it:
             అ అక్షరాలు: ఫాంట్, సైజ్ (పైన అక్షరాల పట్టీ తెరుచుకుంటుంది)
             🤖 భావాలమాల AI
             🔍 జ్ఞానశోధన
             📲 ఇన్‌స్టాల్      (only until the app is installed)
             ⇆ ఎడమ / కుడి వైపుకి   (moves the button; remembered on this device)
           Tap again, Esc, or tap anywhere outside → the group hides.
   ⬆ పైకి stays OUTSIDE the group: it appears by itself after scrolling
   down, just above the సహాయం button.

   yuktai tools (✨ ♿ 💬 🤖 🛠): off on this site (yuktai.config.ts features) —
   one corner button only, no icons on the left.

   The group stays mounted while hidden (inert + invisible), so the
   install prompt keeps its state and nothing re-downloads.
═══════════════════════════════════════════ */

type Side = "left" | "right";
const SIDE_KEY = "rb-fab-side";

/* WebMCP panel: above the floating buttons, below drawers */
const PANEL_Z = 1150;

const EDGE_LEFT = `calc(${FAB_EDGE}px + env(safe-area-inset-left, 0px))`;
const EDGE_RIGHT = `calc(${FAB_EDGE}px + env(safe-area-inset-right, 0px))`;
const EDGE_BOTTOM = `calc(${FAB_EDGE}px + env(safe-area-inset-bottom, 0px))`;

/* Space at the bottom of the page for the launcher + the "పైకి" button above it
   (at the page end you have scrolled, so పైకి is showing). The footer adds it so
   its last line is never covered (the open group floats over the page on purpose). */
const FAB_SPACE = `calc(${FAB_EDGE + FAB_HEIGHT * 2 + FAB_GAP * 2}px + env(safe-area-inset-bottom, 0px))`;

/* Brand tokens from globals.css */
const GREEN = "var(--secondary)";
const GOLD = "var(--accent-light)";
const INK = "var(--foreground)";
const PAPER = "var(--background)";
const ON_GOLD = "var(--on-accent)";
const ERROR = "var(--error)";
const LINE = "var(--border-strong)";
const SOFT = "color-mix(in srgb, var(--foreground) 6%, transparent)";

const STEPS = ["Agent", "Browser", "Tool", "Name", "Description", "Input", "Execute", "Result"];

type Status = "idle" | "loading" | "done" | "error";

/* Must match DEFAULT_FONT / DEFAULT_SIZE in FontControlsTelugu.tsx
   (and the default --telugu-font-family in globals.css) */
const DEFAULT_FONT: TeluguFont = "Noto Sans Telugu" as TeluguFont;
const DEFAULT_SIZE = 1.0;

/* అక్షరాల సెట్టింగ్‌ల పట్టీ: మొదటిసారి 15 సెకన్లు తెరిచి ఉంటుంది, తర్వాత
   "అ అక్షరాలు" అనే చిన్న బటన్‌గా ముడుచుకుంటుంది. ఒకసారి ముడుచుకున్నాక ఈ పరికరంలో
   మళ్ళీ ముడుచుకునే ఉంటుంది (పాఠకుడు బటన్ నొక్కితే తెరుచుకుంటుంది). */
const FONT_BAR_MS = 15_000;
const FONT_BAR_KEY = "rb-fontbar-closed";
let fontBarClosedThisVisit = false;

export default function RootClientLayout({ children }: { children: React.ReactNode }) {
  // Font + size live here, so the choice stays the same on every page
  const [fontFamily, setFontFamily] = useState<TeluguFont>(DEFAULT_FONT);
  const [fontSize, setFontSize] = useState<number>(DEFAULT_SIZE);
  // ముఖ పేజీ "చాట్" రూపంలో మొదట ప్రశ్న పెట్టె మాత్రమే: అక్షరాల సెట్టింగ్‌లు దాగుతాయి
  // (mount అయ్యే ఉంటాయి, కాబట్టి దాచుకున్న ఫాంట్ / సైజ్ ఎప్పటిలాగే వర్తిస్తాయి)
  const pathname = usePathname();
  const { style } = useSiteStyle();
  const chatHome = pathname === "/" && style === "chat";

  const [fontBarOpen, setFontBarOpen] = useState(true);
  const [fontBarAsked, setFontBarAsked] = useState(false); // ⚙ నుంచి తెరిచారా (చాట్ ముఖ పేజీలోనూ చూపించాలి)
  const fontBarRef = useRef<HTMLElement>(null);
  useEffect(() => {
    let closedBefore = fontBarClosedThisVisit;
    try { closedBefore ||= localStorage.getItem(FONT_BAR_KEY) === "1"; } catch { /* storage blocked */ }
    // ?tour=1 (demo వీడియో రికార్డింగ్): పట్టీ చూపించం, ఈ పరికరంలో గుర్తు కూడా పెట్టం
    try { closedBefore ||= new URLSearchParams(window.location.search).has("tour"); } catch { /* ignore */ }
    if (closedBefore) { setFontBarOpen(false); return; }
    const close = () => {
      // పాఠకుడు ఇప్పుడే సెట్టింగ్‌లు వాడుతుంటే మూయకూడదు — మరో 15 సెకన్లు
      const el = fontBarRef.current;
      if (el && (el.matches(":hover") || el.contains(document.activeElement))) { timer = window.setTimeout(close, FONT_BAR_MS); return; }
      fontBarClosedThisVisit = true;
      try { localStorage.setItem(FONT_BAR_KEY, "1"); } catch { /* ignore */ }
      setFontBarOpen(false);
    };
    let timer = window.setTimeout(close, FONT_BAR_MS);
    return () => window.clearTimeout(timer);
  }, []);

  const [chatOpen, setChatOpen] = useState(false);
  const [chatMounted, setChatMounted] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [installPromptMounted, setInstallPromptMounted] = useState(false);
  const [side, setSide] = useState<Side>("right");
  const launcherRef = useRef<HTMLButtonElement>(null);
  const firstItemRef = useRef<HTMLButtonElement>(null);

  // Left or right — the reader's choice, kept on this device (read after mount: no SSR mismatch)
  useEffect(() => {
    try {
      if (localStorage.getItem(SIDE_KEY) === "left") setSide("left");
    } catch {
      /* storage blocked: stays on the right */
    }
  }, []);
  const switchSide = () => {
    const next: Side = side === "right" ? "left" : "right";
    setSide(next);
    try {
      localStorage.setItem(SIDE_KEY, next);
    } catch {
      /* ignore */
    }
  };

  const closeMenu = useCallback((returnFocus = true) => {
    setMenuOpen(false);
    if (returnFocus) requestAnimationFrame(() => launcherRef.current?.focus());
  }, []);

  // Open: focus the first item. Esc closes and returns focus to the button.
  useEffect(() => {
    if (!menuOpen) return;
    requestAnimationFrame(() => firstItemRef.current?.focus());
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && closeMenu();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [menuOpen, closeMenu]);

  const edge = side === "right" ? { right: EDGE_RIGHT } : { left: EDGE_LEFT };
  const align = side === "right" ? "flex-end" : "flex-start";

  // Register the WebMCP tool once, for every page. Cleanup unregisters it.
  useEffect(() => (yuktai.features.webmcp ? initWebMCP() : undefined), []);

  // Stable function, so the panel's Esc listener isn't re-added on every keystroke
  const closeSearch = useCallback(() => {
    setSearchOpen(false);
    // Return focus to the one floating button
    requestAnimationFrame(() => launcherRef.current?.focus());
  }, []);

  // yuktai tools always go to the corner opposite the సహాయం button
  const yuktaiSide: Side = yuktai.position === "auto" ? (side === "right" ? "left" : "right") : yuktai.position;

  return (
    <YuktAIWrapper
      position={yuktaiSide}
      launcher={yuktai.features.launcher}
      showAccessibility={yuktai.features.accessibility}
      showAgent={yuktai.features.agent}
      showPageTools={yuktai.features.pageTools}
      showRag={yuktai.features.rag}
      showVibeCoder={yuktai.features.vibeCoder}
      pageToolsTab={yuktai.pageToolsTab}
      config={yuktai.a11y}
      voiceLang={yuktai.voiceLang}
      engine={yuktai.engine}
    >
      {/* రత్నాలబాల పేరు పట్టీ: అన్నింటికంటే పైన (స్క్రోల్ చేస్తే పైకి వెళ్తుంది, మెనూ పట్టీ అంటుకుని ఉంటుంది) */}
      <BrandBanner />
      <Navbar />

      {/* id="main-content" = Navbar skip-link target (and where the "పైకి" button sends focus) */}
      <main id="main-content">
        {/* ▶ సహాయం వీడియో — ఈ పేజీకి demo వీడియో ఉంటేనే; పక్కన తేలే చిన్న బటన్ (⚙ కు ఎదురువైపు) */}
        <PageDemo pathname={pathname} side={yuktaiSide} />
        {/* Font + size controls: first thing under the menu on every page.
            Inside <main>, so the skip link lands here and readers can fix
            the text size before they start reading. */}
        <section aria-label="అక్షరాల సెట్టింగ్‌లు" hidden={(chatHome && !fontBarAsked) || !fontBarOpen} className="rb-fontbar" id="font-settings" ref={fontBarRef}>
          {/* ముడుచుకున్నాక ఇక్కడ ఏమీ కనిపించదు: మళ్ళీ తెరవడానికి కుడి కింది ⚙ సెట్టింగ్‌లు → "అక్షరాలు" */}
          {/* ముడుచుకున్నా mount అయ్యే ఉంటుంది: ఎంచుకున్న ఫాంట్ / సైజ్ ప్రతి పేజీకీ వర్తిస్తాయి */}
          <div hidden={!fontBarOpen} className="rb-fontbar__panel">
            <FontControlsTelugu
              fontFamily={fontFamily}
              setFontFamily={setFontFamily}
              fontSize={fontSize}
              setFontSize={setFontSize}
            />
            {fontBarOpen && (
              <button type="button" className="rb-fontbar__close" onClick={() => {
                fontBarClosedThisVisit = true;
                try { localStorage.setItem(FONT_BAR_KEY, "1"); } catch { /* ignore */ }
                setFontBarOpen(false);
                setFontBarAsked(false);
              }}>
                మూసివేయి
              </button>
            )}
          </div>
        </section>

        {children}
      </main>

      {/* Footer on every page; its bottom padding keeps the last line clear of the floating buttons */}
      <Footer bottomSpace={FAB_SPACE} />

      {/* ── ONE floating button + its group ── */}
      <ClickAwayListener onClickAway={() => menuOpen && closeMenu(false)}>
        <Stack
          spacing={`${FAB_GAP}px`}
          alignItems={align}
          sx={{
            position: "fixed",
            ...edge,
            bottom: EDGE_BOTTOM,
            zIndex: FAB_Z,
            /* మూసిన గుంపు (visibility: hidden) కూడా చోటు ఆక్రమిస్తుంది — ఈ Stack
               ఆ ఖాళీ చోటు మొత్తం కనిపించని పొరలా తెరను కప్పి, ఫోన్‌లో కుడి వైపు
               బటన్లను (భావాలమాల, పంపు ➤) నొక్కనివ్వదు. అందుకే Stack కి నొక్కులు
               వద్దు; కనిపించే బటన్లకు మాత్రమే. */
            pointerEvents: "none",
            "& > :not(#floating-group)": { pointerEvents: "auto" }, // పైకి, సహాయం
          }}
        >
          {/* The group (stays mounted; hidden = invisible + inert) */}
          <Box
            id="floating-group"
            role="group"
            aria-label="సహాయ బటన్లు"
            inert={!menuOpen}
            sx={{
              display: "flex",
              flexDirection: "column",
              alignItems: align,
              gap: `${FAB_GAP}px`,
              opacity: menuOpen ? 1 : 0,
              visibility: menuOpen ? "visible" : "hidden",
              pointerEvents: menuOpen ? "auto" : "none", // మూసి ఉన్నప్పుడు (మాయమయ్యే animation లో కూడా) నొక్కులు కింది పేజీకి
              transform: menuOpen ? "none" : "translateY(12px) scale(0.96)",
              transformOrigin: side === "right" ? "bottom right" : "bottom left",
              transition: "opacity .18s ease, transform .18s ease, visibility 0s linear " + (menuOpen ? "0s" : ".18s"),
              "@media (prefers-reduced-motion: reduce)": { transition: "none", transform: "none" },
              // leave room for the search/install cards that open from this corner
              maxHeight: "calc(100dvh - 160px)",
            }}
          >
            <Fab
              ref={firstItemRef}
              variant="extended"
              onClick={() => {
                closeMenu(false);
                setFontBarAsked(true);
                setFontBarOpen(true);
                window.scrollTo({ top: 0, behavior: "smooth" });
                requestAnimationFrame(() => fontBarRef.current?.querySelector<HTMLElement>("input, select, button")?.focus());
              }}
              aria-controls="font-settings"
              sx={{ ...fabSx, bgcolor: "var(--surface-elevated)", color: INK, border: `2px solid ${LINE}`, "&:hover": { bgcolor: "var(--surface)" } }}
            >
              <TextFieldsRoundedIcon />
              అక్షరాలు: ఫాంట్, సైజ్
            </Fab>

            <Fab
              variant="extended"
              onClick={() => {
                closeMenu(false);
                setChatMounted(true);
                setChatOpen(true);
              }}
              aria-haspopup="dialog"
              aria-expanded={chatOpen}
              sx={{ ...fabSx, bgcolor: GOLD, color: ON_GOLD, "&:hover": { bgcolor: GOLD, filter: "brightness(1.05)" } }}
            >
              <AutoAwesomeRoundedIcon />
              భావాలమాల AI
            </Fab>

            <Fab
              variant="extended"
              onClick={() => {
                closeMenu(false);
                setSearchOpen(true);
              }}
              aria-haspopup="dialog"
              aria-expanded={searchOpen}
              sx={{ ...fabSx, bgcolor: GREEN, color: PAPER, "&:hover": { bgcolor: GREEN, filter: "brightness(1.08)" } }}
            >
              <TravelExploreRoundedIcon />
              జ్ఞానశోధన
            </Fab>

            {/* Shows itself only until the app is installed */}
            {installPromptMounted && <PwaInstallPrompt />}

            <Fab
              variant="extended"
              size="medium"
              onClick={switchSide}
              aria-label={side === "right" ? "బటన్‌ను ఎడమ వైపుకి జరపండి" : "బటన్‌ను కుడి వైపుకి జరపండి"}
              sx={{
                ...fabSx,
                bgcolor: "var(--surface-elevated)",
                color: INK,
                border: `2px solid ${LINE}`,
                boxShadow: "0 3px 10px rgba(0,0,0,0.15)",
                "&:hover": { bgcolor: "var(--surface)" },
              }}
            >
              <SwapHorizRoundedIcon />
              {side === "right" ? "ఎడమ వైపుకి" : "కుడి వైపుకి"}
            </Fab>
          </Box>

          {/* ⬆ పైకి — NOT inside the group: appears by itself after scrolling down,
              right above the సహాయం button, so it is always one tap away */}
          <GoToTopButton />

          {/* The one button: a small ⚙ — opens / hides the group (అక్షరాలు, AI, శోధన, ఇన్‌స్టాల్) */}
          <Fab
            ref={launcherRef}
            size="medium"
            onClick={() => {
              if (menuOpen) {
                closeMenu(false);
              } else {
                setInstallPromptMounted(true);
                setMenuOpen(true);
              }
            }}
            aria-expanded={menuOpen}
            aria-controls="floating-group"
            aria-label={menuOpen ? "సెట్టింగ్‌లు దాచండి" : "సెట్టింగ్‌లు: అక్షరాలు, AI, శోధన, ఇన్‌స్టాల్"}
            title="సెట్టింగ్‌లు"
            sx={{
              width: 48,
              height: 48,
              minHeight: 48,
              boxShadow: "0 3px 10px rgba(0,0,0,0.2)",
              bgcolor: menuOpen ? INK : "var(--surface-elevated)",
              color: menuOpen ? PAPER : INK,
              border: `1px solid ${LINE}`,
              visibility: searchOpen ? "hidden" : "visible",
              "& .MuiSvgIcon-root, & svg": { fontSize: 22, width: 22, height: 22 },
              "&:hover": { bgcolor: menuOpen ? INK : "var(--surface)" },
              "&:focus-visible": { outline: `3px solid ${GOLD}`, outlineOffset: 3 },
            }}
          >
            {menuOpen ? <CloseRoundedIcon /> : <SettingsRoundedIcon />}
          </Fab>
        </Stack>
      </ClickAwayListener>

      {chatMounted && <ChatbotWindow open={chatOpen} onClose={() => setChatOpen(false)} />}

      <WebMCPPanel open={searchOpen} onClose={closeSearch} side={side} />

      {/* Ask page panel: same corner as the yuktai tools, lifted above them.
          On or off in yuktai.config.ts (features.ask). */}
      {yuktai.features.ask && (
        <AskPageClient side={yuktaiSide} {...yuktai.ask} />
      )}
    </YuktAIWrapper>
  );
}

/* ═══════════════════════════════════════════
   WebMCP search panel
   Phone: bottom sheet. Desktop: card in the floating button's corner.
═══════════════════════════════════════════ */
function WebMCPPanel({ open, onClose, side }: { open: boolean; onClose: () => void; side: Side }) {
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<Status>("idle");
  const [result, setResult] = useState<SearchResult | null>(null);
  const [error, setError] = useState("");
  const [available, setAvailable] = useState<boolean | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => setAvailable(isWebMCPAvailable()), []);

  // Focus the input on open; Esc closes
  useEffect(() => {
    if (!open) return;
    inputRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  const reached =
    status === "done" ? 7 : status === "loading" || status === "error" ? 6 : query.trim() ? 5 : 4;

  const run = async () => {
    setStatus("loading");
    setError("");
    setResult(null);
    try {
      setResult(await searchBhavalamala(query));
      setStatus("done");
    } catch (e) {
      setError(e instanceof Error ? e.message : "ఏదో పొరపాటు జరిగింది. మళ్ళీ ప్రయత్నించండి.");
      setStatus("error");
    }
  };

  return (
    <Box
      role="dialog"
      aria-labelledby="webmcp-title"
      sx={{
        position: "fixed",
        zIndex: PANEL_Z,
        /* Desktop: opens in the same corner as the floating button */
        left: { xs: 0, sm: side === "left" ? EDGE_LEFT : "auto" },
        right: { xs: 0, sm: side === "right" ? EDGE_RIGHT : "auto" },
        bottom: { xs: 0, sm: EDGE_BOTTOM },
        width: { xs: "100%", sm: 420 },
        maxHeight: { xs: "85dvh", sm: "min(640px, calc(100dvh - 120px))" },
        display: "flex",
        flexDirection: "column",
        bgcolor: PAPER,
        color: INK,
        border: `1.5px solid ${LINE}`,
        borderRadius: { xs: "20px 20px 0 0", sm: "var(--radius)" },
        boxShadow: "0 12px 40px rgba(0,0,0,0.28)",
        pb: { xs: "env(safe-area-inset-bottom, 0px)", sm: 0 },
        /* The whole panel scrolls, so on short screens the header
           scrolls away and the search box stays reachable */
        overflowY: "auto",
      }}
    >
      {/* Header */}
      <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 1, px: 2, py: 1.5, bgcolor: GREEN, color: PAPER }}>
        <Box sx={{ minWidth: 0 }}>
          <Typography id="webmcp-title" component="h2" sx={{ fontWeight: 800, fontSize: "1.15rem" }}>
            జ్ఞానశోధన
          </Typography>
          {available !== null && (
            <Typography sx={{ fontSize: "0.85rem", lineHeight: 1.5 }}>
              {available
                ? "WebMCP ఉంది: AI ఏజెంట్లు కూడా వెతకగలవు"
                : "ఈ బ్రౌజర్‌లో WebMCP లేదు: శోధన మామూలుగా పనిచేస్తుంది"}
            </Typography>
          )}
        </Box>
        <IconButton onClick={onClose} aria-label="శోధన మూసివేయండి" sx={{ color: PAPER, flexShrink: 0 }}>
          <CloseRoundedIcon />
        </IconButton>
      </Box>

      {/* Body (scrolls) */}
      <Box sx={{ p: 2 }}>
        <Box component="form" onSubmit={(e) => { e.preventDefault(); void run(); }}>
          <Stack direction="row" spacing={1} alignItems="stretch">
            <TextField
              inputRef={inputRef}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              label="ఏమి వెతకాలి?"
              placeholder="ఉదా: అసహనం"
              fullWidth
              autoComplete="off"
              sx={{ "& .MuiOutlinedInput-root": { bgcolor: PAPER, borderRadius: "var(--radius-sm)", color: INK } }}
            />
            <Button
              type="submit"
              disabled={status === "loading" || !query.trim()}
              sx={{
                flexShrink: 0,
                px: 2.5,
                minWidth: 96,
                borderRadius: "var(--radius-sm)",
                bgcolor: GREEN,
                color: PAPER,
                fontWeight: 700,
                fontSize: "1rem",
                textTransform: "none",
                "&:hover": { bgcolor: GREEN, filter: "brightness(1.08)" },
                /* stays readable when disabled */
                "&.Mui-disabled": { bgcolor: SOFT, color: "var(--muted-text)" },
              }}
            >
              {status === "loading" ? <CircularProgress size={22} sx={{ color: "inherit" }} /> : "వెతకండి"}
            </Button>
          </Stack>
        </Box>

        {/* Lifecycle: lights up as the search runs */}
        <Box
          component="ol"
          aria-label="WebMCP దశలు"
          sx={{ listStyle: "none", p: 0, m: "16px 0 0", display: "flex", flexWrap: "wrap", gap: 0.75 }}
        >
          {STEPS.map((step, i) => {
            const current = i === reached;
            const isError = status === "error" && current;
            return (
              <Box
                component="li"
                key={step}
                aria-current={current ? "step" : undefined}
                sx={{
                  px: 1.25,
                  py: 0.4,
                  borderRadius: "999px",
                  fontSize: "0.85rem",
                  fontWeight: 700,
                  border: `1.5px solid ${isError ? ERROR : current ? GOLD : "var(--border)"}`,
                  bgcolor: current && !isError ? GOLD : i < reached ? SOFT : "transparent",
                  color: isError ? ERROR : current ? ON_GOLD : i <= reached ? INK : "var(--muted-text)",
                }}
              >
                {isError ? `✕ ${step}` : i < reached ? `✓ ${step}` : step}
              </Box>
            );
          })}
        </Box>

        {/* Result */}
        <Box sx={{ mt: 2 }} aria-live="polite">
          {status === "idle" && (
            <Typography sx={{ fontSize: "0.95rem", color: "var(--muted-text)", lineHeight: 1.8 }}>
              ఒక పదం లేదా ప్రశ్న రాసి &ldquo;వెతకండి&rdquo; నొక్కండి. AI ఏజెంట్లు వాడే <code>{TOOL_NAME}</code> టూల్‌నే ఇది వాడుతుంది.
            </Typography>
          )}
          {status === "loading" && (
            <Typography sx={{ fontSize: "0.95rem", color: "var(--muted-text)" }}>వెతుకుతోంది…</Typography>
          )}
          {status === "error" && (
            <Box role="alert" sx={{ p: 1.5, borderRadius: "var(--radius-sm)", border: `1.5px solid ${ERROR}`, color: ERROR, fontSize: "0.95rem" }}>
              {error}
            </Box>
          )}
          {status === "done" && result && (
            <Box>
              {result.results.length === 0 ? (
                <Typography sx={{ fontSize: "0.95rem", color: "var(--muted-text)" }}>
                  ఈ పదానికి సరిపోయే పద్యాలు దొరకలేదు. వేరే పదంతో ప్రయత్నించండి.
                </Typography>
              ) : (
                <Stack component="ol" spacing={1} sx={{ listStyle: "none", p: 0, m: 0 }}>
                  {result.results.map((src, i) => (
                    <Box
                      component="li"
                      key={`${src.title}-${i}`}
                      sx={{ p: 1.25, border: "1px solid var(--border-strong)", borderRadius: "var(--radius-sm)" }}
                    >
                      <Stack direction="row" justifyContent="space-between" alignItems="flex-start" spacing={1}>
                        <Box sx={{ minWidth: 0 }}>
                          {src.link ? (
                            <Typography
                              component={NextLink}
                              href={src.link}
                              onClick={onClose}
                              sx={{ fontWeight: 700, color: "var(--accent-text)", textDecoration: "underline", textUnderlineOffset: "3px" }}
                            >
                              {src.title}
                            </Typography>
                          ) : (
                            <Typography sx={{ fontWeight: 700 }}>{src.title}</Typography>
                          )}
                          {src.mala && (
                            <Typography sx={{ fontSize: "0.9rem", color: "var(--muted-text)" }}>{src.mala}</Typography>
                          )}
                        </Box>
                        <Typography sx={{ fontWeight: 800, whiteSpace: "nowrap", color: src.matchPercent >= 85 ? "var(--success)" : "var(--muted-text)" }}>
                          {src.matchPercent}%
                        </Typography>
                      </Stack>
                      {src.snippet && (
                        <Typography sx={{ mt: 0.75, fontSize: "0.95rem", lineHeight: 1.8, whiteSpace: "pre-line" }}>
                          {src.snippet}
                        </Typography>
                      )}
                    </Box>
                  ))}
                </Stack>
              )}

              {/* What an AI agent receives from the same tool */}
              <Box component="details" sx={{ mt: 1.5 }}>
                <Box component="summary" sx={{ cursor: "pointer", fontSize: "0.9rem", color: "var(--muted-text)", py: 0.5 }}>
                  AI ఏజెంట్‌కు వెళ్ళే డేటా (JSON)
                </Box>
                <Box
                  component="pre"
                  sx={{
                    m: 0, mt: 1, p: 1.5, borderRadius: "var(--radius-sm)", border: "1px solid var(--border)", bgcolor: SOFT,
                    fontFamily: "inherit", fontSize: "0.85rem", lineHeight: 1.7, whiteSpace: "pre-wrap", wordBreak: "break-word",
                    maxHeight: 260, overflow: "auto",
                  }}
                >
                  {JSON.stringify(result, null, 2)}
                </Box>
              </Box>
            </Box>
          )}
        </Box>
      </Box>
    </Box>
  );
}