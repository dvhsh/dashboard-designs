/**
 * @file motion.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Motion checks: durations, easings and springs come from src/constants/motion.ts
 *   and theme.css, `motion` is imported only by src/components/shared/motion/, and one
 *   reduced-motion rule covers the app.
 * @whererun [SERVER]
 */

import { read, sourceFiles, stripComments, type Violation } from "./files";
import { classes, code, violation } from "./design";

const TOKENS = "src/constants/motion.ts";
const MOTION_DIR = "src/components/shared/motion/";
const THEME = "src/app/theme.css";

/** `duration-300`, `delay-75`, `ease-[...]`, `animate-(--x)`, `transition-all`. */
const RAW_CLASS =
  /^(?:(?:duration|delay)-\d+(?:\.\d+)?|(?:duration|delay|ease|animate)-[[(].*|transition-all)$/;

/** A number literal set as a timing or spring value: `duration: 0.3`, `stiffness: 200`. */
const RAW_NUMBER = /\b(duration|delay|stiffness|damping|bounce|mass)\s*:\s*-?(?:\d|\.\d)/g;

/**
 * Durations, easings and springs come from the motion tokens: no numeric or arbitrary motion
 * classes, no `transition-all`, no literal timing or spring numbers outside the tokens file.
 * @param root Project root.
 */
export const checkMotionValues = (root: string): Violation[] =>
  code(root)
    .filter((f) => f !== TOKENS)
    .flatMap((file) => {
      const source = read(root, file);
      const bad = classes(source)
        .filter(({ bare }) => RAW_CLASS.test(bare))
        .map(({ token }) =>
          violation("motion-values", file, `"${token}": use duration-fast/base/slow and ease-out`),
        );
      const numbers = [...stripComments(source, true).matchAll(RAW_NUMBER)].map((m) =>
        violation("motion-values", file, `literal ${m[1]}: use a token from ${TOKENS}`),
      );
      return [...bad, ...numbers];
    });

const IMPORT = /(?:from\s*|import\s*\(?\s*)["'](motion(?:\/[\w-]+)*|framer-motion)["']/g;

/**
 * `motion` is imported only by src/components/shared/motion/, so the provider and tokens apply
 * everywhere; `framer-motion` (the old name) not at all.
 * @param root Project root.
 */
export const checkMotionImports = (root: string): Violation[] =>
  code(root).flatMap((file) =>
    [...stripComments(read(root, file)).matchAll(IMPORT)]
      .filter((m) => m[1] === "framer-motion" || !file.startsWith(MOTION_DIR))
      .map((m) =>
        violation(
          "motion-imports",
          file,
          m[1] === "framer-motion"
            ? 'import "motion/react", not "framer-motion"'
            : `"${m[1]}" outside ${MOTION_DIR}: use a shared motion component`,
        ),
      ),
  );

/**
 * Exactly one `prefers-reduced-motion` rule in CSS, in theme.css.
 * @param root Project root.
 */
export const checkReducedMotion = (root: string): Violation[] => {
  const hits = sourceFiles(root, "src", /\.css$/).flatMap((file) =>
    (read(root, file).match(/prefers-reduced-motion/g) ?? []).map(() => file),
  );
  if (hits.length === 1 && hits[0] === THEME) return [];
  return [
    violation(
      "reduced-motion",
      THEME,
      `needs exactly one prefers-reduced-motion rule; found ${hits.length} (${hits.join(", ") || "none"})`,
    ),
  ];
};
