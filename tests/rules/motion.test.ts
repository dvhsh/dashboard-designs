/**
 * @file motion.test.ts
 * @author David Heffler (@dvhsh)
 * @created 2026-12-17
 * @description Tests the motion checks: token values only, motion imports in one place, one
 *   reduced-motion rule.
 * @whererun [SERVER]
 */

import { describe, expect, test } from "vitest";
import {
  checkMotionImports,
  checkMotionValues,
  checkReducedMotion,
} from "../../templates/stack/tests/architecture/rules/motion";
import { project } from "../_helpers/project";

const rules = (v: { rule: string }[]) => v.map((x) => x.rule);
const THEME =
  "@media (prefers-reduced-motion: reduce) { * { animation: none; } }";

describe("motion rules", () => {
  test("motion tokens pass", () => {
    const root = project({
      "src/app/a.tsx":
        'export const X = () => <div className="duration-base ease-out transition-transform" transition={{ ...SPRING_SNAPPY, delay: stagger(2) }} />;',
      "src/constants/motion.ts":
        "export const D = { duration: 0.12, stiffness: 500 };",
      "src/components/shared/motion/press.tsx":
        'import { motion } from "motion/react";',
      "src/app/theme.css": THEME,
    });
    expect(checkMotionValues(root)).toEqual([]);
    expect(checkMotionImports(root)).toEqual([]);
    expect(checkReducedMotion(root)).toEqual([]);
  });

  test("raw motion values fail", () => {
    const root = project({
      "src/app/a.tsx":
        'export const X = () => <div className="duration-300 hover:ease-[cubic-bezier(0,0,1,1)] transition-all delay-75" />;',
      "src/app/b.tsx":
        "export const t = { duration: 0.3 };\nexport const s = { type: 'spring', stiffness: 200, bounce: .2 };",
    });
    expect(rules(checkMotionValues(root))).toEqual(
      Array(7).fill("motion-values"),
    );
  });

  test("motion imports stay in shared/motion", () => {
    const root = project({
      "src/app/a.tsx": 'import { motion } from "motion/react";',
      "src/app/b.tsx": 'import { animate } from "motion";',
      "src/components/shared/motion/x.tsx":
        'import { motion } from "framer-motion";',
    });
    expect(checkMotionImports(root).map((v) => v.path)).toEqual([
      "src/app/a.tsx",
      "src/app/b.tsx",
      "src/components/shared/motion/x.tsx",
    ]);
  });

  test("exactly one reduced-motion block, in theme.css", () => {
    expect(
      rules(checkReducedMotion(project({ "src/app/theme.css": "a {}" }))),
    ).toEqual(["reduced-motion"]);
    const two = project({
      "src/app/theme.css": THEME,
      "src/app/other.css": THEME,
    });
    expect(rules(checkReducedMotion(two))).toEqual(["reduced-motion"]);
  });
});
