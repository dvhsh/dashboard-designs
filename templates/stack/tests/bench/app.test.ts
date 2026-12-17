/**
 * @file app.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The bench server port is free, never one already in use.
 * @whererun [SERVER]
 */

import { createServer, type Server } from "node:net";
import { describe, expect, test } from "vitest";
import { freePort } from "../../bench/lib/app";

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
