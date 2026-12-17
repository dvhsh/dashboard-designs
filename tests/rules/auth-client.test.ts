/**
 * @file auth-client.test.ts
 * @author David Heffler (@dvhsh)
 * @created 2026-12-17
 * @description Tests the auth-client-imports rule: only src/lib/auth/client.ts imports better-auth's
 * browser client.
 * @whererun [SERVER]
 */

import { describe, expect, test } from "vitest";
import { checkAuthClientImports } from "../../templates/stack/tests/architecture/rules/auth-client";
import { project } from "../_helpers/project";

const CLIENT = "src/lib/auth/client.ts";

describe("auth-client-imports rule", () => {
  test("the client file may import the browser client and the passkey client", () => {
    const body =
      'import { createAuthClient } from "better-auth/react";\nimport { passkeyClient } from "@better-auth/passkey/client";\n';
    expect(checkAuthClientImports(project({ [CLIENT]: body }))).toEqual([]);
  });

  test("any other file importing them fails", () => {
    const found = checkAuthClientImports(
      project({
        "src/components/auth/a.tsx":
          'import { createAuthClient } from "better-auth/client";\n',
        "src/components/auth/b.tsx":
          'import { passkeyClient } from "@better-auth/passkey/client";\n',
        "src/app/c.tsx": 'const x = await import("better-auth/react");\n',
      }),
    );
    expect(found.map((v) => v.rule)).toEqual([
      "auth-client-imports",
      "auth-client-imports",
      "auth-client-imports",
    ]);
  });

  test("server imports of better-auth pass", () => {
    expect(
      checkAuthClientImports(
        project({
          "src/lib/auth/auth.ts": 'import { betterAuth } from "better-auth";\n',
        }),
      ),
    ).toEqual([]);
  });
});
