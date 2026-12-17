/**
 * @file polish.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Polish checks: no thin text weights, a link preview image, and no focus ring removed without a replacement.
 * @whererun [SERVER]
 */

import { existsSync } from "node:fs";
import path from "node:path";
import { code, violation } from "./design";
import { read, stripComments, type Violation } from "./files";

/** Weights under 400 that turn small text into hairlines on low-density screens. */
const THIN = /(?:^|[\s"'`:])font-(?:thin|extralight|light)\b/;

/**
 * No thin text: `font-thin`, `font-extralight` and `font-light` fail. Use `font-normal` or heavier.
 * @param root Project root.
 */
export const checkThinText = (root: string): Violation[] =>
  code(root).flatMap((file) =>
    THIN.test(stripComments(read(root, file)))
      ? [violation("thin-text", file, "thin text weight: use font-normal or heavier")]
      : [],
  );

/** Files Next turns into the `og:image` for every route below `src/app`. */
const PREVIEW = ["tsx", "ts", "png", "jpg"].map((ext) => `src/app/opengraph-image.${ext}`);

/**
 * A shared link shows a preview: `src/app/opengraph-image.tsx` (or a static image) exists.
 * @param root Project root.
 */
export const checkPreviewImage = (root: string): Violation[] =>
  PREVIEW.some((file) => existsSync(path.join(root, file)))
    ? []
    : [violation("preview-image", "src/app", "no link preview: add src/app/opengraph-image.tsx")];

const NO_OUTLINE = /(?:^|[\s"'`])outline-none\b/;
const FOCUS_STYLE = /(?:^|[\s"'`])(?:focus|focus-visible|focus-within):\S+/;

/**
 * `outline-none` removes the focus ring; the same line must give a `focus:` or
 * `focus-visible:` replacement (a ring, outline or border).
 * @param root Project root.
 */
export const checkFocusRing = (root: string): Violation[] =>
  code(root).flatMap((file) =>
    stripComments(read(root, file))
      .split("\n")
      .some((line) => NO_OUTLINE.test(line) && !FOCUS_STYLE.test(line))
      ? [violation("focus-ring", file, "outline-none with no focus-visible replacement")]
      : [],
  );
