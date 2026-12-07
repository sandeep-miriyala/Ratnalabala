"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";

const TRACK_URL = "/api/main?endpoint=track";
const SESSION_KEY = "rb-traffic-session-v1";
const IDLE_TIMEOUT_MS = 30 * 60 * 1000;
const SESSION_ID_PATTERN = /^[A-Za-z0-9_-]{8,64}$/;

type EventName = "session_start" | "page_view" | "session_end";

type SessionEvent = {
  name: EventName;
  path?: string;
  ts: number;
};

type SessionState = {
  id: string;
  lastActivity: number;
  lastPath: string;
};

function trackingAllowed(): boolean {
  const navigatorDnt = "doNotTrack" in navigator ? navigator.doNotTrack : "";
  const windowDnt = "doNotTrack" in window ? window.doNotTrack : "";
  const dnt = navigatorDnt || windowDnt;
  return dnt !== "1" && dnt !== "yes";
}

function newSessionId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 14)}`;
}

function readSession(): SessionState | null {
  try {
    const stored: unknown = JSON.parse(sessionStorage.getItem(SESSION_KEY) || "null");
    if (
      typeof stored === "object" &&
      stored !== null &&
      "id" in stored &&
      typeof stored.id === "string" &&
      SESSION_ID_PATTERN.test(stored.id) &&
      "lastActivity" in stored &&
      typeof stored.lastActivity === "number" &&
      "lastPath" in stored &&
      typeof stored.lastPath === "string"
    ) {
      return {
        id: stored.id,
        lastActivity: stored.lastActivity,
        lastPath: stored.lastPath,
      };
    }
  } catch {
    return null;
  }
  return null;
}

function storeSession(session: SessionState): void {
  try {
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
  } catch {
    // Tracking remains best-effort when browser storage is unavailable.
  }
}

function clearStoredSession(): void {
  try {
    sessionStorage.removeItem(SESSION_KEY);
  } catch {
    // Tracking remains best-effort when browser storage is unavailable.
  }
}

function deviceCategory(): "phone" | "tablet" | "desktop" {
  if (window.innerWidth < 600) return "phone";
  if (window.innerWidth < 1024) return "tablet";
  return "desktop";
}

function sendEvents(sessionId: string, events: SessionEvent[], useBeacon = false): void {
  if (!events.length) return;

  const body = JSON.stringify({
    session_id: sessionId,
    device: deviceCategory(),
    language: navigator.language.slice(0, 20),
    events,
  });

  try {
    if (useBeacon && navigator.sendBeacon) {
      const payload = new Blob([body], { type: "text/plain;charset=UTF-8" });
      if (navigator.sendBeacon(TRACK_URL, payload)) return;
    }
    void fetch(TRACK_URL, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=UTF-8" },
      body,
      keepalive: true,
    }).catch(() => {});
  } catch {
    // Analytics must never interrupt page navigation.
  }
}

function isLocalOnlyPath(path: string): boolean {
  return path === "/tithulu" || path.startsWith("/tithulu/") ||
    path === "/admin" || path.startsWith("/admin/");
}

export default function PageSessionTracker() {
  const pathname = usePathname() || "/";
  const sessionRef = useRef<SessionState | null>(null);
  const lastTrackedPathRef = useRef<string | null>(null);
  const pathnameRef = useRef(pathname);
  pathnameRef.current = pathname;

  useEffect(() => {
    if (!trackingAllowed()) return;

    const path = pathname || "/";
    const now = Date.now();
    const shouldTrackPage = lastTrackedPathRef.current !== path;
    let session = sessionRef.current ?? readSession();

    if (isLocalOnlyPath(path)) {
      if (session) {
        sendEvents(session.id, [{ name: "session_end", ts: now }], true);
      }
      sessionRef.current = null;
      clearStoredSession();
      lastTrackedPathRef.current = path;
      return;
    }

    if (session && now - session.lastActivity >= IDLE_TIMEOUT_MS) {
      sendEvents(session.id, [{
        name: "session_end",
        ts: session.lastActivity + IDLE_TIMEOUT_MS,
      }]);
      session = null;
    }

    const events: SessionEvent[] = [];
    if (!session) {
      session = { id: newSessionId(), lastActivity: now, lastPath: path };
      events.push({ name: "session_start", ts: now });
      events.push({ name: "page_view", path, ts: now });
    } else if (shouldTrackPage) {
      session.lastActivity = now;
      session.lastPath = path;
      events.push({ name: "page_view", path, ts: now });
    }

    sessionRef.current = session;
    storeSession(session);
    if (events.length) sendEvents(session.id, events);
    lastTrackedPathRef.current = path;

    let idleTimer: number | undefined;

    const endSession = (endedAt: number, useBeacon: boolean) => {
      const current = sessionRef.current;
      if (!current) return;
      sendEvents(current.id, [{ name: "session_end", ts: endedAt }], useBeacon);
      sessionRef.current = null;
      clearStoredSession();
    };

    const scheduleIdleEnd = () => {
      window.clearTimeout(idleTimer);
      const current = sessionRef.current;
      if (!current) return;
      const remaining = IDLE_TIMEOUT_MS - (Date.now() - current.lastActivity);
      idleTimer = window.setTimeout(() => {
        const latest = sessionRef.current;
        if (!latest) return;
        const idleFor = Date.now() - latest.lastActivity;
        if (idleFor < IDLE_TIMEOUT_MS) {
          scheduleIdleEnd();
          return;
        }
        endSession(latest.lastActivity + IDLE_TIMEOUT_MS, true);
      }, Math.max(remaining, 0));
    };

    const noteActivity = () => {
      const activityAt = Date.now();
      let current = sessionRef.current;
      if (current && activityAt - current.lastActivity >= IDLE_TIMEOUT_MS) {
        sendEvents(current.id, [{
          name: "session_end",
          ts: current.lastActivity + IDLE_TIMEOUT_MS,
        }]);
        current = null;
      }
      if (!current) {
        const currentPath = pathnameRef.current || "/";
        if (isLocalOnlyPath(currentPath)) return;
        current = { id: newSessionId(), lastActivity: activityAt, lastPath: currentPath };
        sessionRef.current = current;
        storeSession(current);
        sendEvents(current.id, [
          { name: "session_start", ts: activityAt },
          { name: "page_view", path: currentPath, ts: activityAt },
        ]);
      } else {
        current.lastActivity = activityAt;
        storeSession(current);
      }
      scheduleIdleEnd();
    };

    const handlePageHide = () => endSession(Date.now(), true);
    const activityOptions: AddEventListenerOptions = { passive: true };
    window.addEventListener("pointerdown", noteActivity, activityOptions);
    window.addEventListener("keydown", noteActivity);
    window.addEventListener("touchstart", noteActivity, activityOptions);
    window.addEventListener("scroll", noteActivity, activityOptions);
    window.addEventListener("pagehide", handlePageHide);
    scheduleIdleEnd();

    return () => {
      window.clearTimeout(idleTimer);
      window.removeEventListener("pointerdown", noteActivity);
      window.removeEventListener("keydown", noteActivity);
      window.removeEventListener("touchstart", noteActivity);
      window.removeEventListener("scroll", noteActivity);
      window.removeEventListener("pagehide", handlePageHide);
    };
  }, [pathname]);

  return null;
}
