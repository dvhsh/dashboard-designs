/**
 * @file cloudflare-loader.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Tests the Cloudflare Images loader URLs: width, quality default, format=auto.
 * @whererun [SERVER]
 */

import { afterEach, describe, expect, test, vi } from "vitest";
import { cloudflareLoader } from "@/lib/images/cloudflare-loader";

afterEach(() => vi.unstubAllEnvs());

describe("cloudflare loader", () => {
  test("cloudflare loader url", () => {
    expect(cloudflareLoader({ src: "/a.png", width: 640 })).toBe(
      "/cdn-cgi/image/width=640,quality=75,format=auto/a.png",
    );
    expect(cloudflareLoader({ src: "b/c.jpg", width: 320, quality: 60 })).toBe(
      "/cdn-cgi/image/width=320,quality=60,format=auto/b/c.jpg",
    );
  });

  test("remote sources pass through whole", () => {
    expect(cloudflareLoader({ src: "https://x.dev/a.png", width: 64 })).toBe(
      "/cdn-cgi/image/width=64,quality=75,format=auto/https://x.dev/a.png",
    );
  });

  test("development serves the original file", () => {
    vi.stubEnv("NODE_ENV", "development");
    expect(cloudflareLoader({ src: "/a.png", width: 640 })).toBe("/a.png");
  });
});
