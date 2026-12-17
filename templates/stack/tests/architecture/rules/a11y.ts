/**
 * @file a11y.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Accessibility rules the bench cannot see in a running page. focus-outline: an
 *   outline removed without a replacement. chart-alternative: a chart drawn outside ChartFigure.
 *   no-positive-tabindex. drag-alternative: a new drag site, until reviewed for a non-drag way.
 *   accessible-auth: sign-in fields that block paste or autofill. skip-walk: the keyboard walk's
 *   escape hatch outside its allowlist. docs/a11y/acr.md names these ids as proof (`rule:<id>`).
 * @whererun [SERVER]
 */

import { violation } from "./design";
import { read, sourceFiles, stripComments, type Violation } from "./files";

/** Every a11y rule id. */
export const A11Y_RULES = [
  "focus-outline",
  "chart-alternative",
  "no-positive-tabindex",
  "drag-alternative",
  "accessible-auth",
  "skip-walk",
] as const;

/** Drag sites checked for a way that needs no drag (WCAG 2.5.7), with what that way is. */
export const DRAG_REVIEWED: Record<string, string> = {
  "src/components/shared/motion/sortable-list.tsx": "Move up and Move down buttons, Alt+Arrow",
  "src/components/shared/motion/sheet-panel.tsx": "the Close button",
  "src/components/shared/motion/swipe-row.tsx": "the row's actions are buttons too",
  "src/components/shared/motion/expressive/tilt.tsx": "decorative, no action",
};

/** Files allowed `data-a11y-skip-walk`, with why the walk must not count the element. */
export const SKIP_WALK_ALLOWED: Record<string, string> = {};

const CLASS = /className=(?:"([^"]*)"|\{\s*["`]([^"`]*)["`]\s*\})/g;
const REMOVES = /(?<![\w-])(?:(?:focus|focus-visible):)?outline-none(?![\w-])/;
const REPLACES =
  /(?<![\w-])(?:focus-visible:outline-(?!none)[\w-]+|forced-colors:outline)(?![\w-]*none)/;
const CHARTS_DIR = "src/components/shared/charts/";
const BARE_CHART = /from\s*["'][^"']*(?:lazy-cartesian-chart|charts\/[\w-]+-impl)["']/;
const POSITIVE_TAB = /tab[iI]ndex=(?:\{\s*([1-9]\d*)\s*\}|"([1-9]\d*)")/;
const DRAG = /\bonDrag\w*=|\bdrag=|\bReorder\./;
const AUTH_PATH = /(?:\(auth\)\/|components\/auth\/)/;
const SECRET_FIELD = /type=["']password["']|one-time-code/;
const BLOCKS = /\bonPaste=|autoComplete=["']off["']/;
const SKIP_WALK = /data-a11y-skip-walk/;

const tsx = (root: string) => sourceFiles(root, "src", /\.tsx$/);
const source = (root: string, file: string) => stripComments(read(root, file));

/**
 * An outline removed (outline-none) with no focus-visible or forced-colors outline in the same
 * class string. A ring alone vanishes in forced colors.
 * @param root Project root.
 */
export const checkFocusOutline = (root: string): Violation[] =>
  tsx(root)
    .filter((file) =>
      [...source(root, file).matchAll(CLASS)]
        .map((m) => m[1] ?? m[2] ?? "")
        .some((cls) => REMOVES.test(cls) && !REPLACES.test(cls)),
    )
    .map((file) =>
      violation(
        "focus-outline",
        file,
        "outline-none needs forced-colors:outline or a focus-visible outline",
      ),
    );

/**
 * A chart drawn without ChartFigure: importing the lazy chart or an -impl file outside
 * shared/charts. AreaChart, BarChart and LineChart wrap ChartFigure already.
 * @param root Project root.
 */
export const checkChartAlternative = (root: string): Violation[] =>
  tsx(root)
    .filter((file) => !file.startsWith(CHARTS_DIR) && BARE_CHART.test(source(root, file)))
    .map((file) =>
      violation(
        "chart-alternative",
        file,
        "use AreaChart, BarChart or LineChart: they add the table and summary",
      ),
    );

/**
 * tabIndex above 0 reorders the page for keyboard users.
 * @param root Project root.
 */
export const checkPositiveTabindex = (root: string): Violation[] =>
  tsx(root)
    .filter((file) => POSITIVE_TAB.test(source(root, file)))
    .map((file) =>
      violation("no-positive-tabindex", file, "tabIndex above 0: use 0 and source order"),
    );

/**
 * A drag site not yet reviewed for a single-pointer alternative (WCAG 2.5.7).
 * @param root Project root.
 */
export const checkDragAlternative = (root: string): Violation[] =>
  tsx(root)
    .filter((file) => !(file in DRAG_REVIEWED) && DRAG.test(source(root, file)))
    .map((file) =>
      violation(
        "drag-alternative",
        file,
        "add a click or tap way to do the same, then list it in DRAG_REVIEWED",
      ),
    );

/**
 * Sign-in fields that block paste or autofill (WCAG 3.3.8): password managers must work.
 * @param root Project root.
 */
export const checkAccessibleAuth = (root: string): Violation[] =>
  tsx(root)
    .filter((file) => {
      const text = source(root, file);
      return (AUTH_PATH.test(file) || SECRET_FIELD.test(text)) && BLOCKS.test(text);
    })
    .map((file) =>
      violation("accessible-auth", file, "sign-in fields must allow paste and autocomplete"),
    );

/**
 * The keyboard walk's escape hatch, outside SKIP_WALK_ALLOWED.
 * @param root Project root.
 */
export const checkSkipWalk = (root: string): Violation[] =>
  tsx(root)
    .filter((file) => !(file in SKIP_WALK_ALLOWED) && SKIP_WALK.test(source(root, file)))
    .map((file) =>
      violation("skip-walk", file, "data-a11y-skip-walk needs an entry in SKIP_WALK_ALLOWED"),
    );
