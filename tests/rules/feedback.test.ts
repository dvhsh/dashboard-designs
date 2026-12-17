/**
 * @file feedback.test.ts
 * @author David Heffler (@dvhsh)
 * @created 2026-12-17
 * @description Tests the feedback checks: polite live regions only in the announcer, and no browser confirm, alert or prompt.
 * @whererun [SERVER]
 */

import { describe, expect, test } from "vitest";
import {
  checkBrowserDialogs,
  checkLiveRegions,
} from "../../templates/stack/tests/architecture/rules/feedback";
import { project } from "../_helpers/project";

const paths = (vs: { path: string }[]) => vs.map((v) => v.path);

describe("feedback rules", () => {
  test("the house patterns pass", () => {
    const root = project({
      "src/components/shared/announcer-region.tsx":
        'export const A = () => <><p role="status" aria-live="polite" /><p role="alert" aria-live="assertive" /></>;',
      "src/components/records/x.tsx": `export const X = () => <p role="alert">Could not load</p>;
// aria-live="polite" in a comment
const s = schema.alert("x");
announce("Saved");`,
      "src/components/shared/local.tsx": `const confirm = () => run();
export const L = () => <p>Please confirm (required)</p>;
confirm();`,
    });
    expect([...checkLiveRegions(root), ...checkBrowserDialogs(root)]).toEqual(
      [],
    );
  });

  test("a polite region outside the announcer fails", () => {
    const root = project({
      "src/components/a.tsx":
        'export const A = () => <p aria-live="polite" />;',
      "src/components/b.tsx": 'export const B = () => <p role="status" />;',
      "src/components/c.tsx": "export const C = () => <p aria-live={live} />;",
      "src/components/d.tsx": 'export const D = () => <p role={"status"} />;',
      "src/components/e.tsx": 'export const E = () => <ol role="log" />;',
    });
    expect(paths(checkLiveRegions(root)).sort()).toEqual([
      "src/components/a.tsx",
      "src/components/b.tsx",
      "src/components/c.tsx",
      "src/components/d.tsx",
      "src/components/e.tsx",
    ]);
  });

  test("browser confirm, alert and prompt fail", () => {
    const root = project({
      "src/a.ts": 'if (window.confirm("Sure?")) go();',
      "src/b.ts": 'alert("Saved");',
      "src/c.ts": "const n = prompt('Name');",
      "src/d.ts": "if (confirm('x')) go();",
    });
    expect(paths(checkBrowserDialogs(root)).sort()).toEqual([
      "src/a.ts",
      "src/b.ts",
      "src/c.ts",
      "src/d.ts",
    ]);
  });
});
