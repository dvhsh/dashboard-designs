/**
 * @file mdx.test.ts
 * @author David Heffler (@dvhsh)
 * @created 2026-12-17
 * @description Tests the MDX rules: every help page registered and every entry backed by a file,
 *   meta exported with no body h1, and help pages importing only MDX components while no source
 *   file imports the highlighter.
 * @whererun [SERVER]
 */

import { describe, expect, test } from "vitest";
import {
  checkMdxImports,
  checkMdxMeta,
  checkMdxRegistry,
} from "../../templates/stack/tests/architecture/rules/mdx";
import { project } from "../_helpers/project";

const files = (v: { path: string }[]) => v.map((x) => x.path);
const META = 'export const meta = { title: "A", summary: "a", order: 1 };\n\n';
const registry = (...slugs: string[]) =>
  `export const HELP_PAGES = {\n${slugs.map((s) => `  "${s}": () => import("./${s}.mdx"),`).join("\n")}\n};\n`;

describe("mdx-registry", () => {
  test("an unregistered page and an entry with no file both fail", () => {
    const root = project({
      "src/content/help/index.ts": registry("a", "ghost"),
      "src/content/help/a.mdx": META,
      "src/content/help/b.mdx": META,
    });
    expect(files(checkMdxRegistry(root))).toEqual([
      "src/content/help/b.mdx",
      "src/content/help/index.ts",
    ]);
  });

  test("a key that names another file fails", () => {
    const root = project({
      "src/content/help/index.ts":
        'export const HELP_PAGES = {\n  "x": () => import("./a.mdx"),\n};\n',
      "src/content/help/a.mdx": META,
    });
    expect(files(checkMdxRegistry(root))).toEqual([
      "src/content/help/index.ts",
    ]);
  });
});

describe("mdx-meta", () => {
  test("no meta fails, a body h1 fails, an h1 inside a code fence passes", () => {
    const root = project({
      "src/content/help/a.mdx": "## Hi\n",
      "src/content/help/b.mdx": `${META}# Title\n`,
      "src/content/help/c.mdx": `${META}\`\`\`md\n# not a heading\n\`\`\`\n`,
    });
    expect(files(checkMdxMeta(root))).toEqual([
      "src/content/help/a.mdx",
      "src/content/help/b.mdx",
    ]);
  });
});

describe("code fences", () => {
  test("an indented fence and a longer closing fence are both code", () => {
    const root = project({
      "src/content/help/a.mdx": `${META}<Steps>\n  \`\`\`bash\n  # a comment\n  import x from "y";\n  \`\`\`\n</Steps>\n`,
      "src/content/help/b.mdx": `${META}\`\`\`md\n# inside\n\`\`\`\`\n\n## After\n`,
    });
    expect(files([...checkMdxMeta(root), ...checkMdxImports(root)])).toEqual(
      [],
    );
  });

  test("a heading after a longer closing fence is still read", () => {
    const root = project({
      "src/content/help/a.mdx": `${META}\`\`\`md\nx\n\`\`\`\`\n# Real h1\n`,
    });
    expect(files(checkMdxMeta(root))).toEqual(["src/content/help/a.mdx"]);
  });
});

describe("mdx-imports", () => {
  test("help pages import only MDX components; fenced imports are code, not imports", () => {
    const root = project({
      "src/content/help/a.mdx": `import { db } from "@/lib/db";\n${META}`,
      "src/content/help/b.mdx": `import { Callout } from "@/components/mdx/callout";\n${META}`,
      "src/content/help/c.mdx": `${META}\`\`\`ts\nimport { db } from "@/lib/db";\n\`\`\`\n`,
    });
    expect(files(checkMdxImports(root))).toEqual(["src/content/help/a.mdx"]);
  });

  test("no source file imports the highlighter", () => {
    const root = project({
      "src/lib/a.ts": 'import { codeToHtml } from "shiki";\n',
      "src/lib/b.ts": 'import rehype from "@shikijs/rehype";\n',
      "src/lib/c.ts": 'import { z } from "zod";\n',
    });
    expect(files(checkMdxImports(root))).toEqual([
      "src/lib/a.ts",
      "src/lib/b.ts",
    ]);
  });
});
