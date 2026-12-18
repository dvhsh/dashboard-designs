/**
 * @file data-views.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Data-view checks: a non-string column header names a label for the phone layout,
 *   table markup lives only in the table primitives, and list state reaches the URL only through
 *   useUrlParams.
 * @whererun [SERVER]
 */

import { code, violation } from "./design";
import { read, stripComments, type Violation } from "./files";

/** A `header:` whose value is JSX or a call, so not a string at runtime. */
/** JSX or a call; a translator call (`t("title")`) returns a string and does not count. */
const NON_STRING_HEADER = /\bheader:\s*(?:<|(?!t\()[A-Za-z_$][\w$.]*\()/;
const LABEL = /\blabel:\s*["'`][^"'`]+["'`]/;
/** Lines around a header searched for its label: the column object, roughly. */
const LABEL_WINDOW = 4;

/**
 * Every column whose header is JSX or a call has a `label` nearby, so stacked phone rows never
 * show a value without its caption.
 * @param root Project root.
 */
export const checkTableLabels = (root: string): Violation[] =>
  code(root).flatMap((file) => {
    const lines = stripComments(read(root, file)).split("\n");
    return lines.flatMap((line, i) => {
      if (!NON_STRING_HEADER.test(line)) return [];
      const around = lines.slice(Math.max(0, i - LABEL_WINDOW), i + LABEL_WINDOW + 1).join("\n");
      return LABEL.test(around)
        ? []
        : [violation("table-labels", file, `line ${i + 1}: a non-string header needs a label`)];
    });
  });

const TABLE_TAG = /<(?:table|thead|tbody|tfoot|tr|th|td|caption)[\s/>]/;
const TABLE_ALLOWED = (file: string) =>
  file.startsWith("src/components/ui/") || file === "src/components/shared/virtual-table-body.tsx";

/**
 * Table markup only in src/components/ui/ and the virtual body; pages use DataTable.
 * @param root Project root.
 */
export const checkRawTables = (root: string): Violation[] =>
  code(root)
    .filter((file) => !TABLE_ALLOWED(file))
    .flatMap((file) =>
      TABLE_TAG.test(stripComments(read(root, file)))
        ? [violation("raw-tables", file, "table markup outside ui/: use DataTable")]
        : [],
    );

const HAND_BUILT = /\brouter\.(?:push|replace)\(\s*(?:`[^`]*\?|["'][^"']*\?)/;
const NAVIGATES = /\brouter\.(?:push|replace)\(/;
const URL_ALLOWED = (file: string) =>
  file === "src/components/shared/use-url-params.ts" || file.startsWith("src/lib/data-views/");

/**
 * Query strings reach the router only through useUrlParams (or pageHref), so unrelated keys survive
 * and page params reset in one place.
 * @param root Project root.
 */
export const checkUrlWrites = (root: string): Violation[] =>
  code(root)
    .filter((file) => !URL_ALLOWED(file))
    .flatMap((file) => {
      const src = stripComments(read(root, file));
      const bad =
        HAND_BUILT.test(src) || (src.includes("new URLSearchParams(") && NAVIGATES.test(src));
      return bad
        ? [violation("url-writes", file, "hand-built query string: use useUrlParams")]
        : [];
    });
