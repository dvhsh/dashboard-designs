/**
 * @file app.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Starts the production build for the bench: builds when there is none, runs next start on a free port with placeholder env, and waits until it answers.
 * @whererun [SERVER]
 */

import { type ChildProcess, type SpawnOptions, spawn, spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { createServer } from "node:net";

const READY_TIMEOUT_MS = 60_000;

/**
 * Placeholder env, never secrets: env parsing wants these in production, and the benched pages
 * connect to none of them. Real values in the shell or .env files are overridden.
 */
const BENCH_ENV = {
  APP_URL: "http://localhost:3000",
  DATABASE_URL: "postgres://u:p@localhost:5432/x",
  REDIS_URL: "redis://localhost:6379",
  BETTER_AUTH_SECRET: "x".repeat(32),
  MAIL_DISABLED: "true",
  MOTION_GALLERY: "true",
  // The bench build serves the en-XA test language too, so bench:pseudo and the a11y run can visit it.
  I18N_PSEUDO: "bench",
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
 * Starts a command in its own process group, so `stop` ends it and everything it started
 * (`bunx` runs `next start`, which runs `next-server`).
 * @param command Program.
 * @param args Arguments.
 * @param options Spawn options; stdout is piped.
 */
export const spawnGroup = (command: string, args: string[], options: SpawnOptions) => {
  const child = spawn(command, args, {
    stdio: ["ignore", "pipe", "ignore"],
    ...options,
    detached: true,
  });
  /** Ask the group to stop; a process still running after `graceMs` (a server holding
   * keep-alive sockets ignores SIGTERM) is killed, so a bench always exits. */
  const stop = (graceMs = 5_000): Promise<void> =>
    new Promise((resolve) => {
      const pid = child.pid;
      if (child.exitCode !== null || child.signalCode !== null || !pid) return resolve();
      const signal = (name: NodeJS.Signals) => {
        try {
          process.kill(-pid, name);
        } catch {
          resolve(); // the group already ended
        }
      };
      const force = setTimeout(() => signal("SIGKILL"), graceMs);
      child.once("exit", () => {
        clearTimeout(force);
        resolve();
      });
      signal("SIGTERM");
    });
  return { child, stop };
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

/** Stream routes (`/api/…/stream`, with or without a query string); pages are never matched. */
export const STREAM_ROUTE = /\/api\/[^?]*\/stream(?:\?|$)/;

/** Routes that verify the session: the bench's placeholder cookie would hang them. */
export const SESSION_ROUTE = /\/api\/(?:setup-steps|notifications\/unread|workspaces)(?:\?|$)/;

/** Every route the bench blocks. */
export const BLOCKED_ROUTE = new RegExp(`${STREAM_ROUTE.source}|${SESSION_ROUTE.source}`);

/** The parts of a Playwright browser context the bench sets up. */
export type BenchContext = {
  addCookies: (cookies: ReturnType<typeof benchCookies>) => Promise<void>;
  route: (
    url: RegExp,
    handler: (route: { abort: () => Promise<void> }) => Promise<void>,
  ) => Promise<unknown>;
};

/**
 * Readies a fresh context: the bench cookies, and every stream request blocked, with routes
 * that verify the session (the placeholder cookie would hang them). An open stream
 * keeps the network busy forever (so `networkidle` never comes) and adds rows mid-audit; blocked,
 * pages take their poll fallback and hold still. The speed bench therefore times pages in their
 * polling state, which loads the same first data as the live one.
 * @param context A new browser context.
 * @param url The app's base URL.
 */
export const prepareContext = async (context: BenchContext, url: string): Promise<void> => {
  await context.addCookies(benchCookies(url));
  await context.route(BLOCKED_ROUTE, (route) => route.abort());
};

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
  const { child, stop } = spawnGroup("bunx", ["next", "start", "-p", String(port)], {
    env: { ...env, APP_URL: url },
  });
  try {
    await waitUntilUp(url, child);
  } catch (error) {
    await stop();
    throw error;
  }
  return { url, stop };
};
