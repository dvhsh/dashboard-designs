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

/** `from "recharts"`, `import "recharts"`, `import("recharts")`, `require("recharts")`. */
const RECHARTS = /(?:from\s*|import\s*\(?\s*|require\s*\(\s*)["']recharts(?:\/[\w-]+)*["']/;

/** Every static `import … from` and `export … from`: the clause and the module it names. */
const STATIC = /^\s*(?:import|export)\s+([^;]*?)\bfrom\s*["']([^"']+)["']/gm;

const IMPL_MODULE = /-impl(?:\.tsx?)?$/;

/** `type X`, `{ type A, type B }`: erased at build, so it loads nothing. */
const typeOnly = (clause: string) =>
  /^type\b/.test(clause.trim()) ||
  (/^\{[^}]*\}$/.test(clause.trim()) &&
    clause
      .trim()
      .slice(1, -1)
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean)
      .every((s) => s.startsWith("type ")));

/** Whether `specifier`, imported from `file`, is a chart `-impl` module. */
const chartImpl = (file: string, specifier: string) =>
  IMPL_MODULE.test(specifier) &&
  (specifier.includes("components/shared/charts/") ||
    (file.startsWith(CHARTS_DIR) && specifier.startsWith("./")));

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
 * A chart `-impl` module (under shared/charts) is loaded with `next/dynamic` (or statically by another chart `-impl`), so
 * recharts never lands in a route's first-load JS.
 * @param root Project root.
 */
export const checkChartLazy = (root: string): Violation[] =>
  code(root).flatMap((file) =>
    !isImpl(file) &&
    [...stripComments(read(root, file)).matchAll(STATIC)].some(
      (m) => !typeOnly(m[1] as string) && chartImpl(file, m[2] as string),
    )
      ? [
          violation(
            "chart-lazy",
            file,
            "static import of an -impl chart: load it with next/dynamic",
          ),
        ]
      : [],
  );
