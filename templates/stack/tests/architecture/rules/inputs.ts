/**
 * @file inputs.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Rule: React Aria is imported only by the input wrappers in src/components/shared/inputs.
 * @whererun [SERVER]
 */

import { code, violation } from "./design";
import { read, stripComments, type Violation } from "./files";

const ARIA = /(?:from\s*|import\s*\(?\s*)["']react-aria-components(?:\/[\w-]+)*["']/;

/**
 * Only `src/components/shared/inputs/` imports react-aria-components, so styling and the field shell stay
 * in one place.
 * @param root Project root.
 */
export const checkAriaImports = (root: string): Violation[] =>
  code(root).flatMap((file) =>
    !file.startsWith("src/components/shared/inputs/") && ARIA.test(stripComments(read(root, file)))
      ? [
          violation(
            "aria-imports",
            file,
            "react-aria-components outside src/components/shared/inputs: use the wrappers",
          ),
        ]
      : [],
  );
