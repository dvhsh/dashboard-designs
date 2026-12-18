/**
 * @file performance.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Performance checks: data loads through the query cache (no fetch in effects),
 *   inline query functions pass their AbortSignal on, images go through <Img> with `sizes` when
 *   they fill, fonts load through next/font, and no client bundle carries zod.
 * @whererun [SERVER]
 */

import fs from "node:fs";
import path from "node:path";
import { code, violation } from "./design";
import { read, sourceFiles, stripComments, type Violation } from "./files";

const UI = "src/components/ui/";

/** Code with comments removed and string contents blanked, so text never matches. */
const bare = (source: string): string =>
  stripComments(source, true).replace(/(["'`])(?:\\.|(?!\1)[^\\\n])*\1/g, '""');

const OPEN = "([{";
const CLOSE = ")]}";

/**
 * Index just past the expression starting at `from`: it ends at a `,` or a closing bracket at
 * depth 0, or at the bracket that closes the one open at `from - 1`.
 */
const expressionEnd = (text: string, from: number): number => {
  let depth = 0;
  for (let i = from; i < text.length; i++) {
    const ch = text[i] as string;
    if (OPEN.includes(ch)) depth++;
    else if (CLOSE.includes(ch)) {
      if (depth === 0) return i;
      depth--;
    } else if (ch === "," && depth === 0) return i;
  }
  return text.length;
};

/** The one place a fetch may run inside an effect: the streaming kit's hooks. */
const STREAMING = "src/lib/streaming/";

/**
 * No `fetch(` inside a `useEffect`: load data with useQuery, so it is cached, deduped, cancelled
 * and shown from cache on the next visit. Live data uses useEventStream; only the streaming kit
 * (`src/lib/streaming/`) may fetch from an effect.
 * @param root Project root.
 */
export const checkEffectFetch = (root: string): Violation[] =>
  code(root)
    .filter((file) => !file.startsWith(STREAMING))
    .flatMap((file) => {
      const text = bare(read(root, file));
      return [...text.matchAll(/\buseEffect\s*\(/g)]
        .filter((m) => {
          const start = (m.index as number) + m[0].length;
          return /\bfetch\s*\(/.test(text.slice(start, expressionEnd(text, start)));
        })
        .map(() =>
          violation(
            "effect-fetch",
            file,
            "fetch inside useEffect: load it with useQuery, or follow a stream with useEventStream",
          ),
        );
    });

/**
 * Images render through `<Img>` (next/image): sized, modern formats, lazy, blur placeholder.
 * Raw `<img>` only in `src/components/ui/`.
 * @param root Project root.
 */
export const checkRawImg = (root: string): Violation[] =>
  sourceFiles(root, "src", /\.tsx$/)
    .filter((f) => !f.startsWith(UI))
    .filter((file) => /<img[\s/>]/.test(bare(read(root, file))))
    .map((file) => violation("raw-img", file, "raw <img>: use <Img> from @/components/shared/img"));

/** True when the function reads `signal`, or forwards its whole context: `(ctx) => get(ctx)`. */
const usesSignal = (fn: string): boolean => {
  if (/\bsignal\b/.test(fn)) return true;
  const ctx = /^(?:async\s*)?\(?\s*([\w$]+)\s*\)?\s*=>/.exec(fn)?.[1];
  return ctx !== undefined && new RegExp(`[(,]\\s*${ctx}\\s*[,)]`).test(fn.slice(fn.indexOf("=>")));
};

/**
 * An inline `queryFn` passes its `signal` on, so a replaced or unmounted query cancels its
 * request. A function passed by name (a server prefetch) is not checked.
 * @param root Project root.
 */
export const checkQuerySignal = (root: string): Violation[] =>
  code(root).flatMap((file) => {
    const text = bare(read(root, file));
    return [...text.matchAll(/\bqueryFn\s*:\s*/g)]
      .map((m) => {
        const start = (m.index as number) + m[0].length;
        return text.slice(start, expressionEnd(text, start)).trim();
      })
      .filter((fn) => /^(?:async\b|\(|function\b|[\w$]+\s*=>)/.test(fn) && !usesSignal(fn))
      .map(() =>
        violation("query-signal", file, "queryFn ignores its signal: pass ({ signal }) to fetch"),
      );
  });

/** Attribute text of each `<Img ...>` tag, braces respected. */
const imgTags = (text: string): string[] =>
  [...text.matchAll(/<Img\b/g)].map((m) => {
    const start = (m.index as number) + m[0].length;
    let depth = 0;
    let i = start;
    for (; i < text.length; i++) {
      const ch = text[i];
      if (ch === "{") depth++;
      else if (ch === "}") depth--;
      else if (ch === ">" && depth === 0) break;
    }
    return text.slice(start, i);
  });

/**
 * `<Img fill>` says how wide it renders with `sizes`, or the browser downloads the widest file.
 * @param root Project root.
 */
export const checkImgSizes = (root: string): Violation[] =>
  sourceFiles(root, "src", /\.tsx$/).flatMap((file) =>
    imgTags(bare(read(root, file)))
      .filter(
        (attrs) =>
          /(?:^|\s)fill(?=[\s/]|$|=\{\s*true\s*\})/.test(attrs) && !/\bsizes\s*=/.test(attrs),
      )
      .map(() => violation("img-sizes", file, '<Img fill> needs sizes, e.g. sizes="100vw"')),
  );

/**
 * Fonts load through next/font (self-hosted, preloaded, size-matched fallback): no `@font-face`
 * in CSS and no Google Fonts stylesheet.
 * @param root Project root.
 */
export const checkFontLoading = (root: string): Violation[] =>
  sourceFiles(root, "src", /\.(tsx?|css)$/).flatMap((file) => {
    const raw = read(root, file);
    const css = file.endsWith(".css");
    // Comments never count; in TS the host only counts inside code and strings.
    const text = css ? raw.replace(/\/\*[\s\S]*?\*\//g, "") : stripComments(raw);
    const face = css && /@font-face\b/.test(text);
    const google = /fonts\.(?:googleapis|gstatic)\.com/.test(text);
    return face || google
      ? [violation("font-loading", file, "load fonts with next/font in src/app/fonts.ts")]
      : [];
  });

/** Static value imports: `import type`, all-`type` braces and dynamic `import()` are skipped. */
const valueImports = (source: string): string[] =>
  [
    ...stripComments(source).matchAll(
      /(?:^|[\s;])(?:import|export)\s+(?!type\b)([^"'`;]*?)\s*from\s*["']([^"']+)["']|(?:^|[\s;])import\s*["']([^"']+)["']/g,
    ),
  ]
    .filter((m) => {
      const clause = (m[1] ?? "").trim();
      const braces = /^\{([^}]*)\}$/.exec(clause);
      return !braces || braces[1]?.split(",").some((n) => n.trim() && !/^type\s/.test(n.trim()));
    })
    .map((m) => (m[2] ?? m[3]) as string);

/** `@/x` or `./x` from `file` to a src file, or undefined for a package. */
const resolveLocal = (root: string, file: string, spec: string): string | undefined => {
  const base = spec.startsWith("@/")
    ? path.join("src", spec.slice(2))
    : spec.startsWith(".")
      ? path.join(path.dirname(file), spec)
      : undefined;
  if (base === undefined) return undefined;
  return ["", ".ts", ".tsx", "/index.ts", "/index.tsx"]
    .map((ext) => base + ext)
    .find((f) => /\.tsx?$/.test(f) && fs.existsSync(path.join(root, f)));
};

const directive = (source: string, name: string): boolean =>
  new RegExp(`^\\s*(?:/\\*[\\s\\S]*?\\*/\\s*)?["']${name}["']`).test(source);

/**
 * Nothing a client component reaches through static imports imports zod: it costs about 30 KB gz
 * of first load on every page that reaches it. Validate on the server; in the browser, use plain
 * checks or import constants and types from a zod-free module. Server actions (`"use server"`)
 * and dynamic `import()` end the walk, since neither lands in the first load.
 * @param root Project root.
 */
export const checkClientZod = (root: string): Violation[] => {
  const seen = new Set<string>();
  const out: Violation[] = [];
  const visit = (file: string, from: string) => {
    if (seen.has(file)) return;
    seen.add(file);
    const source = read(root, file);
    if (file !== from && directive(source, "use server")) return;
    for (const spec of valueImports(source)) {
      if (spec === "zod" || spec.startsWith("zod/"))
        out.push(violation("client-zod", file, `imports zod and is in ${from}'s client bundle`));
      const next = resolveLocal(root, file, spec);
      if (next) visit(next, from);
    }
  };
  for (const file of sourceFiles(root, "src", /\.tsx?$/))
    if (directive(read(root, file), "use client")) visit(file, file);
  return out;
};
