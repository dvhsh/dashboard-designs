import { defineConfig } from "vitest/config";

// Only the plugin's own tests. Template tests run inside generated apps.
export default defineConfig({
  test: { include: ["tests/**/*.test.ts"], exclude: ["tests/fixtures/**"] },
});
