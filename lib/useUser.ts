"use client";

/* Google తో ప్రవేశం (ఐచ్ఛికం) — ఎవరు లోపల ఉన్నారు.
   సర్వర్: api/_users.py. ప్రవేశం లేకుండానే site మొత్తం పనిచేస్తుంది.
     const { enabled, user, signInHref, signOut, deleteAccount } = useUser();
   ఒకే request: navbar లో ఎన్ని బటన్లు ఉన్నా /api/main?endpoint=user_me ఒక్కసారే. */

import { useCallback, useEffect, useState } from "react";
import { applyAccountSettingsOnce, type AccountSettings } from "@/lib/accountSettings";

export type AppUser = {
  name: string;
  first_name: string;
  last_name: string;
  email: string;
  /** మనం upload చేసిన ఫోటో లేదా Google బొమ్మ (లేకపోతే "") */
  picture: string;
  has_photo: boolean;
  since: string;
  logins: number;
  settings: AccountSettings;
};
type State = { ready: boolean; enabled: boolean; user: AppUser | null };

let state: State = { ready: false, enabled: false, user: null };
let request: Promise<void> | null = null;
const listeners = new Set<(s: State) => void>();
const set = (next: State) => {
  state = next;
  listeners.forEach((fn) => fn(state));
};

function load(force = false): Promise<void> {
  if (request && !force) return request;
  request = fetch("/api/main?endpoint=user_me", { credentials: "same-origin", cache: "no-store" })
    .then((r) => (r.ok ? r.json() : { enabled: false, user: null }))
    .then((d: { enabled?: boolean; user?: AppUser | null }) => {
      set({ ready: true, enabled: !!d.enabled, user: d.user ?? null });
      // ప్రవేశించిన వారికి: ఖాతాలో దాచిన ఫాంట్ / పరిమాణం / రంగు ఏ పరికరంలోనైనా
      if (d.user) applyAccountSettingsOnce(d.user.settings);
    })
    .catch(() => set({ ready: true, enabled: false, user: null }));
  return request;
}

async function post(endpoint: "user_logout" | "user_delete"): Promise<boolean> {
  try {
    const r = await fetch(`/api/main?endpoint=${endpoint}`, { method: "POST", credentials: "same-origin" });
    return r.ok;
  } catch {
    return false;
  } finally {
    await load(true);
  }
}

/** ప్రవేశం తర్వాత ఇదే పేజీకి తిరిగి రావడానికి */
export function signInHref(path?: string): string {
  const here = path ?? (typeof window === "undefined" ? "/" : window.location.pathname + window.location.search.replace(/[?&]login=[a-z]+/, ""));
  return `/api/auth/google/start?next=${encodeURIComponent(here || "/")}`;
}

/** నా పేజీలో మార్పుల తర్వాత మళ్ళీ తెచ్చుకోవడానికి */
export const refreshUser = () => load(true);

const INITIAL: State = { ready: false, enabled: false, user: null };

export function useUser() {
  // మొదట server లాగే "ఇంకా తెలియదు" — hydration సరిపోలాలి; తర్వాత effect లో అసలు స్థితి
  const [s, setS] = useState<State>(INITIAL);
  useEffect(() => {
    listeners.add(setS);
    void load();
    setS(state);
    return () => {
      listeners.delete(setS);
    };
  }, []);
  const signOut = useCallback(() => post("user_logout"), []);
  const deleteAccount = useCallback(() => post("user_delete"), []);
  return { ...s, signInHref, signOut, deleteAccount };
}

/** ?login=ok / failed / expired / off → ఒక మాట; URL నుంచి తీసేస్తాం (మళ్ళీ తెరిస్తే మళ్ళీ రాకుండా) */
export function takeLoginResult(): "ok" | "failed" | "expired" | "off" | null {
  if (typeof window === "undefined") return null;
  const u = new URL(window.location.href);
  const v = u.searchParams.get("login");
  if (!v || !["ok", "failed", "expired", "off"].includes(v)) return null;
  u.searchParams.delete("login");
  window.history.replaceState(window.history.state, "", u.pathname + u.search + u.hash);
  return v as "ok" | "failed" | "expired" | "off";
}
