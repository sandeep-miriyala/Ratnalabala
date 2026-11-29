/* ముఖ పేజీ రెండు రూపాలు: "chat" (అడగండి — ఖాళీ ప్రశ్న పెట్టె) · "classic" (ఎప్పటి ముఖ పేజీ).
   పాఠకుడు Navbar లో మార్చుకుంటారు; ఎంపిక ఈ browser లోనే గుర్తుంటుంది.
   ?style=chat లేదా ?style=classic చిరునామాలో ఉంటే అదే (link పంచుకోవడానికి). */
"use client";

import { useCallback, useSyncExternalStore } from "react";

export type SiteStyle = "chat" | "classic";
export const DEFAULT_STYLE: SiteStyle = "chat";

const KEY = "rb-site-style";
const listeners = new Set<() => void>();

function read(): SiteStyle {
  try {
    const u = new URLSearchParams(window.location.search).get("style");
    if (u === "chat" || u === "classic") return u;
    const s = localStorage.getItem(KEY);
    if (s === "chat" || s === "classic") return s;
  } catch {
    /* private browsing */
  }
  return DEFAULT_STYLE;
}

function subscribe(cb: () => void) {
  listeners.add(cb);
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY) cb();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(cb);
    window.removeEventListener("storage", onStorage);
  };
}

export function useSiteStyle() {
  const style = useSyncExternalStore(subscribe, read, () => DEFAULT_STYLE);
  const setStyle = useCallback((next: SiteStyle) => {
    try {
      localStorage.setItem(KEY, next);
      const url = new URL(window.location.href);
      if (url.searchParams.has("style")) {
        url.searchParams.delete("style");
        window.history.replaceState(null, "", url);
      }
    } catch {
      /* గుర్తుండదు, ఈ పేజీకి మాత్రం మారుతుంది */
    }
    listeners.forEach((l) => l());
  }, []);
  return { style, setStyle };
}
