"use client";

/* Svara (ఉచిత AI గొంతు) అందుబాటులో లేనప్పుడు /api/tts అదే రకం Microsoft గొంతుతో చెబుతుంది
   (X-TTS-Fallback header). వినేవారికి ఒక్క చిన్న మాట చెప్పడానికి — ఏ component లోనైనా ఒకే లైన్:
     noteTtsFallback(res)
   React state అక్కర్లేదు: పేజీ కింద 5 సెకన్లు కనిపించే చిన్న పట్టీ (ఒకసారికి ఒకటే). */

const ID = "rb-tts-note";

export function noteTtsFallback(res: Response): void {
  if (typeof document === "undefined" || res.headers.get("X-TTS-Fallback") !== "svara-unavailable") return;
  let el = document.getElementById(ID);
  if (!el) {
    el = document.createElement("div");
    el.id = ID;
    el.className = "rb-tts-note";
    el.setAttribute("role", "status");
    document.body.appendChild(el);
  }
  el.textContent = "Svara గొంతు ఇప్పుడు అందుబాటులో లేదు — అదే రకం Microsoft గొంతుతో వినిపిస్తున్నాం.";
  el.classList.add("is-on");
  window.clearTimeout(Number(el.dataset.t || 0));
  el.dataset.t = String(window.setTimeout(() => el?.classList.remove("is-on"), 5000));
}
