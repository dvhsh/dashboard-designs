/**
 * @file design.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Design token checks: every value comes from src/app/theme.css. No arbitrary values,
 *   no raw colours, spacing on the golden-ratio scale, elevation shadows only, skeleton loaders.
 * @whererun [SERVER]
 */

import path from "node:path";
import { read, sourceFiles, stripComments, type Violation } from "./files";

const UI = "src/components/ui/";
const SHARED = "src/components/shared/";
const THEME = "src/app/theme.css";
// The web manifest needs literal colours; they live with the PWA constants.
const COLOR_EXEMPT = new Set([THEME, "src/app/manifest.ts", "src/constants/pwa.ts"]);

/** Contents of every string literal in a source file (quotes and template literals). */
const strings = (source: string): string[] =>
  [...stripComments(source).matchAll(/(["'`])((?:\\.|(?!\1)[^\\])*)\1/g)].map(
    (m) => m[2] as string,
  );

/**
 * A class token without variants (`md:`, `hover:`) or the important flag (`!p-4`, `p-4!`).
 * @param token One whitespace-separated class.
 */
export const bareClass = (token: string): string => {
  let depth = 0;
  let cut = 0;
  for (const [i, ch] of [...token].entries()) {
    if (ch === "[" || ch === "(") depth++;
    else if (ch === "]" || ch === ")") depth--;
    else if (ch === ":" && depth === 0) cut = i + 1;
  }
  return token.slice(cut).replace(/^!|!$/g, "");
};

/** Every class-like token in a file's string literals, with its bare form. */
const classes = (source: string): { token: string; bare: string }[] =>
  strings(source)
    .flatMap((s) => s.split(/\s+/))
    .filter(Boolean)
    .map((token) => ({ token, bare: bareClass(token) }));

const code = (root: string): string[] => sourceFiles(root, "src", /\.tsx?$/);

const violation = (rule: string, file: string, message: string): Violation => ({
  rule,
  path: file,
  message: `${file}: ${message}`,
});

const ARBITRARY =
  /^-?(?:p[xytrblse]?|m[xytrblse]?|gap(?:-[xy])?|space-[xy]|inset(?:-[xy])?|top|right|bottom|left|w|h|size|min-w|min-h|max-w|max-h|translate-[xy]|scroll-[mp][xytrblse]?|text|bg|border(?:-[xytrblse])?|ring|outline|fill|stroke|from|via|to|decoration|divide|caret|placeholder|shadow|rounded(?:-[a-z]+)?|font|leading|tracking)-[[(]/;

/**
 * No arbitrary values (`p-[3px]`, `bg-[#fff]`, `text-(--x)`) on spacing, colour, radius, shadow
 * or type utilities. `src/components/ui/` is exempt (shadcn primitives).
 * @param root Project root.
 */
export const checkArbitraryValues = (root: string): Violation[] =>
  code(root)
    .filter((f) => !f.startsWith(UI))
    .flatMap((file) =>
      classes(read(root, file))
        .filter(({ bare }) => ARBITRARY.test(bare))
        .map(({ token }) =>
          violation("arbitrary-values", file, `"${token}" bypasses the tokens in ${THEME}`),
        ),
    );

const COLOR =
  /(?:^|[\s(,:=])(#(?:[0-9a-f]{8}|[0-9a-f]{6}|[0-9a-f]{3,4})\b|(?:rgba?|hsla?|oklch|oklab|color-mix)\()/gi;

/**
 * Colours live only in `src/app/theme.css` (and the web manifest, which needs literals).
 * @param root Project root.
 */
export const checkRawColors = (root: string): Violation[] =>
  sourceFiles(root, "src", /\.(tsx?|css)$/)
    .filter((f) => !COLOR_EXEMPT.has(f))
    .flatMap((file) => {
      const text = read(root, file);
      const haystack = file.endsWith(".css") ? [text] : strings(text);
      return haystack.flatMap((s) =>
        [...s.matchAll(COLOR)].map((m) =>
          violation(
            "raw-colors",
            file,
            `raw colour "${(m[1] as string).trim()}": use a role from ${THEME}`,
          ),
        ),
      );
    });

const SPACING =
  /^-?(?:p[xytrblse]?|m[xytrblse]?|gap(?:-[xy])?|space-[xy]|inset(?:-[xy])?|top|right|bottom|left|w|h|size|min-w|min-h|max-h|translate-[xy]|scroll-[mp][xytrblse]?)-(\d+(?:\.\d+)?)$/;

/**
 * Spacing steps are `0`, `px` and `1`–`8` (4, 8, 12, 16, 28, 44, 72, 116 px).
 * @param root Project root.
 */
export const checkSpacingScale = (root: string): Violation[] =>
  code(root)
    .filter((f) => !f.startsWith(UI))
    .flatMap((file) =>
      classes(read(root, file))
        .filter(({ bare }) => {
          const step = SPACING.exec(bare)?.[1];
          return step !== undefined && !/^[0-8]$/.test(step);
        })
        .map(({ token }) =>
          violation("spacing-scale", file, `"${token}" is off the spacing scale (0, px, 1-8)`),
        ),
    );

const SHADOW = /^shadow(?:-(.+))?$/;
const ELEVATION = new Set(["1", "2", "3", "none"]);
const ROUNDED = /^rounded(?:-.+)?$/;
const FREE_RADIUS = new Set(["rounded-none", "rounded-full"]);

/**
 * Shadows are elevation tokens (`shadow-1`–`shadow-3`, `shadow-none`). Radius classes live in
 * `ui/` and `shared/` components; elsewhere corners come from those surfaces or `concentric`.
 * @param root Project root.
 */
export const checkShadows = (root: string): Violation[] =>
  code(root)
    .filter((f) => !f.startsWith(UI))
    .flatMap((file) =>
      classes(read(root, file)).flatMap(({ token, bare }): Violation[] => {
        const shadow = SHADOW.exec(bare);
        if (shadow && !ELEVATION.has(shadow[1] ?? ""))
          return [violation("shadows", file, `"${token}": use shadow-1, shadow-2 or shadow-3`)];
        if (ROUNDED.test(bare) && !FREE_RADIUS.has(bare) && !file.startsWith(SHARED))
          return [
            violation(
              "shadows",
              file,
              `"${token}": radius comes from a shared surface or concentric`,
            ),
          ];
        return [];
      }),
    );

/** Attribute text of each `<Suspense ...>` opening tag, braces respected. */
const suspenseTags = (source: string): string[] =>
  [...source.matchAll(/<Suspense\b/g)].map((m) => {
    let depth = 0;
    let i = (m.index as number) + m[0].length;
    for (; i < source.length; i++) {
      const ch = source[i];
      if (ch === "{") depth++;
      else if (ch === "}") depth--;
      else if (ch === ">" && depth === 0) break;
    }
    return source.slice((m.index as number) + m[0].length, i);
  });

/**
 * Every Suspense boundary falls back to a skeleton; spinners only inside `src/components/ui/`.
 * @param root Project root.
 */
export const checkSkeletons = (root: string): Violation[] =>
  sourceFiles(root, "src", /\.tsx$/).flatMap((file) => {
    const source = stripComments(read(root, file));
    const fallbacks = suspenseTags(source)
      .filter((attrs) => !/fallback=\{[\s\S]*skeleton/i.test(attrs))
      .map(() => violation("skeletons", file, "<Suspense> needs fallback={<...Skeleton />}"));
    if (file.startsWith(UI)) return fallbacks;
    const spin = classes(source).some(({ bare }) => bare === "animate-spin")
      ? [violation("skeletons", file, "animate-spin outside a button: show a skeleton")]
      : [];
    const named = /spinner/i.test(path.posix.basename(file))
      ? [violation("skeletons", file, "spinner component: content loads behind skeletons")]
      : [];
    return [...fallbacks, ...spin, ...named];
  });
