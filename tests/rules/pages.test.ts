/**
 * @file pages.test.ts
 * @author David Heffler (@dvhsh)
 * @created 2026-12-17
 * @description Tests the default-pages rule: every default page exists, in any route group.
 * @whererun [SERVER]
 */

import { describe, expect, test } from "vitest";
import { checkDefaultPages } from "../../templates/stack/tests/architecture/rules/pages";
import { project } from "../_helpers/project";

const page = "export default () => null;";
const ALL = {
  "src/app/not-found.tsx": page,
  "src/app/error.tsx": page,
  "src/app/global-error.tsx": page,
  "src/app/(auth)/sign-in/page.tsx": page,
  "src/app/(auth)/register/page.tsx": page,
  "src/app/(auth)/invite/[token]/page.tsx": page,
  "src/app/(dashboard)/settings/page.tsx": page,
  "src/app/(dashboard)/settings/security/page.tsx": page,
};

describe("default-pages rule", () => {
  test("every default page present passes, whatever its route group", () => {
    expect(checkDefaultPages(project(ALL))).toEqual([]);
  });

  test("a missing page or error file fails, naming it", () => {
    const {
      "src/app/error.tsx": _e,
      "src/app/(auth)/register/page.tsx": _r,
      ...rest
    } = ALL;
    const found = checkDefaultPages(project(rest));
    expect(found.map((v) => v.rule)).toEqual([
      "default-pages",
      "default-pages",
    ]);
    expect(found.map((v) => v.message).join(" ")).toMatch(
      /error\.tsx.*\/register|\/register.*error\.tsx/,
    );
  });

  test("an invite page under another param name still counts", () => {
    const { "src/app/(auth)/invite/[token]/page.tsx": _i, ...rest } = ALL;
    const root = project({ ...rest, "src/app/invite/[code]/page.tsx": page });
    expect(checkDefaultPages(root)).toEqual([]);
  });
});
