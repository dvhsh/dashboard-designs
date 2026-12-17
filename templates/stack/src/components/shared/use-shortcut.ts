/**
 * @file use-shortcut.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description useShortcut(id, handler): binds one SHORTCUTS entry to a document keydown listener,
 *   the only global key listener the app may add. It stays quiet while a modal other than the
 *   command palette is open (the modal keeps its focus trap and Escape), ignores text fields
 *   unless the chord has Mod or Alt (a chord cannot be typed text), and never fires during IME
 *   composition.
 * @whererun [CLIENT]
 */

"use client";

import { useEffect, useRef } from "react";
import { SHORTCUTS, type Shortcut } from "@/constants/shortcuts";
import { isApple, matchesChord } from "@/lib/command/chord";

/** Marks the command palette's dialog so the open-modal check can tell it apart. */
export const PALETTE_ATTR = "data-command-palette";

const OPEN_MODAL =
  '[role="dialog"][data-state="open"], [role="alertdialog"][data-state="open"], [aria-modal="true"], dialog[open]';
/** Radix wraps non-modal popovers (also role="dialog") in this; they do not block shortcuts. */
const POPPER_WRAPPER = "[data-radix-popper-content-wrapper]";
const CHORD_MODIFIERS = ["Mod", "Alt"];

/** Inputs that take typed text; checkboxes, radios and buttons do not. */
const TEXT_INPUTS = new Set([
  "text",
  "search",
  "email",
  "url",
  "tel",
  "password",
  "number",
  "date",
  "datetime-local",
  "month",
  "time",
  "week",
]);

const isEditable = (target: EventTarget | null): boolean =>
  target instanceof HTMLElement &&
  ((target instanceof HTMLInputElement && TEXT_INPUTS.has(target.type)) ||
    target instanceof HTMLTextAreaElement ||
    target instanceof HTMLSelectElement ||
    target.isContentEditable ||
    target.closest('[contenteditable]:not([contenteditable="false"])') !== null);

/**
 * Whether a shortcut may fire for this event, given open modals and the event's target.
 * @param shortcut The registry entry.
 * @param e The keydown event.
 */
export const shortcutAllowed = (shortcut: Shortcut, e: KeyboardEvent): boolean => {
  if (e.isComposing) return false;
  if (isEditable(e.target) && !shortcut.keys.some((k) => CHORD_MODIFIERS.includes(k))) return false;
  const modals = [...document.querySelectorAll(OPEN_MODAL)].filter(
    (m) => !m.closest(POPPER_WRAPPER),
  );
  // The palette marks its dialog or an element inside it (cmdk renders the dialog for us).
  const isPalette = (m: Element) =>
    m.hasAttribute(PALETTE_ATTR) || m.querySelector(`[${PALETTE_ATTR}]`) !== null;
  if (shortcut.scope === "palette") return modals.some(isPalette);
  return modals.every(isPalette);
};

/**
 * Runs `handler` when the registered shortcut `id` is pressed; the key's default is prevented.
 * @param id A SHORTCUTS id; an unknown id throws, `undefined` binds nothing (for optional shortcuts).
 * @param handler Called with the keydown event.
 */
export const useShortcut = (id: string | undefined, handler: (e: KeyboardEvent) => void): void => {
  const shortcut = id === undefined ? undefined : SHORTCUTS.find((s) => s.id === id);
  if (id !== undefined && !shortcut) throw new Error(`Unknown shortcut "${id}"`);
  const handlerRef = useRef(handler);
  useEffect(() => {
    handlerRef.current = handler;
  });

  useEffect(() => {
    if (!shortcut) return;
    const apple = isApple(navigator);
    const onKey = (e: KeyboardEvent): void => {
      if (!matchesChord(e, shortcut.keys, apple) || !shortcutAllowed(shortcut, e)) return;
      e.preventDefault();
      handlerRef.current(e);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [shortcut]);
};
