/**
 * @file motion-expressive.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The expressive fence: components from src/components/shared/motion/expressive/
 *   never sit in data views, charts, records, tables or forms, and a page uses at most one.
 *   Each file is checked on its own.
 * @whererun [SERVER]
 */

import { code, violation } from "./design";
import { read, stripComments, type Violation } from "./files";

/** Any import, re-export or dynamic import() of a file under motion/expressive/, alias or relative. */
const EXPRESSIVE = /(?:from\s*|import\s*\(\s*)["'][^"']*motion\/expressive\/([\w-]+)["']/g;
const FENCED_DIRS = [
  "src/components/data-views/",
  "src/components/charts/",
  "src/components/records/",
];
const FENCED_IMPORT = /from\s*["']@\/components\/ui\/(?:table|input|select|checkbox)["']/;
const FENCED_TAG = /<(?:form|table)[\s>/]/;

/**
 * Expressive motion stays out of data, tables and forms, and a page imports at most one
 * expressive component.
 * @param root Project root.
 */
export const checkExpressiveFence = (root: string): Violation[] =>
  code(root).flatMap((file) => {
    const source = stripComments(read(root, file));
    const used = new Set([...source.matchAll(EXPRESSIVE)].map((m) => m[1]));
    if (used.size === 0) return [];
    if (
      FENCED_DIRS.some((dir) => file.startsWith(dir)) ||
      FENCED_IMPORT.test(source) ||
      FENCED_TAG.test(source)
    )
      return [
        violation(
          "motion-expressive",
          file,
          "expressive motion in a data view, table or form: use a strict shared/motion component",
        ),
      ];
    if (file.endsWith("/page.tsx") && used.size > 1)
      return [
        violation(
          "motion-expressive",
          file,
          `${used.size} expressive components on one page (${[...used].join(", ")}): keep one`,
        ),
      ];
    return [];
  });
