/**
 * @file targets.test.ts
 * @author David Heffler (@dvhsh)
 * @created 2026-12-17
 * @description Deploy targets: each layer carries only its own target's files, and no layer clashes with another.
 * @whererun [SERVER]
 */

import fs from "node:fs";
import path from "node:path";
import { describe, expect, test } from "vitest";

const root = path.join(__dirname, "..", "templates");

/** Every file under a template layer, relative to it. */
const files = (dir: string): string[] => {
  const base = path.join(root, dir);
  if (!fs.existsSync(base)) return [];
  return fs
    .readdirSync(base, { recursive: true, withFileTypes: true })
    .filter((e) => e.isFile() && e.name !== ".gitkeep")
    .map((e) => path.relative(base, path.join(e.parentPath, e.name)));
};

const read = (dir: string, f: string) =>
  fs.readFileSync(path.join(root, dir, f), "utf8");

describe("deploy targets", () => {
  test("Docker ships only with the coolify target", () => {
    expect(fs.existsSync(path.join(root, "target/coolify/Dockerfile"))).toBe(
      true,
    );
    expect(fs.existsSync(path.join(root, "stack/Dockerfile"))).toBe(false);
  });

  test("cloudflare and d1 layers never use pino, Docker or process.on", () => {
    for (const dir of ["target/cloudflare", "data/d1"])
      for (const f of files(dir)) {
        expect(f).not.toMatch(/Dockerfile/);
        const text = read(dir, f);
        expect(text, f).not.toMatch(/from "pino"|process\.on\(/);
      }
  });

  test("a target layer never overwrites a stack or data file", () => {
    const shared = new Set([
      ...files("stack"),
      ...files("data/common"),
      ...files("data/mongo"),
      ...files("data/postgres"),
      ...files("data/d1"),
    ]);
    for (const target of ["target/coolify", "target/cloudflare"])
      for (const f of files(target))
        expect(shared.has(f), `${target}/${f}`).toBe(false);
  });
});
