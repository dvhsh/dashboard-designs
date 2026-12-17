/**
 * @file env.test.ts
 * @author David Heffler (@dvhsh)
 * @created 2026-12-16
 * @description Tests that .env.example documents every env key with safe values.
 * @whererun [SERVER]
 */

import { describe, expect, test } from "vitest";
import { checkEnvExample } from "../../templates/stack/tests/architecture/rules/env";
import { project } from "../_helpers/project";

const envTs = `const schema = z.object({\n  NODE_ENV: z.enum(["a"]),\n  APP_URL: z.url(),\n  AUTH_SECRET: z.string().min(32),\n});`;
const example =
  "# Public URL of the app\nAPP_URL=http://localhost:3000\n# Session signing key, 32+ chars\nAUTH_SECRET=change-me-to-32-random-characters\n# Analytics site id\nNEXT_PUBLIC_SITE=\n";
const page = `const s = process.env.NEXT_PUBLIC_SITE;`;

describe("checkEnvExample", () => {
  test("documented keys pass", () => {
    expect(
      checkEnvExample(
        project({
          "src/lib/env.ts": envTs,
          ".env.example": example,
          "src/app/page.tsx": page,
        }),
      ),
    ).toEqual([]);
  });

  test("missing key fails", () => {
    const [v] = checkEnvExample(
      project({
        "src/lib/env.ts": envTs,
        ".env.example": "# x\nAPP_URL=x\n",
        "src/app/page.tsx": "",
      }),
    );
    expect(v?.message).toMatch(/AUTH_SECRET/);
  });

  test("key without a comment fails", () => {
    expect(
      checkEnvExample(
        project({
          "src/lib/env.ts": envTs,
          ".env.example": "APP_URL=x\n# k\nAUTH_SECRET=\n",
        }),
      )[0]?.message,
    ).toMatch(/APP_URL needs a comment/);
  });

  test("real-looking secret fails", () => {
    expect(
      checkEnvExample(
        project({
          "src/lib/env.ts": envTs,
          ".env.example":
            "# u\nAPP_URL=x\n# k\nAUTH_SECRET=s3cr3tValueFromProd123456789012\n",
        }),
      )[0]?.message,
    ).toMatch(/AUTH_SECRET looks like a real secret/);
  });
});
