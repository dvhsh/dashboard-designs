/**
 * @file query-client.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Tests the QueryClient factory: defaults, one client per server request, one in the browser.
 * @whererun [SERVER]
 */

import { afterEach, describe, expect, test, vi } from "vitest";
import { QUERY_STALE_MS } from "@/constants/performance";
import { getQueryClient, makeQueryClient } from "@/lib/query/query-client";

afterEach(() => vi.unstubAllGlobals());

describe("query client", () => {
  test("defaults", () => {
    expect(makeQueryClient().getDefaultOptions().queries?.staleTime).toBe(QUERY_STALE_MS);
    expect(QUERY_STALE_MS).toBe(30_000);
  });

  test("one client per request on the server", () => {
    vi.stubGlobal("window", undefined);
    expect(getQueryClient()).not.toBe(getQueryClient());
  });

  test("one client in the browser", () => {
    vi.stubGlobal("window", {});
    expect(getQueryClient()).toBe(getQueryClient());
  });
});
