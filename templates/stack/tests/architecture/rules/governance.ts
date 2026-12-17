/**
 * @file governance.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Copy and route governance: no em or en dash as punctuation in visible text, and
 *   every page reachable from the nav or a named parent link.
 * @whererun [SERVER]
 */

import { violation } from "./design";
import { read, sourceFiles, stripComments, type Violation } from "./files";

/** A lone dash used as an empty-cell placeholder, as a string or as JSX text. */
const PLACEHOLDER = /(["'`])[–—]\1|>\s*[–—]\s*</g;

/**
 * Em or en dash in a string literal or JSX text under src/app and src/components (comments
 * stripped). A lone dash placeholder passes.
 * @param root Project root.
 */
export const checkNoDashes = (root: string): Violation[] =>
  [
    ...sourceFiles(root, "src/app", /\.tsx$/),
    ...sourceFiles(root, "src/components", /\.tsx$/),
  ].flatMap((file) => {
    const text = stripComments(read(root, file));
    const masked = text.replace(PLACEHOLDER, (m) => " ".repeat(m.length));
    return [...masked.matchAll(/[–—]/g)].map((m) =>
      violation(
        "no-dashes",
        file,
        `${file}:${text.slice(0, m.index).split("\n").length} uses a dash as punctuation: use a comma, colon or parentheses`,
      ),
    );
  });
