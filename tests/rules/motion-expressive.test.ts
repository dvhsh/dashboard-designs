/**
 * @file motion-expressive.test.ts
 * @author David Heffler (@dvhsh)
 * @created 2026-12-17
 * @description Tests the expressive fence: no expressive motion in data views, charts, records,
 *   tables or forms, and at most one expressive component per page.
 * @whererun [SERVER]
 */

import { describe, expect, test } from "vitest";
import { checkMotionValues } from "../../templates/stack/tests/architecture/rules/motion";
import { checkExpressiveFence } from "../../templates/stack/tests/architecture/rules/motion-expressive";
import { project } from "../_helpers/project";

const LIKE =
  'import { LikeButton } from "@/components/shared/motion/expressive/like-button";\n';
const CONFETTI =
  'import { useConfetti } from "@/components/shared/motion/expressive/confetti";\n';
const files = (v: { path: string }[]) => v.map((x) => x.path);

describe("motion-expressive", () => {
  test("expressive motion in a data view, a table or a form file fails", () => {
    const root = project({
      "src/components/data-views/x.tsx": `${LIKE}export const X = () => null;`,
      "src/components/overview/t.tsx": `${LIKE}export const T = () => <table />;`,
      "src/components/overview/f.tsx": `${LIKE}export const F = () => <form />;`,
      "src/components/overview/i.tsx": `${LIKE}import { Input } from "@/components/ui/input";\nexport const I = () => null;`,
    });
    expect(files(checkExpressiveFence(root)).sort()).toEqual([
      "src/components/data-views/x.tsx",
      "src/components/overview/f.tsx",
      "src/components/overview/i.tsx",
      "src/components/overview/t.tsx",
    ]);
  });

  test("a relative or dynamic expressive import in a data view fails too", () => {
    const root = project({
      "src/components/data-views/r.tsx":
        'import { Tilt } from "../shared/motion/expressive/tilt";\nexport const R = () => null;',
      "src/components/data-views/d.tsx":
        'export const load = () => import("@/components/shared/motion/expressive/confetti");',
    });
    expect(files(checkExpressiveFence(root)).sort()).toEqual([
      "src/components/data-views/d.tsx",
      "src/components/data-views/r.tsx",
    ]);
  });

  test("a page with two expressive components fails, one passes", () => {
    const root = project({
      "src/app/(dashboard)/a/page.tsx": `${LIKE}${CONFETTI}export default () => null;`,
      "src/app/(dashboard)/b/page.tsx": `${LIKE}export default () => null;`,
      "src/components/overview/hero.tsx": `${LIKE}export const Hero = () => <section />;`,
    });
    expect(files(checkExpressiveFence(root))).toEqual([
      "src/app/(dashboard)/a/page.tsx",
    ]);
  });

  test("ease-move is a token class", () => {
    const root = project({
      "src/app/a.tsx":
        'export const X = () => <div className="ease-move transition-transform" />;',
    });
    expect(checkMotionValues(root)).toEqual([]);
  });
});
