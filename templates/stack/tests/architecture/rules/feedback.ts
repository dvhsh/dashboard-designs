/**
 * @file feedback.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Feedback checks: the announcer holds the only polite live region (everything else calls announce), and nothing uses the browser's confirm, alert or prompt.
 * @whererun [SERVER]
 */

import { code, violation } from "./design";
import { read, stripComments, type Violation } from "./files";

/** aria-live, or a status or log role, as a string or a JSX string expression. */
const LIVE_REGION = /\baria-live=|\brole=\{?\s*["'`](?:status|log)["'`]/;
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

/** window./globalThis. confirm, alert or prompt, or a bare call with no space before "(". */
const BROWSER_DIALOG =
  /\b(?:window|globalThis)\.(confirm|alert|prompt)\s*\(|(?:^|[^\w$.])(confirm|alert|prompt)\(/gm;
/** A local binding of the name, which makes a bare call the file's own function. */
const binds = (src: string, name: string) =>
  new RegExp(`\\b(?:const|let|var|function)\\s+${name}\\b|[({,]\\s*${name}\\s*[,})=:]`).test(src);

const usesBrowserDialog = (src: string): boolean =>
  [...src.matchAll(BROWSER_DIALOG)].some(
    ([, global, bare]) => Boolean(global) || !binds(src, bare ?? ""),
  );

/**
 * No browser confirm, alert or prompt: they block the page and ignore the theme. Use undo,
 * HoldToConfirm or DangerDialog.
 * @param root Project root.
 */
export const checkBrowserDialogs = (root: string): Violation[] =>
  code(root).flatMap((file) =>
    usesBrowserDialog(stripComments(read(root, file)))
      ? [
          violation(
            "browser-dialogs",
            file,
            "browser dialog: use undo, HoldToConfirm or DangerDialog",
          ),
        ]
      : [],
  );
