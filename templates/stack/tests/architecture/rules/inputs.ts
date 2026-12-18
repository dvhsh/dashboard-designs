/**
 * @file inputs.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Rule: React Aria is imported only by the input wrappers in src/components/ui.
 * @whererun [SERVER]
 */

import { code, violation } from "./design";
import { read, stripComments, type Violation } from "./files";

const ARIA = /(?:from\s*|import\s*\(?\s*)["']react-aria-components(?:\/[\w-]+)*["']/;

/**
 * Only `src/components/ui/` imports react-aria-components, so styling and the field shell stay
 * in one place.
 * @param root Project root.
 */
export const checkAriaImports = (root: string): Violation[] =>
  code(root).flatMap((file) =>
    !file.startsWith("src/components/ui/") && ARIA.test(stripComments(read(root, file)))
      ? [
          violation(
            "aria-imports",
            file,
            "react-aria-components outside src/components/ui: use the wrappers",
          ),
        ]
      : [],
  );
