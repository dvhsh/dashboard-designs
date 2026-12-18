/**
 * @file url.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description A webhook URL must be public https: no private, loopback, link-local or metadata address however it is written, and no internal names.
 * @whererun [SERVER]
 */

import { describe, expect, test } from "vitest";
import { checkWebhookUrl } from "@/lib/webhooks/url";

const prod = { production: true };

describe("checkWebhookUrl", () => {
  test("public https passes", () => {
    expect(checkWebhookUrl("https://hooks.example.com/in", prod)).toBeNull();
  });

  test("http fails in production; localhost http is allowed while developing", () => {
    expect(checkWebhookUrl("http://hooks.example.com/in", prod)).toBe("webhooks.errors.https");
    expect(checkWebhookUrl("http://localhost:4000/in", { production: false })).toBeNull();
  });

  test.each([
    "https://10.0.0.1/",
    "https://172.16.5.4/",
    "https://192.168.1.1/",
    "https://127.0.0.1/",
    "https://169.254.169.254/latest",
    "https://0.0.0.0/",
    "https://[::1]/",
    "https://[fd00::1]/",
    "https://[::ffff:127.0.0.1]/",
    "https://2130706433/",
    "https://0x7f.0.0.1/",
    "https://localhost/",
    "https://db.internal/",
    "https://printer.local/",
    "https://app.localhost/",
    "https://localhost./",
    "https://db.internal./",
    "https://[::127.0.0.1]/",
    "https://[::ffff:0:7f00:1]/",
    "https://[2002:7f00:1::]/",
    "https://[64:ff9b::a00:1]/",
    "https://[2001:db8::1]/",
    "https://192.0.2.1/",
    "https://203.0.113.9/",
    "not a url",
  ])("%s is refused", (url) => {
    expect(checkWebhookUrl(url, prod)).not.toBeNull();
  });
});
