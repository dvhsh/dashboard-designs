/**
 * @file a11y.test.ts
 * @author David Heffler (@dvhsh)
 * @created 2026-12-17
 * @description Tests the a11y rules: focus outlines, chart alternatives, positive tabindex, drag
 *   alternatives, accessible sign-in, and the walk escape hatch.
 * @whererun [SERVER]
 */

import { describe, expect, test } from "vitest";
import {
  checkAccessibleAuth,
  checkChartAlternative,
  checkDragAlternative,
  checkFocusOutline,
  checkPositiveTabindex,
  checkSkipWalk,
} from "../../templates/stack/tests/architecture/rules/a11y";
import { project } from "../_helpers/project";

const files = (v: { path: string }[]) => v.map((x) => x.path);
const tsx = (body: string) => `export const A = () => ${body};`;

describe("focus-outline", () => {
  test("removing the outline with no replacement fails, a forced-colors outline passes", () => {
    const root = project({
      "src/a.tsx": tsx(
        '<input className="outline-none focus-visible:outline-none" />',
      ),
      "src/b.tsx": tsx(
        '<input className="focus-visible:outline-none forced-colors:outline" />',
      ),
      "src/c.tsx": tsx(
        '<input className="outline-none focus-visible:ring-2" />',
      ),
      "src/d.tsx": tsx(
        '<input className="focus-visible:outline-none focus-visible:outline-2" />',
      ),
    });
    expect(files(checkFocusOutline(root))).toEqual(["src/a.tsx", "src/c.tsx"]);
  });

  test("a transparent outline is no replacement, and cn() strings are read", () => {
    const root = project({
      "src/a.tsx": tsx(
        '<input className="outline-none focus-visible:outline-transparent" />',
      ),
      "src/b.tsx": tsx('<input className={cn("outline-none", x)} />'),
      "src/c.tsx": tsx('<input className={`outline-none ${x ? "a" : "b"}`} />'),
    });
    expect(files(checkFocusOutline(root))).toEqual([
      "src/a.tsx",
      "src/b.tsx",
      "src/c.tsx",
    ]);
  });
});

describe("chart-alternative", () => {
  test("a bare chart outside shared/charts fails, the figure-wrapped charts pass", () => {
    const root = project({
      "src/app/a/page.tsx": `import { LazyCartesianChart } from "@/components/shared/charts/lazy-cartesian-chart";\n${tsx("<LazyCartesianChart />")}`,
      "src/app/b/page.tsx": `import { BarChart } from "@/components/shared/charts/bar-chart";\n${tsx("<BarChart />")}`,
      "src/components/shared/charts/area-chart.tsx": `import { LazyCartesianChart } from "./lazy-cartesian-chart";\n${tsx("<LazyCartesianChart />")}`,
    });
    expect(files(checkChartAlternative(root))).toEqual(["src/app/a/page.tsx"]);
  });
});

describe("no-positive-tabindex", () => {
  test("tabIndex above 0 fails, 0 and -1 pass", () => {
    const root = project({
      "src/a.tsx": tsx("<div tabIndex={1} />"),
      "src/b.tsx": tsx('<div tabindex="3" />'),
      "src/c.tsx": tsx("<div tabIndex={0} />"),
      "src/d.tsx": tsx("<div tabIndex={-1} />"),
    });
    expect(files(checkPositiveTabindex(root))).toEqual([
      "src/a.tsx",
      "src/b.tsx",
    ]);
  });
});

describe("drag-alternative", () => {
  test("a new drag site fails until reviewed", () => {
    const root = project({
      "src/components/x.tsx": tsx('<motion.div drag="y" />'),
      "src/components/y.tsx": tsx("<div onDragStart={f} />"),
      "src/components/z.tsx": tsx("<div />"),
    });
    expect(files(checkDragAlternative(root))).toEqual([
      "src/components/x.tsx",
      "src/components/y.tsx",
    ]);
  });
});

describe("drag-alternative gestures", () => {
  test("pan gestures and drag controls count as drag sites", () => {
    const root = project({
      "src/components/p.tsx": tsx("<motion.div onPan={f} />"),
      "src/components/q.tsx": "const c = useDragControls();",
    });
    expect(files(checkDragAlternative(root))).toEqual([
      "src/components/p.tsx",
      "src/components/q.tsx",
    ]);
  });
});

describe("accessible-auth", () => {
  test("blocking paste or autocomplete on sign-in pages fails", () => {
    const root = project({
      "src/app/(auth)/sign-in/page.tsx": tsx(
        '<input type="password" autoComplete="off" />',
      ),
      "src/app/(auth)/register/page.tsx": tsx(
        "<input onPaste={(e) => e.preventDefault()} />",
      ),
      "src/app/(auth)/reset-password/page.tsx": tsx(
        '<input autoComplete="new-password" />',
      ),
      "src/app/(dashboard)/x/page.tsx": tsx('<input autoComplete="off" />'),
      "src/components/settings/pw.tsx": tsx(
        '<input type={show ? "text" : "password"} autoComplete={"off"} />',
      ),
      "src/components/integrations/api-key.tsx": tsx(
        '<input type="password" autoComplete="off" data-1p-ignore />',
      ),
      "src/app/(auth)/sign-in/key.tsx": tsx(
        '<input type="password" autoComplete="off" data-1p-ignore />',
      ),
    });
    expect(files(checkAccessibleAuth(root))).toEqual([
      "src/app/(auth)/register/page.tsx",
      "src/app/(auth)/sign-in/key.tsx",
      "src/app/(auth)/sign-in/page.tsx",
      "src/components/settings/pw.tsx",
    ]);
  });
});

describe("skip-walk", () => {
  test("the walk escape hatch fails outside the allowlist", () => {
    const root = project({
      "src/a.tsx": tsx("<div data-a11y-skip-walk />"),
      "src/b.tsx": tsx("<div />"),
    });
    expect(files(checkSkipWalk(root))).toEqual(["src/a.tsx"]);
  });
});
