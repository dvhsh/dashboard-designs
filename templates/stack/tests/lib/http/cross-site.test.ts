/**
 * @file cross-site.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Cross-site guard refuses foreign Origin and Sec-Fetch-Site, allows the app itself.
 * @whererun [SERVER]
 */

import { describe, expect, test } from "vitest";
import { refuseCrossSite } from "@/lib/http/cross-site";

const APP = "https://dash.example.com";
const req = (headers: Record<string, string>) =>
  new Request("http://internal:3000/api/x", { method: "POST", headers });

describe("refuseCrossSite", () => {
  test.each<[Record<string, string>, string]>([
    [{}, "no headers (server-to-server)"],
    [{ origin: APP, "sec-fetch-site": "same-origin" }, "the app's public origin"],
    [{ origin: "http://internal:3000" }, "the request's own origin"],
    [{ "sec-fetch-site": "none" }, "typed in the address bar"],
  ])("allows %o (%s)", (headers) => {
    expect(refuseCrossSite(req(headers), APP)).toBeNull();
  });

  test.each<Record<string, string>>([
    { origin: "https://evil.com" },
    { "sec-fetch-site": "cross-site" },
    { "sec-fetch-site": "same-site" },
    { origin: "null" },
  ])("refuses %o with 403", (headers) => {
    expect(refuseCrossSite(req(headers), APP)?.status).toBe(403);
  });
});
