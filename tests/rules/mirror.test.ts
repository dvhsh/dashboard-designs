/**
 * @file mirror.test.ts
 * @author David Heffler (@dvhsh)
 * @created 2026-12-16
 * @description Tests that lib and utils modules have mirrored tests and no test is orphaned.
 * @whererun [SERVER]
 */

import { describe, expect, test } from "vitest";
import { checkTestMirror } from "../../templates/stack/tests/architecture/rules/mirror";
import { project } from "../_helpers/project";

describe("checkTestMirror", () => {
  test("mirrored modules pass", () => {
    expect(
      checkTestMirror(
        project({
          "src/lib/env.ts": "export function parseEnv() {}",
          "tests/lib/env.test.ts": "",
          "src/utils/slug.ts": "export const slug = (s: string) => s;",
          "tests/utils/slug.unicode.test.ts": "",
          "src/lib/types.ts": "export type A = string;",
          "tests/architecture/architecture.test.ts": "",
          "tests/_helpers/setup.ts": "",
          "src/components/users/user-table.tsx": "",
          "tests/components/users/user-table.test.tsx": "",
        }),
      ),
    ).toEqual([]);
  });

  test("missing test fails", () => {
    const [v] = checkTestMirror(
      project({
        "src/lib/cache/invalidate.ts": "export async function invalidate() {}",
      }),
    );
    expect(v?.rule).toBe("test-mirror");
    expect(v?.message).toMatch(/tests\/lib\/cache\/invalidate\.test\.ts/);
  });

  test("orphan test fails", () => {
    const [v] = checkTestMirror(project({ "tests/lib/gone.test.ts": "" }));
    expect(v?.path).toBe("tests/lib/gone.test.ts");
  });
});
