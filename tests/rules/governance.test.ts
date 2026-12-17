/**
 * @file governance.test.ts
 * @author David Heffler (@dvhsh)
 * @created 2026-12-17
 * @description Tests the governance rules: no dashes in visible copy, and every page reachable.
 * @whererun [SERVER]
 */

import { describe, expect, test } from "vitest";
import { checkNoDashes } from "../../templates/stack/tests/architecture/rules/governance";
import { project } from "../_helpers/project";

const messages = (vs: { message: string }[]) => vs.map((v) => v.message);

describe("no-dashes rule", () => {
  test("a dash in JSX text or a string fails, with its line", () => {
    const vs = checkNoDashes(
      project({
        "src/app/a/page.tsx": "const P = () => (\n  <p>Fast — and cheap</p>\n);",
        "src/components/b.tsx": 'export const label = "one – two";',
      }),
    );
    expect(vs.map((v) => v.rule)).toEqual(["no-dashes", "no-dashes"]);
    expect(messages(vs)[0]).toMatch(/page\.tsx:2/);
  });

  test("comments, lone placeholders and lib files pass", () => {
    const root = project({
      "src/app/a/page.tsx":
        '// range — note\n/** a – b */\nconst e = "–";\nconst P = () => <td>—</td>;',
      "src/lib/charts/table.ts": 'export const EMPTY = "x – y";',
    });
    expect(checkNoDashes(root)).toEqual([]);
  });
});
