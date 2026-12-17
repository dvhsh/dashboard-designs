/**
 * @file cloudflare.test.ts
 * @author David Heffler (@dvhsh)
 * @created 2026-12-17
 * @description Tests the Cloudflare isolation rules.
 * @whererun [SERVER]
 */

import { describe, expect, test } from "vitest";
import {
  checkCloudflareIsolation,
  checkNoNodeOnlyOnWorkers,
} from "../../templates/stack/tests/architecture/rules/cloudflare";
import { project } from "../_helpers/project";

const opennext =
  'import { getCloudflareContext } from "@opennextjs/cloudflare";\n';

describe("checkCloudflareIsolation", () => {
  test("the bindings module may import OpenNext", () => {
    expect(
      checkCloudflareIsolation(
        project({ "src/lib/cloudflare/env.ts": opennext }),
      ),
    ).toEqual([]);
  });

  test("any other file importing OpenNext or cloudflare: modules fails", () => {
    const found = checkCloudflareIsolation(
      project({
        "src/app/page.tsx": opennext,
        "src/lib/x.ts": 'import { env } from "cloudflare:workers";\n',
      }),
    );
    expect(found.map((v) => v.path).sort()).toEqual([
      "src/app/page.tsx",
      "src/lib/x.ts",
    ]);
    expect(found[0]?.rule).toBe("cloudflare-isolation");
  });
});

describe("checkNoNodeOnlyOnWorkers", () => {
  test("pino or redis in a Cloudflare app fails", () => {
    const found = checkNoNodeOnlyOnWorkers(
      project({
        "wrangler.jsonc": "{}",
        "src/lib/log.ts": 'import pino from "pino";\n',
        "src/lib/kv.ts": 'import { createClient } from "redis";\n',
      }),
    );
    expect(found.map((v) => v.path).sort()).toEqual([
      "src/lib/kv.ts",
      "src/lib/log.ts",
    ]);
  });

  test("the same imports in a Coolify app pass", () => {
    expect(
      checkNoNodeOnlyOnWorkers(
        project({ "src/lib/log.ts": 'import pino from "pino";\n' }),
      ),
    ).toEqual([]);
  });
});
