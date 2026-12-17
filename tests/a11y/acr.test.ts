/**
 * @file acr.test.ts
 * @author David Heffler (@dvhsh)
 * @created 2026-12-17
 * @description The ACR template covers every WCAG 2.2 A and AA criterion once, and every proof
 *   it names exists: a bench:a11y check, an a11y rule, or a step in the manual script.
 * @whererun [SERVER]
 */

import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";

const read = (path: string) =>
  readFileSync(new URL(`../../${path}`, import.meta.url), "utf8");
const ids = (source: string, name: string) => {
  const block =
    source.match(new RegExp(`${name} = \\[([^\\]]*)\\]`))?.[1] ?? "";
  return [...block.matchAll(/"([\w-]+)"/g)].map((m) => m[1]);
};

/** WCAG 2.2 level A and AA, with 4.1.1 (removed in 2.2, kept as a row that says so). */
const WCAG22_AA = [
  "1.1.1",
  "1.2.1",
  "1.2.2",
  "1.2.3",
  "1.2.4",
  "1.2.5",
  "1.3.1",
  "1.3.2",
  "1.3.3",
  "1.3.4",
  "1.3.5",
  "1.4.1",
  "1.4.2",
  "1.4.3",
  "1.4.4",
  "1.4.5",
  "1.4.10",
  "1.4.11",
  "1.4.12",
  "1.4.13",
  "2.1.1",
  "2.1.2",
  "2.1.4",
  "2.2.1",
  "2.2.2",
  "2.3.1",
  "2.4.1",
  "2.4.2",
  "2.4.3",
  "2.4.4",
  "2.4.5",
  "2.4.6",
  "2.4.7",
  "2.4.11",
  "2.5.1",
  "2.5.2",
  "2.5.3",
  "2.5.4",
  "2.5.7",
  "2.5.8",
  "3.1.1",
  "3.1.2",
  "3.2.1",
  "3.2.2",
  "3.2.3",
  "3.2.4",
  "3.2.6",
  "3.3.1",
  "3.3.2",
  "3.3.3",
  "3.3.4",
  "3.3.7",
  "3.3.8",
  "4.1.1",
  "4.1.2",
  "4.1.3",
];

const acr = read("templates/stack/docs/a11y/acr.md");
const manual = read("templates/stack/docs/a11y/manual.md");
const checks = ids(read("templates/stack/bench/a11y/checks.ts"), "A11Y_CHECKS");
const rules = ids(
  read("templates/stack/tests/architecture/rules/a11y.ts"),
  "A11Y_RULES",
);
const steps = [...manual.matchAll(/^## ([\w-]+)/gm)].map((m) => m[1]);

/** Table rows: criterion, level, conformance, proof, remarks. */
const rows = acr
  .split("\n")
  .filter((line) => /^\| \d+\.\d+\.\d+ /.test(line))
  .map((line) =>
    line
      .split("|")
      .slice(1, -1)
      .map((cell) => cell.trim()),
  );

describe("ACR template", () => {
  test("lists every WCAG 2.2 A and AA criterion exactly once", () => {
    const listed = rows.map((r) => r[0]?.split(" ")[0]);
    expect([...listed].sort()).toEqual([...WCAG22_AA].sort());
  });

  test("every proof it names exists", () => {
    const missing = rows.flatMap((r) =>
      (r[3] ?? "")
        .split(",")
        .map((p) => p.trim().replace(/`/g, ""))
        .filter((p) => p && p !== "n/a")
        .filter((p) => {
          const [kind, id] = p.split(":");
          if (kind === "bench") return !checks.includes(id ?? "");
          if (kind === "rule") return !rules.includes(id ?? "");
          if (kind === "manual") return !steps.includes(id ?? "");
          return true;
        })
        .map((p) => `${r[0]}: ${p}`),
    );
    expect(missing).toEqual([]);
  });

  test("no row claims Supports without a proof", () => {
    const bare = rows.filter(
      (r) => r[2] === "Supports" && !/(bench|rule|manual):/.test(r[3] ?? ""),
    );
    expect(bare.map((r) => r[0])).toEqual([]);
  });
});
