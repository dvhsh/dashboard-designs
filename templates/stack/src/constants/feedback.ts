/**
 * @file feedback.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Feedback limits: how long toasts stay, how many show at once, how long announcements wait.
 * @whererun [SHARED]
 */

import { UNDO_TIMEOUT_MS } from "@/constants/motion";

/** Milliseconds a non-error toast stays; equal to the undo window. Error toasts stay until dismissed. */
export const TOAST_DURATION_MS = UNDO_TIMEOUT_MS;

/** Most toasts visible at once; past it the oldest non-error toast closes. */
export const TOAST_LIMIT = 3;

/** Milliseconds before an announcement is written, so screen readers see the region change. */
export const ANNOUNCE_DELAY_MS = 100;
