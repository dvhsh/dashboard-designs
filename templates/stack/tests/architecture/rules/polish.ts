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
import { read, sourceFiles, stripComments, type Violation } from "./files";

/** Weights under 400 that turn small text into hairlines on low-density screens. */
const THIN = /(?:^|[\s"'`:])font-(?:thin|extralight|light)\b/;

/** The same weights in a stylesheet. */
const THIN_CSS = /font-weight\s*:\s*(?:100|200|300|lighter)\b/;

/**
 * No thin text: `font-thin`, `font-extralight` and `font-light` in any string in `src/`, and
 * `font-weight` 100 to 300 in a stylesheet, fail. Use `font-normal` or heavier.
 * @param root Project root.
 */
export const checkThinText = (root: string): Violation[] =>
  [
    ...code(root).filter((file) => THIN.test(stripComments(read(root, file)))),
    ...sourceFiles(root, "src", /\.css$/).filter((file) => THIN_CSS.test(read(root, file))),
  ].map((file) => violation("thin-text", file, "thin text weight: use font-normal or heavier"));

/** Files Next turns into the `og:image` for every route below `src/app`. */
const PREVIEW = ["tsx", "ts", "jsx", "js", "png", "jpg", "jpeg", "gif"].map(
  (ext) => `src/app/opengraph-image.${ext}`,
);

/**
 * A shared link shows a preview: `src/app/opengraph-image.tsx` (or a static image) exists.
 * @param root Project root.
 */
export const checkPreviewImage = (root: string): Violation[] =>
  PREVIEW.some((file) => existsSync(path.join(root, file)))
    ? []
    : [violation("preview-image", "src/app", "no link preview: add src/app/opengraph-image.tsx")];

const NO_OUTLINE = /(?:^|[\s"'`])outline-(?:none|hidden)\b/;
/** A focus variant that draws something: a ring, a visible outline, a border or a shadow. */
const FOCUS_STYLE =
  /(?:^|[\s"'`])(?:focus|focus-visible):(?:ring\b|ring-|outline-(?!none\b|hidden\b)|outline(?=[\s"'`])|border\b|border-|shadow-)/;
/** Lines either side searched for the replacement: Biome puts each `cn()` argument on its own line. */
const WINDOW = 4;

/**
 * `outline-none` or `outline-hidden` removes the focus ring; the class list (the same line or
 * the few around it) must give a `focus:` or `focus-visible:` ring, outline, border or shadow.
 * @param root Project root.
 */
export const checkFocusRing = (root: string): Violation[] =>
  code(root).flatMap((file) => {
    const lines = stripComments(read(root, file)).split("\n");
    return lines.some(
      (line, i) =>
        NO_OUTLINE.test(line) &&
        !FOCUS_STYLE.test(lines.slice(Math.max(0, i - WINDOW), i + WINDOW + 1).join("\n")),
    )
      ? [
          violation(
            "focus-ring",
            file,
            "outline-none with no focus-visible ring, outline or border",
          ),
        ]
      : [];
  });
