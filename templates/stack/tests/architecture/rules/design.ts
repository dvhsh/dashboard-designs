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
// The mail theme copies the light tokens for email clients; a test holds it to theme.css.
const COLOR_EXEMPT = new Set([
  THEME,
  "src/app/manifest.ts",
  "src/constants/pwa.ts",
  "src/lib/mail/theme.ts",
]);

/** A string literal's text and the code just before it (for the attribute or key it sets). */
type Literal = { text: string; before: string };

/** Index of the `}` that closes the `{` at `open`, skipping strings inside. */
const closeBrace = (code: string, open: number): number => {
  let depth = 0;
  for (let j = open; j < code.length; j++) {
    const ch = code[j];
    if (ch === '"' || ch === "'" || ch === "`") j = skipLiteral(code, j) - 1;
    else if (ch === "{") depth++;
    else if (ch === "}" && --depth === 0) return j;
  }
  return code.length;
};

/** Index just past the literal starting at `i`; template `${...}` parts are skipped whole. */
const skipLiteral = (code: string, i: number): number => {
  const quote = code[i];
  let j = i + 1;
  while (j < code.length && code[j] !== quote) {
    if (code[j] === "\\") j += 2;
    else if (quote === "`" && code[j] === "$" && code[j + 1] === "{")
      j = closeBrace(code, j + 1) + 1;
    else j++;
  }
  return j + 1;
};

/** Every string literal in code, template literals split so `${...}` strings count on their own. */
const literals = (code: string): Literal[] => {
  const out: Literal[] = [];
  let i = 0;
  while (i < code.length) {
    const ch = code[i];
    const before = code.slice(Math.max(0, i - 16), i);
    if (ch === '"' || ch === "'") {
      const end = skipLiteral(code, i);
      out.push({ text: code.slice(i + 1, end - 1), before });
      i = end;
    } else if (ch === "`") {
      let j = i + 1;
      let text = "";
      while (j < code.length && code[j] !== "`") {
        if (code[j] === "\\") {
          text += code.slice(j, j + 2);
          j += 2;
        } else if (code[j] === "$" && code[j + 1] === "{") {
          const close = closeBrace(code, j + 1);
          out.push(...literals(code.slice(j + 2, close)));
          text += " ";
          j = close + 1;
        } else {
          text += code[j];
          j++;
        }
      }
      out.push({ text, before });
      i = j + 1;
    } else i++;
  }
  return out;
};

/** String literals of a source file, with comments and JSX text (apostrophes) removed first. */
export const strings = (source: string): Literal[] => literals(stripComments(source, true));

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
export const classes = (source: string): { token: string; bare: string }[] =>
  strings(source)
    .flatMap(({ text }) => text.split(/\s+/))
    .filter(Boolean)
    .map((token) => ({ token, bare: bareClass(token) }));

export const code = (root: string): string[] => sourceFiles(root, "src", /\.tsx?$/);

export const violation = (rule: string, file: string, message: string): Violation => ({
  rule,
  path: file,
  message: `${file}: ${message}`,
});

const ARBITRARY =
  /^-?(?:p[xytrblse]?|m[xytrblse]?|gap(?:-[xy])?|space-[xy]|inset(?:-[xyse])?|top|right|bottom|left|start|end|basis|indent|border-spacing(?:-[xy])?|w|h|size|min-w|min-h|max-w|max-h|translate-[xy]|scroll-[mp][xytrblse]?|text|bg|border(?:-[xytrblse])?|ring|outline|fill|stroke|from|via|to|decoration|divide|caret|placeholder|(?:drop-|inset-|text-)?shadow|rounded(?:-[a-z]+)?|font|leading|tracking)-[[(]/;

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

/** `href="#add"`, `id: "#feed"`: in-page anchors, not colours. */
const ANCHOR = /\b(?:href|id|to|htmlFor|hash)\s*[=:]\s*\{?\s*$/;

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
      const haystack = file.endsWith(".css")
        ? [text]
        : strings(text)
            .filter(({ before }) => !ANCHOR.test(before))
            .map((l) => l.text);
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
  /^-?(?:p[xytrblse]?|m[xytrblse]?|gap(?:-[xy])?|space-[xy]|inset(?:-[xyse])?|top|right|bottom|left|start|end|basis|indent|border-spacing(?:-[xy])?|w|h|size|min-w|min-h|max-w|max-h|translate-[xy]|scroll-[mp][xytrblse]?)-(\d+(?:\.\d+)?)$/;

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

const SHADOW = /^(drop-|inset-|text-)?shadow(?:-(.+))?$/;
const ELEVATION = new Set(["1", "2", "3", "none"]);
/** `shadow-accent/20` sets the shadow's colour from a role, not its depth. */
const SHADOW_COLOR =
  /^(?:dominant|secondary|accent|danger|warning|success|border|muted-fg|transparent|current|black|white)(?:-fg)?(?:\/\d+)?$/;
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
        const value = shadow?.[2] ?? "";
        // Bracket values belong to arbitrary-values; elevation and colour tokens are fine.
        const allowed = shadow?.[1]
          ? value === "none"
          : ELEVATION.has(value) || SHADOW_COLOR.test(value);
        if (shadow && !/^[[(]/.test(value) && !allowed)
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

/** The expression inside `fallback={...}`, braces balanced; empty when there is none. */
const fallbackOf = (attrs: string): string => {
  const at = attrs.search(/\bfallback=\{/);
  if (at === -1) return "";
  const open = attrs.indexOf("{", at);
  return attrs.slice(open + 1, closeBrace(attrs, open));
};

/**
 * Every Suspense boundary falls back to a skeleton; spinners only in button components and
 * `src/components/ui/`. A layout may write `fallback={null}` for an app-wide island that draws
 * nothing until used (the route bar, the closed command palette).
 * @param root Project root.
 */
export const checkSkeletons = (root: string): Violation[] =>
  sourceFiles(root, "src", /\.tsx$/).flatMap((file) => {
    const source = stripComments(read(root, file));
    const fallbacks = suspenseTags(source)
      .filter((attrs) => !/skeleton/i.test(fallbackOf(attrs)))
      .filter((attrs) => !(fallbackOf(attrs).trim() === "null" && file.endsWith("/layout.tsx")))
      .map(() => violation("skeletons", file, "<Suspense> needs fallback={<...Skeleton />}"));
    if (file.startsWith(UI) || /button/i.test(path.posix.basename(file))) return fallbacks;
    const spin = classes(source).some(({ bare }) => bare === "animate-spin")
      ? [violation("skeletons", file, "animate-spin outside a button component: show a skeleton")]
      : [];
    const named = /spinner/i.test(path.posix.basename(file))
      ? [violation("skeletons", file, "spinner component: content loads behind skeletons")]
      : [];
    return [...fallbacks, ...spin, ...named];
  });
