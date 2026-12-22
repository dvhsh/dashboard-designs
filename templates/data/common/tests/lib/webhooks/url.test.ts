/**
 * @file url.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description A webhook URL must be public https: no private, loopback, link-local or metadata address however it is written, and no internal names.
 * @whererun [SERVER]
 */

import { describe, expect, test } from "vitest";
import { checkResolved, checkWebhookUrl } from "@/lib/webhooks/url";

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
    "https://100.64.0.1/",
    "https://198.18.0.1/",
    "https://198.19.0.1/",
    "https://198.51.100.7/",
    "https://224.0.0.1/",
    "https://[fe80::1]/",
    "https://[ff02::1]/",
    "https://user@hooks.example.com/",
    "https://:pw@hooks.example.com/",
    "not a url",
  ])("%s is refused", (url) => {
    expect(checkWebhookUrl(url, prod)).not.toBeNull();
  });
});

describe("the public side of each blocked range", () => {
  test.each([
    "https://100.63.0.1/",
    "https://100.128.0.1/",
    "https://172.15.0.1/",
    "https://172.32.0.1/",
    "https://198.20.0.1/",
    "https://223.255.255.1/",
    "https://[2606:4700::1111]/",
  ])("%s passes", (url) => {
    expect(checkWebhookUrl(url, prod)).toBeNull();
  });

  test("while developing, http is for this machine only", () => {
    expect(checkWebhookUrl("http://127.0.0.1:4000/", { production: false })).toBeNull();
    expect(checkWebhookUrl("http://hooks.example.com/", { production: false })).toBe(
      "webhooks.errors.https",
    );
  });
});

describe("checkResolved", () => {
  test("one private address among public ones refuses the host", () => {
    expect(checkResolved(["93.184.216.34", "127.0.0.1"])).toBe("webhooks.errors.private");
    expect(checkResolved(["2606:4700::1111", "::1"])).toBe("webhooks.errors.private");
  });

  test("an IPv6 address that cannot be read is refused", () => {
    expect(checkResolved(["fe80::1%en0"])).toBe("webhooks.errors.private");
    expect(checkResolved(["1:2:3"])).toBe("webhooks.errors.private");
  });

  test("public addresses, or none (not resolved), pass", () => {
    expect(checkResolved(["93.184.216.34", "2606:4700:0:0:0:0:0:1111"])).toBeNull();
    expect(checkResolved([])).toBeNull();
  });
});
