/**
 * @file vitest.config.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Vitest projects: unit (node), components (jsdom) and integration (*.db.test.ts, a real database). Tests live in tests/.
 * @whererun [SERVER]
 */

import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

const src = fileURLToPath(new URL("./src", import.meta.url));

export default defineConfig({
  resolve: { alias: { "@": src } },
  test: {
    setupFiles: ["tests/_helpers/setup.ts"],
    // A timezone west of UTC, so date bugs that hide in UTC show up.
    env: { TZ: "America/Los_Angeles" },
    // next-intl's ESM imports `next/navigation` without an extension, which Node cannot resolve;
    // inlining sends it through Vite's resolver instead.
    server: { deps: { inline: ["next-intl"] } },
    coverage: {
      provider: "v8",
      include: ["src/lib/**", "src/utils/**"],
      thresholds: { lines: 90, functions: 90, branches: 90, statements: 90 },
    },
    projects: [
      {
        extends: true,
        test: {
          name: "unit",
          environment: "node",
          include: ["tests/**/*.test.ts"],
          exclude: ["tests/components/**", "tests/fixtures/**", "tests/**/*.db.test.ts"],
        },
      },
      {
        extends: true,
        test: {
          name: "components",
          environment: "jsdom",
          include: ["tests/components/**/*.test.tsx"],
        },
      },
      {
        extends: true,
        test: {
          name: "integration",
          environment: "node",
          include: ["tests/**/*.db.test.ts"],
          // One database server for the whole run; the first start may download it.
          globalSetup: ["tests/_helpers/global-setup.ts"],
          hookTimeout: 120_000,
          // The first test in a file creates its schema; under a busy machine that outlasts 5 s.
          testTimeout: 30_000,
        },
      },
    ],
  },
});
