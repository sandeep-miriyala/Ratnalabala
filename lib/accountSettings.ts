"use client";

/* నా settings ను ఖాతాలో దాచడం / మరో పరికరంలో వాడడం.
   ఫాంట్, అక్షర పరిమాణం → FontSelection (rb-apply-settings event)
   రంగు (theme)        → <html data-theme> + localStorage "theme" (Navbar లాగే)
   ముఖ పేజీ రూపం       → localStorage "rb-site-style" (lib/ask/style.ts లాగే) */

export type AccountSettings = { font?: string; size?: number; theme?: "light" | "dark"; style?: "chat" | "classic" };

declare global {
  interface Window {
    __rbPendingSettings?: AccountSettings;
  }
}

/** ఈ పరికరంలో ఇప్పుడు వాడుతున్నవి */
export function currentSettings(): AccountSettings {
  const root = document.documentElement;
  const theme = root.getAttribute("data-theme") || (window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
  let style: "chat" | "classic" = "chat";
  try {
    if (localStorage.getItem("rb-site-style") === "classic") style = "classic";
  } catch {
    /* ignore */
  }
  const size = Number(root.dataset.rbSize);
  return {
    font: root.dataset.rbFont || undefined,
    size: Number.isFinite(size) && size > 0 ? size : undefined,
    theme: theme === "dark" ? "dark" : "light",
    style,
  };
}

/** ఖాతాలోని settings ఈ పరికరంలో వర్తింపు */
export function applySettings(s: AccountSettings) {
  if (s.theme) {
    document.documentElement.setAttribute("data-theme", s.theme);
    try {
      localStorage.setItem("theme", s.theme);
    } catch {
      /* ignore */
    }
  }
  if (s.style) {
    try {
      localStorage.setItem("rb-site-style", s.style);
      window.dispatchEvent(new StorageEvent("storage", { key: "rb-site-style" }));
    } catch {
      /* ignore */
    }
  }
  if (s.font || s.size) {
    // FontSelection ఇంకా mount కాకపోతే అది తెరుచుకున్నప్పుడు ఇది చదువుతుంది
    window.__rbPendingSettings = { font: s.font, size: s.size };
    window.dispatchEvent(new CustomEvent("rb-apply-settings", { detail: { font: s.font, size: s.size } }));
  }
}

const APPLIED = "rb-account-settings-applied";

/** ప్రవేశించిన వారికి: ఒక సందర్శనకు ఒక్కసారి, ఖాతాలోని settings తనంతట తామే */
export function applyAccountSettingsOnce(s: AccountSettings | undefined) {
  if (!s || !Object.keys(s).length) return;
  try {
    if (sessionStorage.getItem(APPLIED)) return;
    sessionStorage.setItem(APPLIED, "1");
  } catch {
    /* ignore */
  }
  applySettings(s);
}
