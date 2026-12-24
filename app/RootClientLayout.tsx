"use client";

import { useDemoEntry, DemoPlayer, type DemoEntry } from "@/app/components/PageDemo";
import PageSessionTracker from "@/app/components/PageSessionTracker";
import ProgressSync from "@/app/components/ProgressSync";
import { loadPanchangWasm } from "@/lib/panchangam/wasm";
import BrandBanner from "@/app/components/BrandBanner";
import { useCallback, useEffect, useRef, useState } from "react";
import { Box, ClickAwayListener, Fab, IconButton, Stack, Typography } from "@yuktishaalaa/yuktai/ui";
import { CloseRounded as CloseRoundedIcon } from "@/lib/yuktai-icons";
import { AutoAwesomeRounded as AutoAwesomeRoundedIcon } from "@/lib/yuktai-icons";
import { SettingsRounded as SettingsRoundedIcon, TextFieldsRounded as TextFieldsRoundedIcon } from "@/lib/yuktai-icons";
import { SwapHorizRounded as SwapHorizRoundedIcon } from "../lib/yuktai-icons";
import Navbar from "@/app/components/Navbar";
import ChatbotWindow from "@/app/components/ChatbotWindow";       // check path
import PwaInstallPrompt from "@/app/components/PwaInstallPrompt"; // check path
import FontControlsTelugu from "@/app/components/FontSelection";
import Footer from "@/app/components/Footer";
import GoToTopButton from "@/app/components/GoToTopButton";
import type { TeluguFont } from "@/app/types/fonts";
import { FAB_EDGE, FAB_GAP, FAB_HEIGHT, FAB_Z, fabSx } from "@/lib/floating";
import { usePathname } from "next/navigation";
import { useSiteStyle } from "@/lib/ask/style";
import { YuktAIWrapper } from "@yuktishaalaa/yuktai";
import AskPageClient from "@/app/components/AskPageClient";
import { initWebMCP } from "@/lib/webmcp";
import yuktai from "@/yuktai.config";

/* ═══════════════════════════════════════════
   Floating buttons on every page — ONE button, one group

   Before: AI on the left, పైకి / ఇన్‌స్టాల్ / శోధన stacked on the right —
   up to 4 buttons covering the text on a phone.
   Now   : one small ⚙ settings button (bottom right). Tap → the group opens above it:
             అ అక్షరాలు: ఫాంట్, సైజ్ (పైన అక్షరాల పట్టీ తెరుచుకుంటుంది)
             🤖 భావాలమాల AI      (ప్రశ్న అడగండి — వెతికి, ఆధారాలతో జవాబు ఇస్తుంది; విడిగా
                                 "జ్ఞానశోధన" బటన్ ఉండేది, ఒకే ఏజెంట్‌గా విలీనం చేశాం, 2026-12)
             ▶ సహాయం వీడియో     (ఈ పేజీకి వీడియో ఉంటేనే కనిపిస్తుంది)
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
const LINE = "var(--border-strong)";

/* Must match DEFAULT_FONT / DEFAULT_SIZE in FontControlsTelugu.tsx
   (and the default --telugu-font-family in globals.css) */
const DEFAULT_FONT: TeluguFont = "Noto Sans Telugu" as TeluguFont;
const DEFAULT_SIZE = 1.0;

