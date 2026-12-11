"use client";

/* ═══════════════════════════════════════════════════════════════
   "పైకి" / "కిందికి" బటన్లు — ప్రతి పేజీలో (RootClientLayout కుడి వైపు గుంపులో, పైన)
   • కిందికి: పొడవైన పేజీల్లో (3 తెరల కంటే ఎక్కువ), చివరికి ఇంకా దూరం ఉన్నప్పుడు మాత్రమే

   • మిగతా తేలే బటన్లలాగే 56px, మాటతో — బాణం గుర్తు మాత్రమే అయితే పెద్దవాళ్ళకు అర్థం కాకపోవచ్చు
   • ఒకటిన్నర తెర కిందికి వెళ్ళాకే కనిపిస్తుంది; కనిపించనప్పుడు DOM లో లేదు (Tab తో దొరకదు)
   • పైకి వెళ్ళాక focus కూడా పేజీ మొదటికి (keyboard / screen reader వాడేవారి కోసం)
   • "కదలిక తగ్గించండి" సెట్టింగ్ ఉంటే ఒక్కసారిగా, లేకపోతే మెల్లగా
   ═══════════════════════════════════════════════════════════════ */

import { useEffect, useState } from "react";
import { Box, Fab, Zoom } from "@yuktishaalaa/yuktai/ui";
import { KeyboardArrowUpRounded as KeyboardArrowUpRoundedIcon } from "@/lib/yuktai-icons";
import { KeyboardArrowDownRounded as KeyboardArrowDownRoundedIcon } from "@/lib/yuktai-icons";
import { fabSx } from "@/lib/floating";

const MAIN_CONTENT_ID = "main-content"; // Navbar skip link తో అదే

export default function GoToTopButton() {
  const [show, setShow] = useState(false);
  const [showDown, setShowDown] = useState(false);

  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const vh = window.innerHeight;
      const docH = document.documentElement.scrollHeight;
      setShow(window.scrollY > vh * 1.5);
      setShowDown(docH > vh * 3 && docH - (window.scrollY + vh) > vh * 1.5);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update); // ప్రతి frame కి ఒక్కసారే
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    // పేజీ తర్వాత పెరిగితే (పాఠం, బొమ్మలు లోడ్ అయ్యాక) కూడా మళ్ళీ లెక్క — scroll చేయకపోయినా
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(onScroll) : null;
    ro?.observe(document.body);
    return () => {
      ro?.disconnect();
      if (frame) cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  const goToTop = () => {
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
    const main = document.getElementById(MAIN_CONTENT_ID);
    if (main) {
      if (!main.hasAttribute("tabindex")) main.setAttribute("tabindex", "-1");
      main.style.outline = "none";
      main.focus({ preventScroll: true });
    }
  };

  const goToBottom = () => {
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: document.documentElement.scrollHeight, behavior: reduce ? "auto" : "smooth" });
  };

  const sx = {
    ...fabSx,
    bgcolor: "var(--surface-elevated)",
    color: "var(--foreground)",
    border: "2px solid var(--border-strong)",
    "&:hover": { bgcolor: "var(--surface)" },
    "&:focus-visible": { outline: "3px solid var(--focus-ring)", outlineOffset: 3 },
  };

  return (
    <>
    <Zoom in={showDown} unmountOnExit>
      {/* చిన్న గుండ్రని బాణం: పాఠాన్ని కప్పకుండా (పేరు screen reader కు, title మౌస్‌కు) */}
      <Fab size="medium" onClick={goToBottom} aria-label="పేజీ చివరికి వెళ్ళండి" title="కిందికి" sx={{ ...sx, width: 48, height: 48, minHeight: 48, px: 0 }}>
        <KeyboardArrowDownRoundedIcon />
      </Fab>
    </Zoom>
    <Zoom in={show} unmountOnExit>
      <Fab
        size="medium"
        onClick={goToTop}
        aria-label="పేజీ పైకి వెళ్ళండి"
        title="పైకి"
        sx={{
          ...fabSx,
          width: 48,
          height: 48,
          minHeight: 48,
          px: 0,
          bgcolor: "var(--surface-elevated)",
          color: "var(--foreground)",
          border: "2px solid var(--border-strong)",
          "&:hover": { bgcolor: "var(--surface)" },
          "&:focus-visible": { outline: "3px solid var(--focus-ring)", outlineOffset: 3 },
        }}
      >
        <KeyboardArrowUpRoundedIcon />
      </Fab>
    </Zoom>
    </>
  );
}