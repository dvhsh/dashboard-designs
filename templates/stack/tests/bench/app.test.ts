/**
 * @file app.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The bench server port is free, never one already in use, and every bench context
 *   gets the cookies and blocks stream routes.
 * @whererun [SERVER]
 */

import { createServer, type Server } from "node:net";
import { describe, expect, test } from "vitest";
import { BLOCKED_ROUTE, freePort, prepareContext } from "../../bench/lib/app";

const listen = (port: number) =>
  new Promise<Server>((resolve, reject) => {
    const server = createServer();
    server.once("error", reject);
    server.listen(port, "127.0.0.1", () => resolve(server));
  });

describe("freePort", () => {
  test("returns a port that can be bound, and a different one while it is held", async () => {
    const first = await freePort();
    const held = await listen(first);
    const second = await freePort();
    expect(second).not.toBe(first);
    held.close();
  });
});

describe("prepareContext", () => {
  test("adds the bench cookie and aborts stream and session routes only", async () => {
    const calls: string[] = [];
    let pattern = /$^/;
    let handler: (r: { abort: () => Promise<void> }) => Promise<void> = async () => {};
    await prepareContext(
      {
        addCookies: async (cookies) => {
          calls.push(`cookies:${cookies.map((c) => c.name).join()}`);
        },
        route: async (url, h) => {
          pattern = url;
          handler = h;
        },
      },
      "http://localhost:1",
    );
    expect(calls).toEqual(["cookies:better-auth.session_token"]);
    expect(pattern).toBe(BLOCKED_ROUTE);
    expect(
      [
        "/api/activity/stream",
        "/api/activity/stream?after=4",
        "/api/activity",
        "/streams/x",
        "/docs/stream",
        "/api/setup-steps",
      ].map((u) => BLOCKED_ROUTE.test(`http://localhost:1${u}`)),
    ).toEqual([true, true, false, false, false, true]);
    let aborted = false;
    await handler({
      abort: async () => {
        aborted = true;
      },
    });
    expect(aborted).toBe(true);
  });
});