/* అక్షరాల సెట్టింగ్‌ల పట్టీ: మొదటిసారి 15 సెకన్లు తెరిచి ఉంటుంది, తర్వాత
   "అ అక్షరాలు" అనే చిన్న బటన్‌గా ముడుచుకుంటుంది. ఒకసారి ముడుచుకున్నాక ఈ పరికరంలో
   మళ్ళీ ముడుచుకునే ఉంటుంది (పాఠకుడు బటన్ నొక్కితే తెరుచుకుంటుంది). */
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
  // Admin పేజీలు చదవడానికి కాదు: ఫాంట్ పట్టీ అక్కర్లేదు
  const isAdmin = !!pathname?.startsWith("/admin");

  // ఫాంట్ పట్టీ మొదట మూసి ఉంటుంది (పాఠం ముందు కనిపించాలి); ⚙ → "అక్షరాలు" నొక్కితేనే తెరుచుకుంటుంది
  const [fontBarOpen, setFontBarOpen] = useState(false);
  const [fontBarAsked, setFontBarAsked] = useState(false); // ⚙ నుంచి తెరిచారా (చాట్ ముఖ పేజీలోనూ చూపించాలి)
  const fontBarRef = useRef<HTMLElement>(null);
  const [chatOpen, setChatOpen] = useState(false);
  const [demoOpen, setDemoOpen] = useState(false);
  const demoEntry = useDemoEntry(pathname);
  const [menuOpen, setMenuOpen] = useState(false);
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

  // Register the WebMCP tool once, for every page (for outside AI agents —
  // unrelated to the page's own UI, no button needed for it). Cleanup unregisters it.
  useEffect(() => (yuktai.features.webmcp ? initWebMCP() : undefined), []);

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
      <PageSessionTracker />
      <ProgressSync />
      <PanchangWasmLoader />

      {/* id="main-content" = Navbar skip-link target (and where the "పైకి" button sends focus) */}
      <main id="main-content">
        {/* Font + size controls: first thing under the menu on every page.
            Inside <main>, so the skip link lands here and readers can fix
            the text size before they start reading. */}
        <section aria-label="అక్షరాల సెట్టింగ్‌లు" hidden={(chatHome && !fontBarAsked) || !fontBarOpen || isAdmin} className="rb-fontbar" id="font-settings" ref={fontBarRef}>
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
                setChatOpen(true);
              }}
              aria-haspopup="dialog"
              aria-expanded={chatOpen}
              sx={{ ...fabSx, bgcolor: GOLD, color: ON_GOLD, "&:hover": { bgcolor: GOLD, filter: "brightness(1.05)" } }}
            >
              <AutoAwesomeRoundedIcon />
              భావాలమాల AI
            </Fab>

            {/* జ్ఞానశోధన (విడి శోధన బటన్) ఇక్కడ నుంచి తీసేశాం — భావాలమాల AI ప్రశ్న అడిగితేనే
                శోధించి, ఆధారాలతో సహా జవాబు ఇస్తుంది కాబట్టి ఒకే ఏజెంట్ చాలు (2026-12 విలీనం).
                WebMCP నమోదు (initWebMCP) ఇప్పటికీ నడుస్తుంది — అది బయటి AI ఏజెంట్ల కోసం,
                ఈ పేజీ UI తో సంబంధం లేదు. */}

            {/* ఈ పేజీకి demo వీడియో ఉంటేనే కనిపిస్తుంది — ఇంతకు ముందు ఎప్పుడూ కనిపించే
                తేలే బటన్‌గా ఉండేది, ఇప్పుడు ⚙ లో దాగి ఉంటుంది (2026-12) */}
            {demoEntry && (
              <Fab
                variant="extended"
                onClick={() => {
                  closeMenu(false);
                  setDemoOpen(true);
                }}
                aria-haspopup="dialog"
                aria-expanded={demoOpen}
                sx={{ ...fabSx, bgcolor: "var(--surface-elevated)", color: INK, border: `2px solid ${LINE}`, "&:hover": { bgcolor: "var(--surface)" } }}
              >
                <span aria-hidden="true">▶</span>
                సహాయం వీడియో
              </Fab>
            )}

            {/* Shows itself only until the app is installed */}
            <PwaInstallPrompt />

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

          {/* The one button: a small ⚙ — opens / hides the group (అక్షరాలు, AI, ఇన్‌స్టాల్) */}
          <Fab
            ref={launcherRef}
            size="medium"
            onClick={() => (menuOpen ? closeMenu(false) : setMenuOpen(true))}
            aria-expanded={menuOpen}
            aria-controls="floating-group"
            aria-label={menuOpen ? "సెట్టింగ్‌లు దాచండి" : "సెట్టింగ్‌లు: అక్షరాలు, AI, ఇన్‌స్టాల్"}
            title="సెట్టింగ్‌లు"
            sx={{
              width: 48,
              height: 48,
              minHeight: 48,
              boxShadow: "0 3px 10px rgba(0,0,0,0.2)",
              bgcolor: menuOpen ? INK : "var(--surface-elevated)",
              color: menuOpen ? PAPER : INK,
              border: `1px solid ${LINE}`,
              visibility: demoOpen ? "hidden" : "visible",
              "& .MuiSvgIcon-root, & svg": { fontSize: 22, width: 22, height: 22 },
              "&:hover": { bgcolor: menuOpen ? INK : "var(--surface)" },
              "&:focus-visible": { outline: `3px solid ${GOLD}`, outlineOffset: 3 },
            }}
          >
            {menuOpen ? <CloseRoundedIcon /> : <SettingsRoundedIcon />}
          </Fab>
        </Stack>
      </ClickAwayListener>

      <ChatbotWindow open={chatOpen} onClose={() => setChatOpen(false)} />

      <DemoPanel open={demoOpen} onClose={() => setDemoOpen(false)} side={side} entry={demoEntry} />

      {/* Ask page panel: same corner as the yuktai tools, lifted above them.
          On or off in yuktai.config.ts (features.ask). */}
      {yuktai.features.ask && (
        <AskPageClient side={yuktaiSide} {...yuktai.ask} />
      )}
    </YuktAIWrapper>
  );
}

/** ⚙ → "▶ సహాయం వీడియో" నొక్కితే తెరుచుకునే పెట్టె — జ్ఞానశోధన పెట్టె ఇంతకు ముందు ఉన్న అదే
 *  మూల (corner) స్థానంలో. */
function DemoPanel({ open, onClose, side, entry }: { open: boolean; onClose: () => void; side: Side; entry: DemoEntry | null }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open || !entry) return null;

  return (
    <Box
      role="dialog"
      aria-labelledby="demo-title"
      sx={{
        position: "fixed",
        zIndex: PANEL_Z,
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
        overflowY: "auto",
      }}
    >
      <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 1, px: 2, py: 1.5, bgcolor: GREEN, color: PAPER }}>
        <Typography id="demo-title" component="h2" sx={{ fontWeight: 800, fontSize: "1.15rem" }}>
          ఈ పేజీ ఎలా వాడాలి?
        </Typography>
        <IconButton onClick={onClose} aria-label="వీడియో మూసేయండి" sx={{ color: PAPER, flexShrink: 0 }}>
          <CloseRoundedIcon />
        </IconButton>
      </Box>
      <Box sx={{ p: 2 }}>
        <DemoPlayer entry={entry} />
      </Box>
    </Box>
  );
}

/** వాజసనేయీ లాగే: పంచాంగ Rust/WASM engine (19 KB) ఖాళీ సమయంలో ఒకసారి; రాకపోతే TypeScript లెక్కలే (అవే ఫలితాలు). */
function PanchangWasmLoader() {
  useEffect(() => {
    const w = window as Window & { requestIdleCallback?: (cb: () => void) => number };
    const go = () => void loadPanchangWasm();
    if (w.requestIdleCallback) w.requestIdleCallback(go);
    else window.setTimeout(go, 1500);
  }, []);
  return null;
}
