/**
 * @file app.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Starts the production build for the bench: builds when there is none, runs next start on a free port with placeholder env, and waits until it answers.
 * @whererun [SERVER]
 */

import { type ChildProcess, spawn, spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { createServer } from "node:net";

const READY_TIMEOUT_MS = 60_000;

/**
 * Placeholder env, never secrets: env parsing wants these in production, and the benched pages
 * connect to none of them. Real values in the shell or .env files are overridden.
 */
const BENCH_ENV = {
  DATABASE_URL: "postgres://u:p@localhost:5432/x",
  REDIS_URL: "redis://localhost:6379",
  BETTER_AUTH_SECRET: "x".repeat(32),
  NEXT_TELEMETRY_DISABLED: "1",
};

/** A port nothing is listening on, chosen by the OS. */
export const freePort = (): Promise<number> =>
  new Promise((resolve, reject) => {
    const server = createServer();
    server.once("error", reject);
    server.listen(0, "127.0.0.1", () => {
      const address = server.address();
      const port = typeof address === "object" && address ? address.port : 0;
      server.close(() => resolve(port));
    });
  });

const waitUntilUp = async (url: string, child: ChildProcess): Promise<void> => {
  const deadline = Date.now() + READY_TIMEOUT_MS;
  while (Date.now() < deadline) {
    if (child.exitCode !== null) throw new Error(`next start exited with ${child.exitCode}`);
    try {
      await fetch(url, { redirect: "manual" });
      return;
    } catch {
      // not listening yet
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error(`next start did not answer within ${READY_TIMEOUT_MS} ms`);
};

/**
 * Cookies for every bench page: a placeholder session cookie gets past the sign-in redirect in
 * `src/proxy.ts`, which checks only that one exists. A page that verifies the session
 * (`requirePageUser`) needs a real seeded session instead.
 * @param url The app's base URL.
 */
export const benchCookies = (url: string) => [
  { name: "better-auth.session_token", value: "bench", url },
];

/** A running app the bench can visit. */
export type BenchApp = { url: string; stop: () => Promise<void> };

/**
 * Starts the app. Builds first when `.next/BUILD_ID` is missing or `build` is set.
 * @param options.build Force a fresh build.
 */
export const startApp = async ({ build = false }: { build?: boolean } = {}): Promise<BenchApp> => {
  const env = { ...process.env, ...BENCH_ENV };
  if (build || !existsSync(".next/BUILD_ID")) {
    const result = spawnSync("bunx", ["next", "build"], { env, stdio: "inherit" });
    if (result.status !== 0) throw new Error("next build failed");
  }
  const port = await freePort();
  const url = `http://127.0.0.1:${port}`;
  const child = spawn("bunx", ["next", "start", "-p", String(port)], {
    env: { ...env, APP_URL: url },
    stdio: "ignore",
  });
  try {
    await waitUntilUp(url, child);
  } catch (error) {
    child.kill();
    throw error;
  }
  return {
    url,
    stop: () =>
      new Promise((resolve) => {
        if (child.exitCode !== null) return resolve();
        child.once("exit", () => resolve());
        child.kill();
      }),
  };
};
