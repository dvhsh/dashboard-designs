/**
 * @file e2e.test.ts
 * @author David Heffler (@dvhsh)
 * @created 2026-12-22
 * @description The end-to-end script can still read its commands out of dashboard-stack's SKILL.md, for every pair, without building an app.
 * @whererun [SERVER]
 */

import fs from "node:fs";
import path from "node:path";
import { describe, expect, test } from "vitest";
import {
  PAIRS,
  skillCommands,
  skillOverrides,
  skillScripts,
} from "../../scripts/e2e";

const skill = fs.readFileSync(
  path.join(__dirname, "../../skills/dashboard-stack/SKILL.md"),
  "utf8",
);
const commandsFor = (pair: keyof typeof PAIRS, text = skill): string =>
  skillCommands(text, PAIRS[pair])
    .map((c) => c.run)
    .join("\n");

describe("skillCommands", () => {
  test.each([
    [
      "postgres-coolify",
      ["pg@latest", "pino@latest"],
      ["mongodb@", "wrangler@"],
    ],
    ["mongo-coolify", ["mongodb@latest", "pino@latest"], [" pg@", "wrangler@"]],
    ["d1-cloudflare", ["wrangler@latest"], [" pg@", "mongodb@", "pino@"]],
    [
      "postgres-cloudflare",
      ["pg@latest", "wrangler@latest"],
      ["mongodb@", "pino@"],
    ],
  ] as const)("%s installs its own packages only", (pair, has, hasNot) => {
    const run = commandsFor(pair);
    for (const s of has) expect(run).toContain(s);
    for (const s of hasNot) expect(run).not.toContain(s);
  });

  test("never creates Cloudflare resources", () => {
    expect(commandsFor("d1-cloudflare")).not.toMatch(
      /wrangler (kv|r2|d1|secret)/,
    );
  });

  test("a placeholder it does not know is an error, not a literal", () => {
    expect(() =>
      commandsFor(
        "d1-cloudflare",
        skill.replace("--github <handle>", "--github <who>"),
      ),
    ).toThrow(/unknown placeholder <who>/);
  });

  test("a step that is gone is named", () => {
    expect(() =>
      commandsFor("d1-cloudflare", skill.replace("\n6b. ", "\n")),
    ).toThrow(/step 6b/);
  });
});

test("only cloudflare overrides terser; every pair overrides domutils", () => {
  expect(Object.keys(skillOverrides(skill, PAIRS["mongo-coolify"]))).toEqual([
    "domutils",
  ]);
  expect(Object.keys(skillOverrides(skill, PAIRS["d1-cloudflare"]))).toEqual([
    "domutils",
    "terser",
  ]);
});

describe("skillScripts", () => {
  test("cloudflare adds its scripts and generates types before the typecheck", () => {
    const scripts = skillScripts(skill, PAIRS["d1-cloudflare"]);
    expect(scripts["cf-typegen"]).toMatch(/^wrangler types /);
    expect(scripts.deploy).toContain("opennextjs-cloudflare deploy");
    expect(scripts.typecheck).toMatch(/^bun run cf-typegen && next typegen/);
  });

  test("coolify has none of them", () => {
    const scripts = skillScripts(skill, PAIRS["postgres-coolify"]);
    expect(scripts["cf-typegen"]).toBeUndefined();
    expect(scripts["test:ci"]).toBe("vitest run --coverage");
  });
});
