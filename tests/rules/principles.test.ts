/**
 * @file principles.test.ts
 * @author David Heffler (@dvhsh)
 * @created 2026-12-17
 * @description Tests the principle rules: one primary action per page, and no alert-toned
 *   notice placed directly in a layout or page.
 * @whererun [SERVER]
 */

import { describe, expect, test } from "vitest";
import {
  checkBannerBlindness,
  checkOnePrimary,
} from "../../templates/stack/tests/architecture/rules/principles";
import { project } from "../_helpers/project";

const files = (v: { path: string }[]) => v.map((x) => x.path);
const PRIMARY = '<a className="bg-accent text-accent-fg px-4">Go</a>';

describe("one-primary", () => {
  test("two primary actions on a page fail", () => {
    const root = project({
      "src/app/a/page.tsx": `export default () => <>${PRIMARY}${PRIMARY}</>;`,
      "src/app/b/page.tsx": `export default () => <>${PRIMARY}</>;`,
    });
    expect(files(checkOnePrimary(root))).toEqual(["src/app/a/page.tsx"]);
  });

  test("tints and the fg token alone do not count, reversed order does", () => {
    const root = project({
      "src/app/a/page.tsx": `export default () => <><i className="bg-accent/20" /><i className="bg-accent-fg text-accent-fg" />${PRIMARY}</>;`,
      "src/app/b/page.tsx": `export default () => <><a className="text-accent-fg bg-accent" />${PRIMARY}</>;`,
    });
    expect(files(checkOnePrimary(root))).toEqual(["src/app/b/page.tsx"]);
  });

  test("hover variants do not count, a braced string does", () => {
    const root = project({
      "src/app/a/page.tsx": `export default () => <><a className="hover:bg-accent hover:text-accent-fg" /><a className="hover:bg-accent hover:text-accent-fg" />${PRIMARY}</>;`,
      "src/app/b/page.tsx": `export default () => <><a className={"bg-accent text-accent-fg"} />${PRIMARY}</>;`,
    });
    expect(files(checkOnePrimary(root))).toEqual(["src/app/b/page.tsx"]);
  });

  test("primary actions in component files are not counted", () => {
    const root = project({
      "src/components/x/form.tsx": `export const F = () => <>${PRIMARY}${PRIMARY}</>;`,
    });
    expect(checkOnePrimary(root)).toEqual([]);
  });
});

describe("banner-blindness", () => {
  test("role alert in a layout and a danger notice in a page fail, warning passes", () => {
    const root = project({
      "src/app/layout.tsx":
        'export default () => <div role="alert">Down</div>;',
      "src/app/a/page.tsx":
        'export default () => <InlineNotice tone="danger" title="x" />;',
      "src/app/b/page.tsx":
        'export default () => <InlineNotice tone="warning" title="x" />;',
      "src/components/x/n.tsx": 'export const N = () => <div role="alert" />;',
      "src/app/c/page.tsx":
        'export default () => <InlineNotice tone={"danger"} title="x" />;',
      "src/app/d/page.tsx":
        'export default () => <InlineNotice action={<B />} onDismiss={() => x} tone="danger" title="x" />;',
      "src/app/e/layout.tsx": 'export default () => <div role={"alert"} />;',
    });
    expect(files(checkBannerBlindness(root)).sort()).toEqual([
      "src/app/a/page.tsx",
      "src/app/c/page.tsx",
      "src/app/d/page.tsx",
      "src/app/e/layout.tsx",
      "src/app/layout.tsx",
    ]);
  });
});
