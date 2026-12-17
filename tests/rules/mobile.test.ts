/**
 * @file mobile.test.ts
 * @author David Heffler (@dvhsh)
 * @created 2026-12-17
 * @description Tests the mobile checks: dynamic viewport units, and no control shown only on hover.
 * @whererun [SERVER]
 */

import { describe, expect, test } from "vitest";
import {
  checkHoverOnly,
  checkViewportUnits,
} from "../../templates/stack/tests/architecture/rules/mobile";
import { project } from "../_helpers/project";

const paths = (vs: { path: string }[]) => vs.map((v) => v.path);

describe("mobile rules", () => {
  test("dynamic units and hover with a focus twin pass", () => {
    const root = project({
      "src/components/a.tsx": `export const S = () => <div className="h-svh min-h-svh max-h-svh" style={{ height: "100svh" }} />;
export const A = () => <div className="h-dvh min-h-dvh max-h-dvh" style={{ height: "100dvh" }} />;
// h-screen in a comment
export const B = () => <p className="opacity-0 group-hover:opacity-100 group-focus-within:opacity-100" />;
export const C = () => <p className="opacity-0 group-hover:opacity-100 focus-visible:opacity-100" />;`,
    });
    expect([...checkViewportUnits(root), ...checkHoverOnly(root)]).toEqual([]);
  });

  test("static viewport heights fail", () => {
    const root = project({
      "src/components/a.tsx":
        'export const A = () => <div className="h-screen" />;',
      "src/components/b.tsx":
        'export const B = () => <div className="min-h-screen" />;',
      "src/components/c.tsx":
        'export const C = () => <div className="max-h-screen" />;',
      "src/components/d.tsx":
        'export const D = () => <div style={{ height: "100vh" }} />;',
    });
    expect(paths(checkViewportUnits(root))).toEqual([
      "src/components/a.tsx",
      "src/components/b.tsx",
      "src/components/c.tsx",
      "src/components/d.tsx",
    ]);
  });

  test("a control shown only on hover fails", () => {
    const root = project({
      "src/components/a.tsx":
        'export const A = () => <p className="opacity-0 group-hover:opacity-100" />;',
      "src/components/b.tsx":
        'export const B = () => <p className="invisible group-hover:visible" />;',
    });
    expect(paths(checkHoverOnly(root))).toEqual([
      "src/components/a.tsx",
      "src/components/b.tsx",
    ]);
  });
});
