/**
 * @file design.test.ts
 * @author David Heffler (@dvhsh)
 * @created 2026-12-17
 * @description Tests the design token checks: arbitrary values, raw colours, spacing scale,
 *   shadows and radii, skeletons.
 * @whererun [SERVER]
 */

import { describe, expect, test } from "vitest";
import {
  checkArbitraryValues,
  checkRawColors,
  checkShadows,
  checkSkeletons,
  checkSpacingScale,
} from "../../templates/stack/tests/architecture/rules/design";
import { project } from "../_helpers/project";

const tsx = (classes: string) =>
  `export const X = () => <div className="${classes}" />;`;
const rules = (v: { rule: string }[]) => v.map((x) => x.rule);

describe("design rules", () => {
  test("token classes pass", () => {
    const root = project({
      "src/app/x/page.tsx": `import { Suspense } from "react";
export const P = () => (
  <Suspense fallback={<CardSkeleton />}>
    <div className="p-4 gap-8 -mt-2 p-0 p-px w-full w-1/2 h-screen max-w-3xl grid-cols-12 z-10 opacity-50 text-lg bg-accent shadow-2 shadow-none rounded-full concentric md:p-5 hover:bg-secondary" />
  </Suspense>
);`,
      "src/app/manifest.ts": `export const m = { theme_color: "#ffffff" };`,
      "src/app/theme.css": ":root { --x: oklch(0.5 0 0); --y: #fff; }",
      "src/lib/x.ts": `export const id = "#1";`,
    });
    expect(checkArbitraryValues(root)).toEqual([]);
    expect(checkRawColors(root)).toEqual([]);
    expect(checkSpacingScale(root)).toEqual([]);
    expect(checkShadows(root)).toEqual([]);
    expect(checkSkeletons(root)).toEqual([]);
  });

  test("arbitrary values fail, with variants and in any string", () => {
    const bad = [
      tsx("md:p-[3px]"),
      tsx("hover:bg-[#fff]"),
      "export const X = () => <div className={cn(`rounded-[10px]`)} />;",
      tsx("text-(--x)"),
    ];
    const root = project(
      Object.fromEntries(bad.map((b, i) => [`src/app/a${i}.tsx`, b])),
    );
    expect(rules(checkArbitraryValues(root))).toEqual(
      Array(4).fill("arbitrary-values"),
    );
    const ui = project(
      Object.fromEntries(bad.map((b, i) => [`src/components/ui/a${i}.tsx`, b])),
    );
    expect(checkArbitraryValues(ui)).toEqual([]);
  });

  test("raw colours fail outside theme.css", () => {
    const root = project({
      "src/app/a.tsx": `export const X = () => <p style={{ color: "#fff" }} />;`,
      "src/app/b.tsx": `export const X = () => <path fill="rgb(0 0 0)" />;`,
      "src/app/other.css": "a { color: oklch(0.5 0 0); }",
    });
    expect(rules(checkRawColors(root))).toEqual(Array(3).fill("raw-colors"));
  });

  test("off-scale spacing fails", () => {
    const root = project({
      "src/app/a.tsx": tsx("p-9 !p-9 gap-0.5 w-64 -mt-10 p-8 -mt-8"),
    });
    expect(rules(checkSpacingScale(root))).toEqual(
      Array(5).fill("spacing-scale"),
    );
  });

  test("only elevation shadows and shared radii", () => {
    const root = project({
      "src/app/a.tsx": tsx("shadow shadow-xl dark:shadow-lg"),
      "src/app/x/page.tsx": tsx("rounded-lg"),
      "src/components/shared/card.tsx": tsx("rounded-lg"),
    });
    expect(rules(checkShadows(root))).toEqual(Array(4).fill("shadows"));
  });

  test("suspense needs a skeleton fallback and spinners stay in buttons", () => {
    const root = project({
      "src/app/a.tsx": "export const A = () => <Suspense><B /></Suspense>;",
      "src/app/b.tsx":
        "export const A = () => <Suspense fallback={null}><B /></Suspense>;",
      "src/app/c.tsx":
        "export const A = () => <Suspense\n  fallback={<Spinner />}><B /></Suspense>;",
      "src/app/d.tsx":
        "export const A = () => <Suspense\n  fallback={cardSkeleton}><B /></Suspense>;",
      "src/app/x/page.tsx": tsx("animate-spin"),
      "src/components/shared/loading-spinner.tsx":
        "export const LoadingSpinner = () => null;",
      "src/components/ui/button.tsx": tsx("animate-spin"),
    });
    expect(rules(checkSkeletons(root))).toEqual(Array(5).fill("skeletons"));
  });
});
