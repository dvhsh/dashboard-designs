/**
 * @file service-worker.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The service worker script and its offline page.
 * @whererun [SERVER]
 */

import { describe, expect, test } from "vitest";
import { offlineHtml, serviceWorkerScript } from "@/lib/pwa/service-worker";

const app = {
  name: "Ops <Dash>",
  shortName: "Ops",
  description: "d",
  color: "#111111",
  textColor: "#eeeeee",
};

describe("offlineHtml", () => {
  test("escapes the app name", () => {
    const html = offlineHtml(app);
    expect(html).toContain("Ops &lt;Dash&gt;");
    expect(html).not.toContain("<Dash>");
  });

  test("uses the app's page and text colours", () => {
    const html = offlineHtml(app);
    expect(html).toContain("background:#111111");
    expect(html).toContain("color:#eeeeee");
  });
});

describe("serviceWorkerScript", () => {
  const script = serviceWorkerScript(app, "abc123");

  test("is stamped with the build version", () => {
    expect(script).toContain('const VERSION = "abc123"');
  });

  test("leaves non-GET and cross-origin requests alone", () => {
    expect(script).toContain('if (request.method !== "GET") return;');
    expect(script).toContain("if (url.origin !== self.location.origin) return;");
  });

  test("caches only hashed build files, never pages or API responses", () => {
    expect(script).toContain('url.pathname.startsWith("/_next/static/")');
    expect(script.match(/cache\.put\(/g)).toHaveLength(2);
    expect(script).not.toContain("/api/");
  });

  test("parses as JavaScript", () => {
    expect(() => new Function(script)).not.toThrow();
  });
});
