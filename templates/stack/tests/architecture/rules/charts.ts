/**
 * @file charts.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Chart checks: recharts lives only in -impl files under shared/charts, and those load only through next/dynamic.
 * @whererun [SERVER]
 */

import { code, violation } from "./design";
import { read, stripComments, type Violation } from "./files";

const CHARTS_DIR = "src/components/shared/charts/";

/** `from "recharts"`, `import("recharts")`, `require("recharts")`. */
const RECHARTS = /(?:from\s*|import\s*\(\s*|require\s*\(\s*)["']recharts(?:\/[\w-]+)*["']/;

/** A static value import of an `-impl` module (`import type` is erased, so it is fine). */
const STATIC_IMPL = /^\s*import\s+(?!type\b)[^;]*?\bfrom\s*["'][^"']*-impl["']/m;

const isImpl = (file: string) => file.startsWith(CHARTS_DIR) && file.endsWith("-impl.tsx");

/**
 * recharts is imported only by `src/components/shared/charts/*-impl.tsx`, so it stays behind
 * the lazy boundaries and one set of wrappers applies the tokens.
 * @param root Project root.
 */
export const checkChartImports = (root: string): Violation[] =>
  code(root).flatMap((file) =>
    !isImpl(file) && RECHARTS.test(stripComments(read(root, file)))
      ? [
          violation(
            "chart-imports",
            file,
            `recharts outside ${CHARTS_DIR}*-impl.tsx: use a shared chart`,
          ),
        ]
      : [],
  );

/**
 * An `-impl` module is loaded with `next/dynamic` (or statically by another chart `-impl`), so
 * recharts never lands in a route's first-load JS.
 * @param root Project root.
 */
export const checkChartLazy = (root: string): Violation[] =>
  code(root).flatMap((file) =>
    !isImpl(file) && STATIC_IMPL.test(stripComments(read(root, file)))
      ? [
          violation(
            "chart-lazy",
            file,
            "static import of an -impl chart: load it with next/dynamic",
          ),
        ]
      : [],
  );
