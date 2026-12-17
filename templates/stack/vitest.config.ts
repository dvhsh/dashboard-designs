/**
 * @file vitest.config.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Vitest projects: node for logic, jsdom for components. Tests live in tests/.
 * @whererun [SERVER]
 */

import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

const src = fileURLToPath(new URL("./src", import.meta.url));

export default defineConfig({
  resolve: { alias: { "@": src } },
  test: {
    setupFiles: ["tests/_helpers/setup.ts"],
    projects: [
      {
        extends: true,
        test: {
          name: "node",
          environment: "node",
          include: ["tests/**/*.test.ts"],
          exclude: ["tests/components/**", "tests/fixtures/**"],
        },
      },
      {
        extends: true,
        test: {
          name: "dom",
          environment: "jsdom",
          include: ["tests/components/**/*.test.tsx"],
        },
      },
    ],
  },
});
