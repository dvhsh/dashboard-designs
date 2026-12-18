/**
 * @file resolve.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Resolving a webhook host: a literal address resolves to itself, so the private-address check sees it.
 * @whererun [SERVER]
 */

import { expect, test } from "vitest";
import { resolveHost } from "@/lib/webhooks/resolve";

test("an address resolves to itself; a name that cannot resolve gives nothing", async () => {
  expect(await resolveHost("127.0.0.1")).toEqual(["127.0.0.1"]);
  expect(await resolveHost("no-such-host.invalid")).toEqual([]);
});
