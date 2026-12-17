/**
 * @file boundaries.test.ts
 * @author David Heffler (@dvhsh)
 * @created 2026-12-16
 * @description Tests the import boundary rules between component tiers and lib.
 * @whererun [SERVER]
 */

import { describe, expect, test } from "vitest";
import { checkBoundaries } from "../../templates/stack/tests/architecture/rules/boundaries";
import { project } from "../_helpers/project";

const run = (files: Record<string, string>) => checkBoundaries(project(files));

describe("checkBoundaries", () => {
  test("good tiers pass", () => {
    expect(
      run({
        "src/components/ui/button.tsx": `import { cn } from "react";`,
        "src/components/shared/empty-state.tsx": `import { Button } from "@/components/ui/button";`,
        "src/components/users/user-table.tsx": `import { EmptyState } from "@/components/shared/empty-state";\nimport { Button } from "../ui/button";\nimport { x } from "./user-row";`,
        "src/lib/users.ts": `import { LIMIT } from "@/constants/limits";\nimport { slug } from "@/utils/slug";`,
        "src/app/page.tsx": `import { UserTable } from "@/components/users/user-table";`,
      }),
    ).toEqual([]);
  });

  test("area importing another area fails", () => {
    const [v] = run({
      "src/components/billing/invoice.tsx": `import { UserCard } from "@/components/users/user-card";`,
    });
    expect(v?.rule).toBe("area-isolation");
    expect(v?.path).toBe("src/components/billing/invoice.tsx");
    expect(v?.message).toMatch(/src\/components\/users\/user-card/);
    expect(v?.message).toMatch(/move it to shared\//);
  });

  test("relative cross-area import fails", () => {
    expect(
      run({
        "src/components/billing/invoice.tsx": `import { UserCard } from "../users/user-card";`,
      })[0]?.rule,
    ).toBe("area-isolation");
  });

  test("ui importing lib fails", () => {
    expect(
      run({
        "src/components/ui/button.tsx": `import { db } from "@/lib/db";`,
      })[0]?.rule,
    ).toBe("ui-is-leaf");
  });

  test("shared importing an area fails", () => {
    expect(
      run({
        "src/components/shared/card.tsx": `import { UserCard } from "@/components/users/user-card";`,
      })[0]?.rule,
    ).toBe("shared-uses-ui-only");
  });

  test("lib importing components fails", () => {
    expect(
      run({
        "src/lib/x.ts": `import { Button } from "@/components/ui/button";`,
      })[0]?.rule,
    ).toBe("lib-is-leaf");
  });

  test("utils importing lib fails", () => {
    expect(
      run({ "src/utils/x.ts": `import { db } from "@/lib/db";` })[0]?.rule,
    ).toBe("utils-constants-pure");
  });

  test("only the db adapter imports a database driver", () => {
    expect(
      run({
        "src/lib/db/adapter.ts": `import { Pool } from "pg";\nimport { MongoClient } from "mongodb";`,
      }),
    ).toEqual([]);
    const found = run({
      "src/lib/projects.ts": `import { MongoClient } from "mongodb";`,
      "src/app/api/x/route.ts": `import { Pool } from "pg";`,
      "src/lib/report.ts": `import { sql } from "drizzle-orm/sql";`,
      "src/lib/ok.ts": `import { x } from "pg-format-free";`,
    });
    expect(found.map((v) => [v.rule, v.path])).toEqual([
      ["db-driver-isolation", "src/app/api/x/route.ts"],
      ["db-driver-isolation", "src/lib/projects.ts"],
      ["db-driver-isolation", "src/lib/report.ts"],
    ]);
    expect(found[0]?.message).toMatch(/getDb\(\)/);
  });
});
