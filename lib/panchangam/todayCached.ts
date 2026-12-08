/* ఈ రోజు పంచాంగం: ఒక్కసారే లెక్కించి, పేజీలో అందరూ (పేరు పట్టీ, గడియారం) అదే వాడతారు.
   తేదీ మారితే (అర్ధరాత్రి దాటితే) మళ్ళీ లెక్కిస్తుంది. Browser లో మాత్రమే పిలవండి. */

import { calcForDate, type DayPanchang } from "./engine";
import { savedLocation } from "@/lib/tithulu/tithulu";

let cache: { key: string; p: DayPanchang } | null = null;

export function todayPanchang(now = new Date()): DayPanchang {
  const loc = savedLocation();
  const key = `${now.getFullYear()}-${now.getMonth()}-${now.getDate()}|${loc?.lat ?? ""},${loc?.lng ?? ""}`;
  if (cache?.key !== key) cache = { key, p: calcForDate(now, loc?.lat, loc?.lng) };
  return cache.p;
}
