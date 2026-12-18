/**
 * @file page.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description /motion answers 404 unless MOTION_GALLERY is on, so no app ships it by accident.
 * @whererun [SERVER]
 */

import { afterEach, describe, expect, test, vi } from "vitest";

const load = async (flag?: string) => {
  vi.resetModules();
  if (flag === undefined) vi.stubEnv("MOTION_GALLERY", "");
  else vi.stubEnv("MOTION_GALLERY", flag);
  return (await import("@/app/[locale]/(dashboard)/motion/page")).default;
};

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("/motion", () => {
  test("404 without the flag", async () => {
    const Page = await load();
    expect(() => Page()).toThrow(/NEXT_HTTP_ERROR_FALLBACK;404/);
  });

  test("renders with MOTION_GALLERY=true", async () => {
    const Page = await load("true");
    expect(Page()).toBeTruthy();
  });
});
