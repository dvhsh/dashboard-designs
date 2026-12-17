/**
 * @file mail.test.ts
 * @author David Heffler (@dvhsh)
 * @created 2026-12-17
 * @description Tests the mail-imports rule: only the Resend provider file imports the resend SDK.
 * @whererun [SERVER]
 */

import { describe, expect, test } from "vitest";
import { checkMailImports } from "../../templates/stack/tests/architecture/rules/mail";
import { project } from "../_helpers/project";

const PROVIDER = "src/lib/mail/resend.ts";
const sdk = 'import { Resend } from "resend";\n';

describe("mail-imports rule", () => {
  test("the provider file may import resend", () => {
    expect(checkMailImports(project({ [PROVIDER]: sdk }))).toEqual([]);
  });

  test("any other file importing resend fails, in every import form", () => {
    const found = checkMailImports(
      project({
        "src/app/(auth)/actions.ts": sdk,
        "src/lib/mail/other.ts": 'const m = await import("resend");\n',
        "src/lib/x.ts": 'export type { CreateEmailOptions } from "resend";\n',
      }),
    );
    expect(found.map((v) => v.rule)).toEqual([
      "mail-imports",
      "mail-imports",
      "mail-imports",
    ]);
    expect(found[0]?.message).toMatch(/src\/lib\/mail\/resend\.ts/);
  });

  test("a package that only starts with resend, and comments, pass", () => {
    expect(
      checkMailImports(
        project({
          "src/lib/a.ts":
            'import x from "resend-like";\n// import { Resend } from "resend";\n',
        }),
      ),
    ).toEqual([]);
  });
});
