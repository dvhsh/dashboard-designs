/**
 * @file mobile.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Mobile checks: heights use small or dynamic viewport units (svh, dvh), and nothing is shown only on hover.
 * @whererun [SERVER]
 */

import { classValues } from "./a11y";
import { code, violation } from "./design";
import { read, stripComments, type Violation } from "./files";

/** Static viewport heights: Tailwind `*-screen` heights and a raw `100vh`. */
const STATIC_VIEWPORT = /(?:^|[\s"'`])(?:min-|max-)?h-screen\b|\b100vh\b/;

/**
 * Heights fit the visible viewport: `100vh` and `h-screen` are taller than it while a phone's
 * browser bars show. Page frames use `svh` (stable as the bars move); overlays pinned to the
 * visible area use `dvh`.
 * @param root Project root.
 */
export const checkViewportUnits = (root: string): Violation[] =>
  code(root).flatMap((file) =>
    STATIC_VIEWPORT.test(stripComments(read(root, file)))
      ? [
          violation(
            "viewport-units",
            file,
            "static viewport height: use svh for a page frame, dvh for an overlay",
          ),
        ]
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

/** A class list that pins an element to the bottom of the viewport: `fixed` plus `bottom-<n>`. */
const FIXED = /(?:^|[\s"'`])fixed(?=[\s"'`]|$)/;
const BOTTOM = /(?:^|[\s"'`:])bottom-\d/;

/**
 * Fixed bottom overlays (toasts, toolbars, banners) clear the phone tab bar: their class list
 * carries `above-bottom-bar`, which lifts them by `--bottom-bar-h`. The tab bar itself is exempt.
 * @param root Project root.
 */
export const checkBottomBar = (root: string): Violation[] =>
  code(root)
    .filter((file) => !file.endsWith("tab-bar.tsx"))
    .filter((file) =>
      classValues(stripComments(read(root, file))).some(
        (value) => FIXED.test(value) && BOTTOM.test(value) && !value.includes("above-bottom-bar"),
      ),
    )
    .map((file) =>
      violation(
        "bottom-bar",
        file,
        "fixed bottom overlay: add above-bottom-bar so it clears the tab bar",
      ),
    );
