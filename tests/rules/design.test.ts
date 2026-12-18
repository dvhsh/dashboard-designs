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

  test("classes inside template expressions and next to JSX apostrophes are checked", () => {
    const root = project({
      // "$" + "{" keeps the fixture's template placeholder out of this file's own strings.
      "src/app/a.tsx": `export const X = ({ x }: { x: boolean }) => <div className={\`flex ${"$"}{x ? "p-9" : "shadow-lg"}\`} />;`,
      "src/app/b.tsx":
        "export const X = () => (\n  <div>\n    <p>Don't</p>\n    <div className=\"p-9\" />\n    <p>It's</p>\n  </div>\n);",
    });
    expect(checkSpacingScale(root).map((v) => v.path)).toEqual([
      "src/app/a.tsx",
      "src/app/b.tsx",
    ]);
    expect(checkShadows(root).map((v) => v.message)).toEqual([
      'src/app/a.tsx: "shadow-lg": use shadow-1, shadow-2 or shadow-3',
    ]);
  });

  test("shadow colours pass; drop, inset and text shadows do not", () => {
    const root = project({
      "src/app/a.tsx": tsx("shadow-accent shadow-accent/20"),
      "src/app/b.tsx": tsx("drop-shadow-lg text-shadow-lg inset-shadow-sm"),
      "src/app/c.tsx": tsx("drop-shadow-[0_0_2px] basis-[3px] start-[3px]"),
    });
    expect(checkShadows(root).map((v) => v.path)).toEqual(
      Array(3).fill("src/app/b.tsx"),
    );
    expect(rules(checkArbitraryValues(root))).toEqual(
      Array(3).fill("arbitrary-values"),
    );
  });

  test("every spacing utility is on the scale", () => {
    const root = project({
      "src/app/a.tsx": tsx(
        "basis-9 start-9 end-9 indent-9 border-spacing-9 inset-s-9 basis-8",
      ),
    });
    expect(rules(checkSpacingScale(root))).toEqual(
      Array(6).fill("spacing-scale"),
    );
  });

  test("in-page anchors are not colours", () => {
    const root = project({
      "src/app/a.tsx":
        'export const X = () => <a href="#add" id="bad">x</a>;\nexport const l = { href: "#feed", to: "/docs#cafe" };',
    });
    expect(checkRawColors(root)).toEqual([]);
  });

  test("the fallback itself must be a skeleton; buttons may spin", () => {
    const root = project({
      "src/app/a.tsx":
        'export const A = () => <Suspense fallback={<Spinner />} key="skeleton"><B /></Suspense>;',
      "src/components/shared/submit-button.tsx": tsx("animate-spin"),
    });
    expect(checkSkeletons(root).map((v) => v.path)).toEqual(["src/app/a.tsx"]);
  });

  test("a layout may stream an invisible island with fallback={null}; pages may not", () => {
    const island =
      "export const L = () => <Suspense fallback={null}><RouteProgress /></Suspense>;";
    const root = project({
      "src/app/[locale]/layout.tsx": island,
      "src/app/[locale]/page.tsx": island,
      "src/app/[locale]/other/layout.tsx":
        "export const L = () => <Suspense><RouteProgress /></Suspense>;",
    });
    expect(checkSkeletons(root).map((v) => v.path)).toEqual([
      "src/app/[locale]/other/layout.tsx",
      "src/app/[locale]/page.tsx",
    ]);
  });
});
