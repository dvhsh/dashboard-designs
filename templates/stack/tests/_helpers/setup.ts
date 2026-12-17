/**
 * @file setup.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Global test setup: a valid env so modules that read it can load, and no network.
 * @whererun [SERVER]
 */

process.env.APP_URL ??= "http://localhost:3000";
process.env.DATABASE_URL ??= "postgres://test@localhost/test";
process.env.BETTER_AUTH_SECRET ??= "test-secret-test-secret-test-secret-00";
process.env.LOG_LEVEL ??= "silent";

// Tests never reach the network: inject a fetcher, or vi.stubGlobal("fetch", ...) in the test.
globalThis.fetch = async (input) => {
  throw new Error(`Network is off in tests: ${String(input)}. Inject a fetcher or stub fetch.`);
};
