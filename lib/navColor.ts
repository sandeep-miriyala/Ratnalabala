// మెనూ (పై పట్టీ) రంగు — పాఠకుడే ఎంచుకుంటాడు. వాజసనేయీ NavColorPicker లాగే:
// ఎంపికలు = సైట్ రంగు + YuktAI ACCENT_PRESETS. ఈ పరికరంలోనే (localStorage); ఎక్కడికీ పంపము.
// పేజీ తెరిచే ముందే (app/layout.tsx లోని చిన్న script) రంగు పెడతాం — తెల్లగా మెరవకుండా.
import { ACCENT_PRESETS, contrastRatio } from "@yuktishaalaa/yuktai";

export type NavColorChoice = { value: string; te: string };
import { NAV_COLOR_KEY } from "./navColorBoot";
export { NAV_COLOR_KEY };
/** సైట్ రంగు (ముదురు నీలం) — "" అంటే ఇదే */
export const SITE_NAV = "#173d6e";

export const NAV_CHOICES: NavColorChoice[] = [
  { value: "", te: "సైట్ రంగు (ముదురు నీలం)" },
  { value: "#5c1a1b", te: "కుంకుమ మెరూన్" },
  { value: "#14532d", te: "తులసి ఆకుపచ్చ" },
  ...ACCENT_PRESETS.map((p) => ({ value: p.value, te: p.te })),
];

const GOLD = "#f2c14e";
const rgb = (hex: string): [number, number, number] => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as [number, number, number];
function mix(hex: string, toward: string, t: number) {
  const a = rgb(hex);
  const b = rgb(toward);
  return "#" + a.map((v, i) => Math.round(v * (1 - t) + b[i] * t).toString(16).padStart(2, "0")).join("");
}

/** రంగు → CSS variables (app/globals.css "మెనూ రంగు" భాగం వాడుతుంది). తెల్ల అక్షరాలు ఎప్పుడూ 4.5:1 పైనే. */
export function navColorVars(color: string): Record<string, string> | null {
  if (!/^#[0-9a-f]{6}$/i.test(color)) return null;
  // తెల్ల అక్షరాలు చదవగలిగేంత ముదురు కాకపోతే కొంచెం ముదురు చేస్తాం
  let bg = color;
  for (let i = 0; i < 6 && contrastRatio(rgb(bg), [255, 255, 255]) < 4.5; i++) bg = mix(bg, "#000000", 0.12);
  const goldOk = contrastRatio(rgb(GOLD), rgb(bg)) >= 3;
  return {
    "--nav-bg": bg,
    "--nav-border": goldOk ? GOLD : mix(bg, "#ffffff", 0.55),
    "--nav-active-bg": goldOk ? GOLD : "#ffffff",
    "--nav-active-fg": goldOk ? "#1c2433" : bg,
  };
}

export function applyNavColor(color: string) {
  const root = document.documentElement;
  const vars = navColorVars(color);
  ["--nav-bg", "--nav-border", "--nav-active-bg", "--nav-active-fg"].forEach((v) => root.style.removeProperty(v));
  if (!vars) {
    root.removeAttribute("data-nav-color");
    return;
  }
  Object.entries(vars).forEach(([k, v]) => root.style.setProperty(k, v));
  root.setAttribute("data-nav-color", color);
}

export function savedNavColor(): string {
  try {
    const v = localStorage.getItem(NAV_COLOR_KEY) || "";
    return NAV_CHOICES.some((c) => c.value === v) ? v : "";
  } catch {
    return "";
  }
}

export function saveNavColor(color: string) {
  try {
    if (color) {
      localStorage.setItem(NAV_COLOR_KEY, color);
      localStorage.setItem(`${NAV_COLOR_KEY}-vars`, JSON.stringify(navColorVars(color)));
    } else {
      localStorage.removeItem(NAV_COLOR_KEY);
      localStorage.removeItem(`${NAV_COLOR_KEY}-vars`);
    }
  } catch {
    /* private mode */
  }
  applyNavColor(color);
  window.dispatchEvent(new CustomEvent("rb-nav-color", { detail: color }));
}

