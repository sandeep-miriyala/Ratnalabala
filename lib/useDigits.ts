"use client";
// తెలుగు ⇄ English అంకెలు: ఒకే అమరిక (గడియారం, దిక్సూచి రెండూ). ఒకచోట మార్చితే అన్నిచోట్లా వెంటనే మారుతుంది.
import { useCallback, useEffect, useState } from "react";

export const DIGITS_KEY = "rb-clock-digits";
const EVT = "rb-digits-change";

function read(): boolean {
  try {
    return localStorage.getItem(DIGITS_KEY) !== "en";
  } catch {
    return true;
  }
}

/** [తెలుగు అంకెలా?, మార్చే function] */
export function useTeDigits(): [boolean, () => void] {
  const [te, setTe] = useState(true);
  useEffect(() => {
    setTe(read());
    const sync = () => setTe(read());
    window.addEventListener(EVT, sync);
    window.addEventListener("storage", sync); // వేరే tab లో మార్చినా
    return () => {
      window.removeEventListener(EVT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);
  const flip = useCallback(() => {
    const next = !read();
    try {
      localStorage.setItem(DIGITS_KEY, next ? "te" : "en");
    } catch {
      /* private mode */
    }
    setTe(next);
    window.dispatchEvent(new Event(EVT));
  }, []);
  return [te, flip];
}
