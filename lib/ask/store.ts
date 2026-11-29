/* "అడగండి" సంభాషణలు — ఈ browser లోనే (localStorage). ఎక్కడికీ పంపము.
   Storage లేకపోయినా (private window) చాట్ పనిచేస్తుంది, గుర్తుంచుకోదు అంతే. */
import type { Reply } from "./core";

export type Turn = { q: string; reply: Reply; at: number };
export type Conversation = { id: string; title: string; at: number; turns: Turn[] };

const KEY = "rb-ask-chats-v1";

export function loadChats(): Conversation[] {
  try {
    const raw = localStorage.getItem(KEY);
    const list = raw ? (JSON.parse(raw) as Conversation[]) : [];
    return Array.isArray(list) ? list.filter((c) => c && typeof c.id === "string" && Array.isArray(c.turns)) : [];
  } catch {
    return [];
  }
}

export function saveChats(chats: Conversation[]): boolean {
  const kept = [...chats].sort((a, b) => b.at - a.at).slice(0, 30).map((c) => ({ ...c, turns: c.turns.slice(-40) }));
  try {
    if (kept.length) localStorage.setItem(KEY, JSON.stringify(kept));
    else localStorage.removeItem(KEY);
    return true;
  } catch {
    return false;
  }
}

export const stamp = (): number => Date.now();
export const newId = (): string => `${stamp().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
