/**
 * @file recents.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Recent pages for the command palette, kept in local storage and ranked by frecency (visits weighted by how recent the last one was). Storage that is missing, full or corrupt reads as empty.
 * @whererun [CLIENT]
 */

import { RECENTS_LIMIT } from "@/constants/commands";

export type Recent = { href: string; label: string; visits: number; last: number };

const KEY = "command:recents";
const HOUR = 3_600_000;

const isRecent = (r: unknown): r is Recent =>
  typeof r === "object" &&
  r !== null &&
  typeof (r as Recent).href === "string" &&
  typeof (r as Recent).label === "string" &&
  typeof (r as Recent).visits === "number" &&
  typeof (r as Recent).last === "number";

const read = (): Recent[] => {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(parsed) && parsed.every(isRecent) ? parsed : [];
  } catch {
    // Private mode, no storage, or corrupt JSON: no recents.
    return [];
  }
};

const write = (recents: Recent[]): void => {
  try {
    localStorage.setItem(KEY, JSON.stringify(recents));
  } catch {
    // Storage full or blocked: recents are a convenience, so skip.
  }
};

/** Visits, discounted by days since the last one. */
const score = (r: Recent, now: number): number => r.visits / (1 + (now - r.last) / HOUR / 24);

/**
 * Recent pages, best first, at most RECENTS_LIMIT.
 * @param now Current time in ms.
 */
export const getRecents = (now: number = Date.now()): Recent[] =>
  read()
    .sort((a, b) => score(b, now) - score(a, now))
    .slice(0, RECENTS_LIMIT);

/**
 * Counts a visit to a page.
 * @param href The page path.
 * @param label Its name in the palette.
 * @param now Current time in ms.
 */
export const recordVisit = (href: string, label: string, now: number = Date.now()): void => {
  const recents = read();
  const found = recents.find((r) => r.href === href);
  const next = found
    ? recents.map((r) => (r === found ? { href, label, visits: r.visits + 1, last: now } : r))
    : [...recents, { href, label, visits: 1, last: now }];
  write(next.sort((a, b) => score(b, now) - score(a, now)).slice(0, RECENTS_LIMIT));
};

/** Forgets every recent page. */
export const clearRecents = (): void => {
  try {
    localStorage.removeItem(KEY);
  } catch {
    // Storage blocked: nothing stored to clear.
  }
};
