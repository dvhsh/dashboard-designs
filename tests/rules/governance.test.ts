/**
 * @file governance.test.ts
 * @author David Heffler (@dvhsh)
 * @created 2026-12-17
 * @description Tests the governance rules: no dashes in visible copy, and every page reachable.
 * @whererun [SERVER]
 */

import { describe, expect, test } from "vitest";
import {
  checkNoDashes,
  checkReachability,
  routeOf,
} from "../../templates/stack/tests/architecture/rules/governance";
import { project } from "../_helpers/project";

const messages = (vs: { message: string }[]) => vs.map((v) => v.message);

describe("no-dashes rule", () => {
  test("a dash in JSX text or a string fails, with its line", () => {
    const vs = checkNoDashes(
      project({
        "src/app/a/page.tsx":
          "const P = () => (\n  <p>Fast — and cheap</p>\n);",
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

const NAV_FILE = (extra = "") => `export const NAV: NavItem[] = [
  { href: "/overview", label: "Overview" },
];

export const PARENT_LINKED: Record<string, ParentLink> = {${extra}
};`;

const page = "const P = () => null;\nexport default P;";

describe("reachability rule", () => {
  test("the root, nav pages and parent-linked pages pass; groups are stripped", () => {
    const root = project({
      "src/constants/nav.ts": NAV_FILE(`
  "/overview/export": { parent: "/overview", file: "src/app/(dashboard)/overview/page.tsx" },
  "/records/[id]": { parent: "/overview", file: "src/app/(dashboard)/overview/page.tsx", link: "href={\`/records/\${" },`),
      "src/app/page.tsx": page,
      "src/app/(dashboard)/overview/page.tsx":
        'const P = () => <><a href="/overview/export">x</a><a href={`/records/${id}`}>r</a></>;',
      "src/app/(dashboard)/overview/export/page.tsx": page,
      "src/app/(dashboard)/records/[id]/page.tsx": page,
    });
    expect(checkReachability(root)).toEqual([]);
  });

  test("a link holding a whole template literal, braces included, is read", () => {
    const root = project({
      "src/constants/nav.ts": NAV_FILE(`
  "/help/[slug]": { parent: "/overview", file: "src/app/(dashboard)/overview/page.tsx", link: "\`/help/\${page.slug}\`" },`),
      "src/app/(dashboard)/overview/page.tsx":
        "const P = () => <a href={`/help/${page.slug}`}>h</a>;",
      "src/app/(dashboard)/help/[slug]/page.tsx": page,
    });
    expect(checkReachability(root)).toEqual([]);
  });

  test("an orphan page and a dynamic page with no entry fail", () => {
    const root = project({
      "src/constants/nav.ts": NAV_FILE(),
      "src/app/(dashboard)/overview/page.tsx": page,
      "src/app/(dashboard)/lost/page.tsx": page,
      "src/app/(dashboard)/records/[id]/page.tsx": page,
    });
    expect(messages(checkReachability(root))).toEqual([
      expect.stringMatching(/\/lost/),
      expect.stringMatching(/\/records\/\[id\]/),
    ]);
  });

  test("a lost link, a missing file and a stale entry fail", () => {
    const root = project({
      "src/constants/nav.ts": NAV_FILE(`
  "/overview/export": { parent: "/overview", file: "src/app/(dashboard)/overview/page.tsx" },
  "/overview/csv": { parent: "/overview", file: "src/app/gone.tsx" },
  "/old": { parent: "/overview", file: "src/app/(dashboard)/overview/page.tsx" },`),
      "src/app/(dashboard)/overview/page.tsx": page,
      "src/app/(dashboard)/overview/export/page.tsx": page,
      "src/app/(dashboard)/overview/csv/page.tsx": page,
    });
    expect(messages(checkReachability(root))).toEqual([
      expect.stringMatching(/\/overview\/export.*no link/),
      expect.stringMatching(/\/overview\/csv.*gone\.tsx/),
      expect.stringMatching(/\/old.*no page/),
    ]);
  });
});

describe("reachability with a target nav", () => {
  test("a page listed in target-nav.ts passes", () => {
    const root = project({
      "src/constants/nav.ts": NAV_FILE(),
      "src/constants/target-nav.ts":
        'export const TARGET_NAV: NavItem[] = [{ href: "/admin/metrics", label: "Metrics" }];',
      "src/app/(dashboard)/overview/page.tsx": page,
      "src/app/admin/metrics/page.tsx": page,
    });
    expect(checkReachability(root)).toEqual([]);
  });
});

describe("review fixes", () => {
  test("a dash in a regex literal or code passes", () => {
    const root = project({
      "src/app/a/page.tsx":
        'const t = s.replace(/[\u2013\u2014]/g, ",");\nconst P = () => <p>{t}</p>;',
    });
    expect(checkNoDashes(root)).toEqual([]);
  });

  test("a commented-out parent link fails", () => {
    const root = project({
      "src/constants/nav.ts": NAV_FILE(`
  "/overview/export": { parent: "/overview", file: "src/app/(dashboard)/overview/page.tsx" },`),
      "src/app/(dashboard)/overview/page.tsx":
        'const P = () => null;\n// <a href="/overview/export">x</a>',
      "src/app/(dashboard)/overview/export/page.tsx": page,
    });
    expect(messages(checkReachability(root))).toEqual([
      expect.stringMatching(/no link/),
    ]);
  });

  test("intercepting segments stay in the route", () => {
    expect(routeOf("src/app/feed/(..)photo/[id]/page.tsx")).toBe(
      "/feed/(..)photo/[id]",
    );
    expect(routeOf("src/app/(dashboard)/records/[id]/page.tsx")).toBe(
      "/records/[id]",
    );
  });

  test("a one-line PARENT_LINKED is read", () => {
    const root = project({
      "src/constants/nav.ts":
        'export const NAV = [{ href: "/overview", label: "O" }];\nexport const PARENT_LINKED = { "/overview/export": { parent: "/overview", file: "src/app/(dashboard)/overview/page.tsx" } };',
      "src/app/(dashboard)/overview/page.tsx":
        'const P = () => <a href="/overview/export">x</a>;',
      "src/app/(dashboard)/overview/export/page.tsx": page,
    });
    expect(checkReachability(root)).toEqual([]);
  });
});
