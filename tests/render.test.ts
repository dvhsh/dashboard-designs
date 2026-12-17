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
