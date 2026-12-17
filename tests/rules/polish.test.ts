/**
 * @file polish.test.ts
 * @author David Heffler (@dvhsh)
 * @created 2026-12-17
 * @description Tests the polish rules: no thin text, a preview image, and no focus ring removed without a replacement.
 * @whererun [SERVER]
 */

import { describe, expect, test } from "vitest";
import {
  checkFocusRing,
  checkPreviewImage,
  checkThinText,
} from "../../templates/stack/tests/architecture/rules/polish";
import { project } from "../_helpers/project";

const paths = (vs: { path: string }[]) => vs.map((v) => v.path);

describe("thin-text rule", () => {
  test("thin, extra-light and light weights fail", () => {
    const root = project({
      "src/components/a.tsx":
        'export const A = () => <p className="font-thin text-xs" />;',
      "src/components/b.tsx":
        'export const B = () => <p className="font-extralight" />;',
      "src/app/c/page.tsx":
        'const C = () => <p className="text-sm font-light" />;',
    });
    expect(checkThinText(root).map((v) => v.rule)).toEqual([
      "thin-text",
      "thin-text",
      "thin-text",
    ]);
  });

  test("normal weights and a comment pass", () => {
    const root = project({
      "src/components/a.tsx":
        '// font-light reads thin\nexport const A = () => <p className="font-normal font-medium font-semibold" />;',
    });
    expect(checkThinText(root)).toEqual([]);
  });
});

describe("thin-text in CSS", () => {
  test("a light font-weight in a stylesheet fails", () => {
    const root = project({ "src/app/x.css": ".a { font-weight: 300; }" });
    expect(checkThinText(root).map((v) => v.rule)).toEqual(["thin-text"]);
  });
});

describe("preview-image rule", () => {
  test("no opengraph-image at the app root fails", () => {
    const root = project({
      "src/app/(dashboard)/overview/page.tsx": "const P = () => null;",
    });
    expect(paths(checkPreviewImage(root))).toEqual(["src/app"]);
  });

  test("a generated or a static image passes", () => {
    expect(
      checkPreviewImage(project({ "src/app/opengraph-image.tsx": "x" })),
    ).toEqual([]);
    expect(
      checkPreviewImage(project({ "src/app/opengraph-image.png": "x" })),
    ).toEqual([]);
    expect(
      checkPreviewImage(project({ "src/app/opengraph-image.jpeg": "x" })),
    ).toEqual([]);
  });
});

describe("focus-ring rule", () => {
  test("outline-none with no focus style on the same class list fails", () => {
    const root = project({
      "src/components/a.tsx":
        'export const A = () => <input className="border outline-none" />;',
    });
    expect(paths(checkFocusRing(root))).toEqual(["src/components/a.tsx"]);
  });

  test("a focus class that draws nothing, or outline-hidden, fails", () => {
    const root = project({
      "src/components/a.tsx":
        'export const A = () => <input className="outline-none focus:z-50" />;',
      "src/components/b.tsx":
        'export const B = () => <input className="outline-hidden focus:outline-none" />;',
    });
    expect(paths(checkFocusRing(root))).toEqual([
      "src/components/a.tsx",
      "src/components/b.tsx",
    ]);
  });

  test("a replacement on a nearby line of the same call passes", () => {
    const root = project({
      "src/components/a.tsx":
        'export const A = () => (\n  <input\n    className={cn(\n      "outline-none",\n      "focus-visible:ring-2",\n    )}\n  />\n);',
    });
    expect(checkFocusRing(root)).toEqual([]);
  });

  test("outline-none with a focus-visible replacement passes", () => {
    const root = project({
      "src/components/a.tsx":
        'export const A = () => <input className="outline-none focus-visible:border-accent" />;\n// outline-none',
      "src/components/b.tsx":
        'export const B = () => <input className="focus:ring-2 outline-none" />;',
    });
    expect(checkFocusRing(root)).toEqual([]);
  });
});
