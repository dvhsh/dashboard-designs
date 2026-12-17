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
  "src/app/(auth)/invite/page.tsx": page,
  "src/app/(auth)/forgot-password/page.tsx": page,
  "src/app/(auth)/reset-password/page.tsx": page,
  "src/app/(auth)/lost-passkey/page.tsx": page,
  "src/app/(auth)/add-passkey/page.tsx": page,
  "src/app/(auth)/verify-2fa/page.tsx": page,
  "src/app/(auth)/setup-2fa/page.tsx": page,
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

  test("the password reset pages are required", () => {
    const { "src/app/(auth)/reset-password/page.tsx": _r, ...rest } = ALL;
    expect(
      checkDefaultPages(project(rest))
        .map((v) => v.message)
        .join(" "),
    ).toMatch(/\/reset-password/);
  });

  test("a page outside the expected route group still counts", () => {
    const { "src/app/(auth)/invite/page.tsx": _i, ...rest } = ALL;
    expect(
      checkDefaultPages(project({ ...rest, "src/app/invite/page.tsx": page })),
    ).toEqual([]);
  });
});
