/**
 * @file mobile.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Mobile checks: heights use dynamic viewport units (dvh), and nothing is shown only on hover.
 * @whererun [SERVER]
 */

import { code, violation } from "./design";
import { read, stripComments, type Violation } from "./files";

/** Static viewport heights: Tailwind `*-screen` heights and a raw `100vh`. */
const STATIC_VIEWPORT = /(?:^|[\s"'`])(?:min-|max-)?h-screen\b|\b100vh\b/;

/**
 * Heights follow the visible viewport: `100vh` and `h-screen` jump when a phone's browser bars
 * show or hide. Use `h-dvh`, `min-h-dvh`, `max-h-dvh` or `100dvh`.
 * @param root Project root.
 */
export const checkViewportUnits = (root: string): Violation[] =>
  code(root).flatMap((file) =>
    STATIC_VIEWPORT.test(stripComments(read(root, file)))
      ? [violation("viewport-units", file, "static viewport height: use dvh (h-dvh, min-h-dvh)")]
      : [],
  );

/** A class list that reveals on group hover, and the focus variant that must go with it. */
const HOVER_REVEAL = /group-hover:(opacity-100|visible)\b/;
const FOCUS_REVEAL = /focus(?:-within|-visible)?:(opacity-100|visible)\b/;

/**
 * Nothing appears only under a pointer: touch has no hover and keyboards need focus. A
 * `group-hover:` reveal needs a `focus`, `focus-visible` or `focus-within` twin on the same line.
 * @param root Project root.
 */
export const checkHoverOnly = (root: string): Violation[] =>
  code(root).flatMap((file) =>
    stripComments(read(root, file))
      .split("\n")
      .some((line) => HOVER_REVEAL.test(line) && !FOCUS_REVEAL.test(line))
      ? [
          violation(
            "hover-only",
            file,
            "shown only on hover: add a focus-within or focus-visible twin",
          ),
        ]
      : [],
  );
