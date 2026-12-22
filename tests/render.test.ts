/**
 * @file render.test.ts
 * @author David Heffler (@dvhsh)
 * @created 2026-12-16
 * @description Tests template rendering into a target folder.
 * @whererun [SERVER]
 */

import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { beforeEach, describe, expect, test } from "vitest";
import { renderTemplates } from "../scripts/render";

const src = path.join(__dirname, "..", "templates", "governance");
const vars = {
  name: "acme-dash",
  description: "Ops dashboard for Acme.",
  year: "2026",
  created: "2026-12-16",
  owner: "Jane Roe",
  github: "janeroe",
};
let out: string;

beforeEach(() => {
  out = fs.mkdtempSync(path.join(os.tmpdir(), "render-"));
});

const read = (p: string) => fs.readFileSync(path.join(out, p), "utf8");

describe("renderTemplates", () => {
  test("public gets MIT", () => {
    renderTemplates(src, out, { ...vars, visibility: "public" });
    expect(read("LICENSE")).toContain("MIT License");
    expect(fs.existsSync(path.join(out, "LICENSE.mit"))).toBe(false);
  });

  test("private gets proprietary", () => {
    renderTemplates(src, out, { ...vars, visibility: "private" });
    expect(read("LICENSE")).toContain("All rights reserved");
    expect(read("LICENSE")).not.toContain("MIT");
  });

  test("replaces placeholders", () => {
    const written = renderTemplates(src, out, {
      ...vars,
      visibility: "public",
    });
    expect(read("README.md")).toContain("acme-dash");
    for (const file of written)
      expect(fs.readFileSync(file, "utf8")).not.toMatch(/\{\{\w+\}\}/);
  });

  test("name_snake is the name with anything but letters, digits and _ as _", () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "tpl-"));
    fs.writeFileSync(path.join(dir, "x.txt"), "{{name_snake}}_metrics");
    renderTemplates(dir, out, { ...vars, visibility: "public" });
    expect(read("x.txt")).toBe("acme_dash_metrics");
  });

  test("copies dotfiles and .github", () => {
    renderTemplates(src, out, { ...vars, visibility: "public" });
    expect(fs.existsSync(path.join(out, ".github/workflows/ci.yml"))).toBe(
      true,
    );
    expect(fs.existsSync(path.join(out, ".gitignore"))).toBe(true);
  });

  test("licence, codeowners and contributors name the owner", () => {
    renderTemplates(src, out, { ...vars, visibility: "private" });
    expect(read("LICENSE")).toContain("Jane Roe");
    expect(read("LICENSE")).not.toContain("David Heffler");
    expect(read(".github/CODEOWNERS")).toContain("@janeroe");
    expect(read("CONTRIBUTORS.md")).toContain("Jane Roe");
    expect(read("AGENTS.md")).toContain("Jane Roe (@janeroe)");
  });

  test("refuses to overwrite", () => {
    fs.writeFileSync(path.join(out, "README.md"), "mine");
    expect(() =>
      renderTemplates(src, out, { ...vars, visibility: "public" }),
    ).toThrow(/exists/);
    expect(read("README.md")).toBe("mine");
    expect(fs.readdirSync(out)).toEqual(["README.md"]);
  });
});

describe("layers", () => {
  const templates = path.join(__dirname, "..", "templates");
  const stack = path.join(templates, "stack");
  const all = { ...vars, visibility: "private" as const };

  test.each(["postgres", "mongo", "d1"])(
    "the data layers for %s render over the stack",
    (db) => {
      renderTemplates(stack, out, all);
      for (const dir of ["common", db])
        renderTemplates(path.join(templates, "data", dir), out, all, [stack]);
      expect(read("src/i18n/data-messages.ts")).toBe(
        fs
          .readFileSync(
            path.join(templates, "data/common/src/i18n/data-messages.ts"),
            "utf8",
          )
          .replaceAll("{{owner}}", vars.owner)
          .replaceAll("{{github}}", vars.github)
          .replaceAll("{{created}}", vars.created),
      );
    },
  );

  test("a file edited since its layer rendered it is not replaced", () => {
    renderTemplates(stack, out, all);
    fs.appendFileSync(path.join(out, "src/proxy.ts"), "// mine\n");
    expect(() =>
      renderTemplates(path.join(templates, "data/common"), out, all, [stack]),
    ).toThrow(/src\/proxy\.ts already exists/);
    expect(fs.existsSync(path.join(out, "src/lib/db/types.ts"))).toBe(false);
  });

  test("without `over`, a layer replaces nothing", () => {
    renderTemplates(stack, out, all);
    expect(() =>
      renderTemplates(path.join(templates, "data/common"), out, all),
    ).toThrow(/Refusing to overwrite/);
  });
});

describe("tpl files", () => {
  test("strips .tpl so config files can live in templates", () => {
    const stack = path.join(__dirname, "..", "templates", "stack");
    renderTemplates(stack, out, { ...vars, visibility: "public" });
    expect(fs.existsSync(path.join(out, "biome.json"))).toBe(true);
    expect(fs.existsSync(path.join(out, "biome.json.tpl"))).toBe(false);
  });
});

describe("governance workflows", () => {
  test("governance ships secrets and codeql workflows", () => {
    renderTemplates(src, out, { ...vars, visibility: "public" });
    expect(fs.existsSync(path.join(out, ".github/workflows/secrets.yml"))).toBe(
      true,
    );
    expect(fs.existsSync(path.join(out, ".github/workflows/codeql.yml"))).toBe(
      true,
    );
    const ci = read(".github/workflows/ci.yml");
    expect(ci).toContain("bun audit");
    expect(ci).toContain("bun run test:ci");
  });

  test("every action is pinned to a commit sha", () => {
    renderTemplates(src, out, { ...vars, visibility: "public" });
    for (const wf of fs.readdirSync(path.join(out, ".github/workflows"))) {
      const uses = [
        ...read(`.github/workflows/${wf}`).matchAll(/uses:\s*(\S+)/g),
      ].map((m) => m[1]);
      for (const u of uses) expect(u).toMatch(/@[0-9a-f]{40}$/);
    }
  });
});
