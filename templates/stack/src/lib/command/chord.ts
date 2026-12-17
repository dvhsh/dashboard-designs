/**
 * @file chord.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Keyboard chords: match a key event against a shortcut's keys, format keys for display, detect Apple platforms.
 * @whererun [SHARED]
 */

type ChordEvent = Pick<KeyboardEvent, "key" | "metaKey" | "ctrlKey" | "altKey" | "shiftKey"> & {
  code?: string;
};

const MODIFIERS = ["Mod", "Alt", "Shift"];
const APPLE_SYMBOLS: Record<string, string> = { Mod: "⌘", Alt: "⌥", Shift: "⇧" };
const OTHER_NAMES: Record<string, string> = { Mod: "Ctrl", Alt: "Alt", Shift: "Shift" };

/**
 * Whether the platform is macOS or iOS, where Mod means Command.
 * @param nav The browser's navigator; absent on the server.
 */
export const isApple = (nav?: Pick<Navigator, "platform" | "userAgent">): boolean =>
  nav ? /Mac|iPhone|iPad|iPod/.test(`${nav.platform} ${nav.userAgent}`) : false;

/** A letter key has case, so Shift is part of the chord; "?" does not, so Shift is implied. */
const hasCase = (key: string): boolean => key.toLowerCase() !== key.toUpperCase();

/**
 * Whether a key event is exactly this chord: the named modifiers held, no others, and the key.
 * @param e The keydown event.
 * @param keys The shortcut's keys, modifiers first.
 * @param apple Whether Mod means Command (else Ctrl).
 */
export const matchesChord = (e: ChordEvent, keys: string[], apple: boolean): boolean => {
  const key = keys.find((k) => !MODIFIERS.includes(k));
  if (!key) return false;
  const mod = keys.includes("Mod");
  const meta = apple ? mod : false;
  const ctrl = apple ? false : mod;
  // AltGr reports as Ctrl+Alt; on some layouts it is how "?" or "/" is typed at all.
  const altGr = e.ctrlKey && e.altKey && !hasCase(key) && !mod && !keys.includes("Alt");
  const ctrlKey = altGr ? false : e.ctrlKey;
  const altKey = altGr ? false : e.altKey;
  if (e.metaKey !== meta || ctrlKey !== ctrl || altKey !== keys.includes("Alt")) return false;
  if (hasCase(key) && e.shiftKey !== keys.includes("Shift")) return false;
  if (e.key.toLowerCase() === key.toLowerCase()) return true;
  // Option on a Mac changes the typed character (Option+R is "®"); fall back to the physical key.
  return hasCase(key) && e.code === `Key${key.toUpperCase()}`;
};

/**
 * Keys for display: "⌘K" on Apple, "Ctrl K" elsewhere.
 * @param keys The shortcut's keys.
 * @param apple Whether to use Apple symbols.
 */
export const formatChord = (keys: string[], apple: boolean): string =>
  apple
    ? keys.map((k) => APPLE_SYMBOLS[k] ?? k.toUpperCase()).join("")
    : keys.map((k) => OTHER_NAMES[k] ?? k.toUpperCase()).join(" ");

/**
 * One string per chord, whatever the modifier order or key case, to find duplicates.
 * @param keys The shortcut's keys.
 */
export const normalizeChord = (keys: string[]): string =>
  keys
    .map((k) => (MODIFIERS.includes(k) ? k : k.toLowerCase()))
    .sort()
    .join("+");
