/**
 * @file motion.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Motion tokens: CSS and TS agree, springs never bounce, stagger caps, one
 *   reduced-motion rule that spares button spinners.
 * @whererun [SERVER]
 */

import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, test } from "vitest";
import {
  DURATION,
  EASE_IN_OUT,
  EASE_OUT,
  EXPRESSIVE,
  exitDuration,
  POPOVER_SCALE,
  SPRING_LAYOUT,
  SPRING_SNAPPY,
  STAGGER_MAX_STEPS,
  STAGGER_STEP,
  stagger,
} from "@/constants/motion";

const css = readFileSync(join(process.cwd(), "src/app/theme.css"), "utf8");

describe("motion tokens", () => {
  test("css tokens equal ts tokens", () => {
    const ms = (n: number) => Number(new RegExp(`--duration-${n}:\\s*(\\d+)ms`).exec(css)?.[1]);
    expect([ms(1), ms(2), ms(3)]).toEqual([120, 190, 310]);
    expect([DURATION.fast, DURATION.base, DURATION.slow].map((s) => Math.round(s * 1000))).toEqual([
      ms(1),
      ms(2),
      ms(3),
    ]);
    const ease = /--ease-out:\s*cubic-bezier\(([^)]+)\)/.exec(css)?.[1];
    expect(ease?.split(",").map(Number)).toEqual(EASE_OUT);
  });

  test("move curve matches css", () => {
    const ease = /--ease-move:\s*cubic-bezier\(([^)]+)\)/.exec(css)?.[1];
    expect(ease).toBeDefined();
    expect(ease?.split(",").map(Number)).toEqual(EASE_IN_OUT);
  });

  test("exits are one golden step shorter", () => {
    expect(exitDuration(DURATION.base)).toBe(0.118);
    expect(exitDuration(DURATION.slow)).toBe(0.192);
  });

  test("popovers start at 0.95", () => {
    expect(POPOVER_SCALE).toBe(0.95);
  });

  test("expressive spring bounces, within reason", () => {
    const { damping, stiffness, mass } = EXPRESSIVE.spring;
    const ratio = damping / (2 * Math.sqrt(stiffness * mass));
    expect(ratio).toBeGreaterThanOrEqual(0.4);
    expect(ratio).toBeLessThanOrEqual(0.6);
    expect(EXPRESSIVE.duration).toBeLessThanOrEqual(0.6);
  });

  test("springs do not bounce", () => {
    for (const s of [SPRING_SNAPPY, SPRING_LAYOUT])
      expect(s.damping / (2 * Math.sqrt(s.stiffness * s.mass))).toBeGreaterThanOrEqual(1);
  });

  test("stagger caps", () => {
    expect(stagger(0)).toBe(0);
    expect(stagger(2)).toBeCloseTo(2 * STAGGER_STEP);
    expect(stagger(100)).toBe(stagger(STAGGER_MAX_STEPS));
  });

  test("one reduced-motion block that spares animate-spin", () => {
    const blocks = css.match(/@media \(prefers-reduced-motion: reduce\)/g) ?? [];
    expect(blocks).toHaveLength(1);
    const body = css.slice(css.indexOf("@media (prefers-reduced-motion: reduce)"));
    expect(body).toContain("*:not(.animate-spin)");
    expect(body).toMatch(/transition-duration:\s*0\.01ms/);
    expect(body).toMatch(/animation-duration:\s*0\.01ms/);
  });
});
