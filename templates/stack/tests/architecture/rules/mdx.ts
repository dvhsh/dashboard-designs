/**
 * @file mdx.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description MDX help page rules. mdx-registry: every page in src/content/help/ is in the
 *   registry and every entry has its file. mdx-meta: every page exports meta and has no body h1.
 *   mdx-imports: pages import only from @/components/mdx/, and no source file imports the
 *   highlighter (Shiki runs at build time only).
 * @whererun [SERVER]
 */

import fs from "node:fs";
import path from "node:path";
import { violation } from "./design";
import { read, readImports, sourceFiles, type Violation } from "./files";

/** Every MDX rule id. */
export const MDX_RULES = ["mdx-registry", "mdx-meta", "mdx-imports"] as const;

const HELP_DIR = "src/content/help";
const REGISTRY = `${HELP_DIR}/index.ts`;
const ENTRY = /["']?([\w-]+)["']?\s*:\s*\(\)\s*=>\s*import\(\s*["']\.\/([\w-]+)\.mdx["']\s*\)/g;
const HIGHLIGHTER = /^(?:shiki|@shikijs\/)/;

/**
 * MDX text with fenced code blocks removed, so code samples are not read as page source. Fences
 * may be indented (inside a component) and may close with a longer run of the same character.
 * @param source MDX file contents.
 */
const withoutFences = (source: string): string =>
  source.replace(/^[ \t]*(`{3,}|~{3,})[^\n]*\n[\s\S]*?^[ \t]*\1[`~]*[ \t]*$/gm, "");

const pages = (root: string): string[] => sourceFiles(root, HELP_DIR, /\.mdx$/);

/**
 * Pages and registry agree: no unregistered page, no entry without a file, keys match files.
 * @param root Project root.
 */
export const checkMdxRegistry = (root: string): Violation[] => {
  const files = pages(root);
  if (!fs.existsSync(path.join(root, REGISTRY)))
    return files.length > 0
      ? [violation("mdx-registry", REGISTRY, "help pages exist but the registry is missing")]
      : [];
  const entries = [...read(root, REGISTRY).matchAll(ENTRY)].map((m) => ({
    key: m[1] as string,
    file: `${HELP_DIR}/${m[2]}.mdx`,
  }));
  const registered = new Set(entries.map((e) => e.file));
  return [
    ...files
      .filter((file) => !registered.has(file))
      .map((file) => violation("mdx-registry", file, `not in ${REGISTRY}: add a line for it`)),
    ...entries
      .filter((e) => !files.includes(e.file) || `${HELP_DIR}/${e.key}.mdx` !== e.file)
      .map((e) =>
        violation(
          "mdx-registry",
          REGISTRY,
          `"${e.key}" must load ./${e.key}.mdx, and that file must exist`,
        ),
      ),
  ];
};

/**
 * Every page exports meta, and none has a body h1 (the title comes from meta).
 * @param root Project root.
 */
export const checkMdxMeta = (root: string): Violation[] =>
  pages(root).flatMap((file) => {
    const body = withoutFences(read(root, file));
    return [
      ...(/^export const meta\s*=/m.test(body)
        ? []
        : [violation("mdx-meta", file, "export `meta` with title, summary and order")]),
      ...(/^#[ \t]/m.test(body)
        ? [violation("mdx-meta", file, "no `#` heading: the title comes from meta; start at ##")]
        : []),
    ];
  });

/**
 * Pages import only MDX components; nothing in src/ imports the highlighter.
 * @param root Project root.
 */
export const checkMdxImports = (root: string): Violation[] => [
  ...pages(root).flatMap((file) =>
    readImports(withoutFences(read(root, file)))
      .filter((spec) => !spec.startsWith("@/components/mdx/"))
      .map((spec) =>
        violation("mdx-imports", file, `imports "${spec}": help pages use @/components/mdx/ only`),
      ),
  ),
  ...sourceFiles(root)
    .filter((file) => readImports(read(root, file)).some((spec) => HIGHLIGHTER.test(spec)))
    .map((file) =>
      violation("mdx-imports", file, "imports the highlighter: Shiki runs at build time only"),
    ),
];
