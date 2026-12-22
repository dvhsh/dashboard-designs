/**
 * @file commands.test.ts
 * @author David Heffler (@dvhsh)
 * @created 2026-12-17
 * @description Tests the command checks: global key listeners only in use-shortcut, shortcut ids
 *   that exist, and NAV hrefs that match a page.
 * @whererun [SERVER]
 */

import { describe, expect, test } from "vitest";
import {
  checkKeydownListeners,
  checkNavRoutes,
  checkShortcutIds,
} from "../../templates/stack/tests/architecture/rules/commands";
import { project } from "../_helpers/project";

const SHORTCUTS = `export const SHORTCUTS: Shortcut[] = [
  { id: "open-palette", keys: ["Mod", "K"], label: "Open", group: "G", scope: "global" },
  { id: "show-shortcuts", keys: ["?"], label: "Help", group: "G", scope: "global" },
];`;
const NAV = `export const NAV: NavItem[] = [{ href: "/overview", label: "Overview" }, { href: "/users/[id]", label: "User" }];`;

const base = {
  "src/constants/shortcuts.ts": SHORTCUTS,
  "src/constants/nav.ts": NAV,
  "src/app/(dashboard)/overview/page.tsx": "export default () => null;",
  "src/app/users/[userId]/page.tsx": "export default () => null;",
  "src/components/shared/use-shortcut.ts":
    'export const useShortcut = () => { document.addEventListener("keydown", on); };',
};
const all = (root: string) => [
  ...checkKeydownListeners(root),
  ...checkShortcutIds(root),
  ...checkNavRoutes(root),
];

describe("command rules", () => {
  test("the house patterns pass", () => {
    const root = project({
      ...base,
      "src/components/shared/a.tsx": `export const A = () => {
  useShortcut("open-palette", open);
  useCommandAction({ id: "x", label: "X", run, shortcut: "show-shortcuts" });
  // document.addEventListener("keydown", old);
  return <div onKeyDown={onKey} />;
};`,
    });
    expect(all(root)).toEqual([]);
  });

  test("a global key listener outside use-shortcut fails", () => {
    const root = project({
      ...base,
      "src/components/a.tsx": "window.addEventListener('keyup', on);",
      "src/components/b.tsx":
        "document.addEventListener(`keydown`, on, { capture: true });",
    });
    expect(checkKeydownListeners(root).map((v) => v.path)).toEqual([
      "src/components/a.tsx",
      "src/components/b.tsx",
    ]);
  });

  test("an unknown shortcut id fails", () => {
    const root = project({
      ...base,
      "src/components/a.tsx":
        'useShortcut("nope", on); useCommandAction({ shortcut: "gone" });',
    });
    expect(checkShortcutIds(root).map((v) => v.message)).toEqual([
      expect.stringContaining('"nope"'),
      expect.stringContaining('"gone"'),
    ]);
  });

  test("a NAV href with no page fails; groups and params match", () => {
    const root = project({
      ...base,
      "src/constants/nav.ts": `export const NAV = [{ href: "/overview", label: "O" }, { href: "/missing", label: "M" }];`,
    });
    expect(checkNavRoutes(root).map((v) => v.message)).toEqual([
      expect.stringContaining('"/missing"'),
    ]);
  });

  test("a page under [locale] serves the unprefixed href", () => {
    const root = project({
      "src/constants/nav.ts": `export const NAV = [{ href: "/overview", label: "O" }, { href: "/missing", label: "M" }];`,
      "src/app/[locale]/page.tsx": "export default () => null;",
      "src/app/[locale]/(dashboard)/overview/page.tsx":
        "export default () => null;",
    });
    expect(checkNavRoutes(root).map((v) => v.message)).toEqual([
      expect.stringContaining('"/missing"'),
    ]);
  });

  test("other listeners are allowed", () => {
    const root = project({
      ...base,
      "src/components/a.tsx": 'window.addEventListener("resize", on);',
    });
    expect(checkKeydownListeners(root)).toEqual([]);
  });

  test("more global listener forms fail", () => {
    const root = project({
      ...base,
      "src/components/a.tsx": 'globalThis.addEventListener("keydown", on);',
      "src/components/b.tsx": 'document.body.addEventListener("keyup", on);',
      "src/components/c.tsx": "window.onkeydown = on;",
    });
    expect(checkKeydownListeners(root)).toHaveLength(3);
  });

  test("catch-alls and parallel slots match like Next", () => {
    const root = project({
      ...base,
      "src/constants/nav.ts":
        'export const NAV = [{ href: "/docs", label: "D" }, { href: "/docs/a/b", label: "D" }, { href: "/files", label: "F" }, { href: "/team", label: "T" }];',
      "src/app/docs/[[...slug]]/page.tsx": "export default () => null;",
      "src/app/files/[...path]/page.tsx": "export default () => null;",
      "src/app/@modal/team/page.tsx": "export default () => null;",
    });
    expect(checkNavRoutes(root).map((v) => v.message)).toEqual([
      expect.stringContaining('"/files"'),
    ]);
  });
});

describe("nav-routes with a target nav", () => {
  test("a target nav href with no page fails", () => {
    const vs = checkNavRoutes(
      project({
        "src/constants/nav.ts":
          'export const NAV = [{ href: "/overview", label: "O" }];',
        "src/constants/target-nav.ts":
          'export const TARGET_NAV = [{ href: "/gone", label: "G" }];',
        "src/app/overview/page.tsx": "export default () => null;",
      }),
    );
    expect(vs.map((v) => v.message)).toEqual([expect.stringMatching(/\/gone/)]);
  });
});
