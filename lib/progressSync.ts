"use client";

/* ఆటల నక్షత్రాలు, "నా చదువు" — Google తో ప్రవేశించినవారికి ఖాతాలో కూడా (ఫోన్ మారినా పోకుండా).
   ప్రవేశించని వారికి ఏమీ మారదు: అంతా పరికరంలోనే (localStorage / IndexedDB).

   ఎలా:
   1. ప్రవేశించగానే (ఒకసారి): పరికరంలో ఉన్నది సర్వర్‌కు → సర్వర్ ఖాతాలోని దానితో కలిపి (merge) తిరిగి ఇస్తుంది
      → కలిపినది పరికరంలో పెడతాం (ఆటల తెర, నా చదువు తనంతట తామే మారతాయి).
   2. తర్వాత: ఆడినా, చదివినా, ఇష్టం మార్చినా — 4 సెకన్లు ఆగి ఒక్కసారే పంపుతాం (పేజీ మూసేటప్పుడూ).
   కలపడం నియమాలు సర్వర్‌లో (api/_users.py merge_progress): ఏదీ తగ్గదు, తాజా ఇష్టం గెలుస్తుంది. */

import { GAMES_CHANGED, loadProgress, replaceProgress, type Progress } from "@/app/components/games/kidsGames";
import { getReadingRecords, putReadingRecords, subscribeToReadingChanges, type ReadingRecord } from "@/lib/myReading";

type Remote = { games: Record<string, Record<string, number>>; reading: ReadingRecord[] };

const DEBOUNCE_MS = 4000;
let started = false;
let timer: number | null = null;
let applying = false;

async function localSnapshot(): Promise<Remote> {
  const games = loadProgress() as unknown as Remote["games"];
  let reading: ReadingRecord[] = [];
  try {
    reading = await getReadingRecords();
  } catch {
    reading = [];
  }
  return { games, reading };
}

async function apply(remote: Remote) {
  applying = true;
  try {
    const games: Partial<Progress> = {};
    for (const [g, levels] of Object.entries(remote.games || {})) {
      games[g as keyof Progress] = Object.fromEntries(Object.entries(levels).map(([lv, st]) => [Number(lv), Number(st)]));
    }
    replaceProgress(games);
    await putReadingRecords(remote.reading || []).catch(() => {});
  } finally {
    applying = false;
  }
}

async function push(useBeacon = false): Promise<void> {
  const body = JSON.stringify({ progress: await localSnapshot() });
  if (useBeacon && navigator.sendBeacon) {
    navigator.sendBeacon("/api/main?endpoint=user_progress", new Blob([body], { type: "application/json" }));
    return;
  }
  try {
    const r = await fetch("/api/main?endpoint=user_progress", {
      method: "POST",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body,
      keepalive: body.length < 60_000,
    });
    if (!r.ok) return;
    const d = (await r.json()) as { progress?: Remote };
    if (d.progress) await apply(d.progress);
  } catch {
    /* ఇంటర్నెట్ లేదు — తర్వాతి మార్పుతో మళ్ళీ */
  }
}

function schedule() {
  if (applying) return; // ఖాతా నుంచి వచ్చిన మార్పు — మళ్ళీ పంపనక్కర్లేదు
  if (timer) window.clearTimeout(timer);
  timer = window.setTimeout(() => {
    timer = null;
    void push();
  }, DEBOUNCE_MS);
}

/** ప్రవేశించాక ఒక్కసారి పిలవండి (ProgressSync component). మళ్ళీ పిలిచినా ఒకసారే నడుస్తుంది. */
export function startProgressSync(): () => void {
  if (started) return () => {};
  started = true;
  void push();
  const onGames = (e: Event) => {
    if (!(e as CustomEvent).detail?.fromAccount) schedule();
  };
  window.addEventListener(GAMES_CHANGED, onGames);
  const stopReading = subscribeToReadingChanges(() => schedule());
  const onHide = () => {
    if (document.visibilityState === "hidden" && timer) {
      window.clearTimeout(timer);
      timer = null;
      void push(true);
    }
  };
  document.addEventListener("visibilitychange", onHide);
  return () => {
    started = false;
    window.removeEventListener(GAMES_CHANGED, onGames);
    stopReading();
    document.removeEventListener("visibilitychange", onHide);
  };
}
