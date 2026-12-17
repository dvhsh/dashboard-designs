/**
 * @file announce.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The one screen-reader announcer: writes into the hidden regions AnnouncerRegion mounts. Polite by default, assertive for errors.
 * @whererun [CLIENT]
 */

import { ANNOUNCE_DELAY_MS } from "@/constants/feedback";

/** Id of the polite `role="status"` region. */
export const ANNOUNCER_REGION_ID = "announcer-region";

/** Id of the assertive `role="alert"` region. */
export const ANNOUNCER_ALERT_ID = "announcer-alert";

/** Options for announce. */
export type AnnounceOptions = {
  /** Milliseconds before writing; ANNOUNCE_DELAY_MS by default. */
  delayMs?: number;
  /** Empty the region this long after writing. */
  clearAfterMs?: number;
  /** Interrupt: write to the alert region. For errors only. */
  assertive?: boolean;
};

const last = new WeakMap<HTMLElement, string>();
/** Messages waiting for their region's next write, so two inside one delay are both read. */
const queued = new WeakMap<
  HTMLElement,
  { messages: string[]; timer: ReturnType<typeof setTimeout> }
>();

const flush = (region: HTMLElement): string => {
  const batch = queued.get(region);
  queued.delete(region);
  const message = batch?.messages.join(" ") ?? "";
  // A repeat of the last text gets a trailing space, so the region changes and is read again.
  const text = last.get(region) === message ? `${message} ` : message;
  last.set(region, text);
  region.textContent = text;
  return text;
};

/**
 * Announce `message` to screen readers. Messages inside one delay are read together.
 * @returns clear: drops the message if not yet written, or empties the region if it still shows it.
 */
export const announce = (message: string, options: AnnounceOptions = {}): (() => void) => {
  if (typeof document === "undefined") return () => {};
  const region = document.getElementById(
    options.assertive ? ANNOUNCER_ALERT_ID : ANNOUNCER_REGION_ID,
  );
  if (!region) return () => {};
  let written: string | undefined;
  let autoClear: ReturnType<typeof setTimeout> | undefined;
  const clearOwn = () => {
    if (written !== undefined && region.textContent === written) region.textContent = "";
  };
  const batch = queued.get(region);
  if (batch) batch.messages.push(message);
  else
    queued.set(region, {
      messages: [message],
      timer: setTimeout(() => flush(region), options.delayMs ?? ANNOUNCE_DELAY_MS),
    });
  const mine = queued.get(region);
  // Learn the written text when the shared timer fires.
  const watch = setTimeout(() => {
    written = region.textContent ?? "";
    if (options.clearAfterMs !== undefined) autoClear = setTimeout(clearOwn, options.clearAfterMs);
  }, options.delayMs ?? ANNOUNCE_DELAY_MS);
  return () => {
    clearTimeout(autoClear);
    if (mine && queued.get(region) === mine) {
      clearTimeout(watch);
      mine.messages = mine.messages.filter((m) => m !== message);
      if (mine.messages.length === 0) {
        clearTimeout(mine.timer);
        queued.delete(region);
      }
      return;
    }
    clearTimeout(watch);
    clearOwn();
  };
};
