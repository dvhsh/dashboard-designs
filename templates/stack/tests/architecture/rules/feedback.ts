/**
 * @file feedback.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Feedback checks: the announcer holds the only polite live region (everything else calls announce), and nothing uses the browser's confirm, alert or prompt.
 * @whererun [SERVER]
 */

import { code, violation } from "./design";
import { read, stripComments, type Violation } from "./files";

const LIVE_REGION = /\baria-live=|\brole=["']status["']/;
const ANNOUNCER = "src/components/shared/announcer-region.tsx";

/**
 * Polite live regions only in AnnouncerRegion: two regions announcing at once talk over each other.
 * A visible `role="alert"` error line stays allowed.
 * @param root Project root.
 */
export const checkLiveRegions = (root: string): Violation[] =>
  code(root)
    .filter((file) => file !== ANNOUNCER)
    .flatMap((file) =>
      LIVE_REGION.test(stripComments(read(root, file)))
        ? [violation("live-regions", file, "live region outside the announcer: call announce()")]
        : [],
    );

/** A bare or window./globalThis. confirm, alert or prompt call; not a method on another object. */
const BROWSER_DIALOG = /(?:^|[^\w$.]|\b(?:window|globalThis)\.)(?:confirm|alert|prompt)\s*\(/m;

/**
 * No browser confirm, alert or prompt: they block the page and ignore the theme. Use undo,
 * HoldToConfirm or DangerDialog.
 * @param root Project root.
 */
export const checkBrowserDialogs = (root: string): Violation[] =>
  code(root).flatMap((file) =>
    BROWSER_DIALOG.test(stripComments(read(root, file)))
      ? [
          violation(
            "browser-dialogs",
            file,
            "browser dialog: use undo, HoldToConfirm or DangerDialog",
          ),
        ]
      : [],
  );
