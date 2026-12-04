"use client";

// ఈ రోజు నేర్చుకున్న సమయం — ఈ పరికరంలో మాత్రమే (localStorage), ఎక్కడికీ పంపము.
// ReadingActivityTracker ప్రతి 5 సెకన్లకు (పేజీ కనిపిస్తున్నప్పుడు) కలుపుతుంది; ముఖ పేజీ "ఈ రోజు" చూపిస్తుంది.
const key = (d = new Date()) =>
  `rb-learn-${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

export function addLearnSeconds(sec: number) {
  try {
    const k = key();
    localStorage.setItem(k, String((Number(localStorage.getItem(k)) || 0) + sec));
  } catch {
    /* private window */
  }
}

export function learnSecondsToday(): number {
  try {
    return Number(localStorage.getItem(key())) || 0;
  } catch {
    return 0;
  }
}

/** "12 నిమిషాలు" / "1 గంట 5 నిమిషాలు" */
export function teluguDuration(sec: number): string {
  const m = Math.floor(sec / 60);
  if (m < 1) return "1 నిమిషం కంటే తక్కువ";
  const h = Math.floor(m / 60);
  const mm = m % 60;
  if (!h) return `${m} నిమిషాలు`;
  return mm ? `${h} గంట${h > 1 ? "లు" : ""} ${mm} నిమిషాలు` : `${h} గంట${h > 1 ? "లు" : ""}`;
}

/** ఈ రోజు చూసిన పాఠాలు (✓) */
const doneKey = () => `${key()}-done`;
export function doneToday(): string[] {
  try {
    return JSON.parse(localStorage.getItem(doneKey()) || "[]");
  } catch {
    return [];
  }
}
export function setDoneToday(ids: string[]) {
  try {
    localStorage.setItem(doneKey(), JSON.stringify(ids));
  } catch {
    /* ignore */
  }
}
