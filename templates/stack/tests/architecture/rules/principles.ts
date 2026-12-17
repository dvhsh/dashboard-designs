/**
 * @file principles.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description UI principle rules. one-primary: a page holds at most one primary-styled
 *   action (visual hierarchy). banner-blindness: no alert-toned notice placed directly in a
 *   layout or page; put it beside what it is about.
 * @whererun [SERVER]
 */

import { violation } from "./design";
import { read, sourceFiles, stripComments, type Violation } from "./files";

const CLASS = /className=(?:"([^"]*)"|\{`([^`]*)`\})/g;
const token = (name: string) => new RegExp(`(?<![\\w/-])${name}(?![\\w/-])`);
const BG = token("bg-accent");
const FG = token("text-accent-fg");
const PAGE = /(?:^|\/)page\.tsx$/;
const FRAME = /(?:^|\/)(?:page|layout)\.tsx$/;
const ALERT = /role=["']alert["']|<InlineNotice\b[^>]*tone=["']danger["']/;

/**
 * At most one primary action (the bg-accent text-accent-fg pair) per page file.
 * @param root Project root.
 */
export const checkOnePrimary = (root: string): Violation[] =>
  sourceFiles(root, "src/app", /\.tsx$/)
    .filter((file) => PAGE.test(file))
    .flatMap((file) => {
      const source = stripComments(read(root, file));
      const count = [...source.matchAll(CLASS)]
        .map((m) => m[1] ?? m[2] ?? "")
        .filter((cls) => BG.test(cls) && FG.test(cls)).length;
      return count > 1
        ? [
            violation(
              "one-primary",
              file,
              `${count} primary actions: keep one, make the rest border or ghost`,
            ),
          ]
        : [];
    });

/**
 * No role="alert" or danger InlineNotice written directly in a layout or page.
 * @param root Project root.
 */
export const checkBannerBlindness = (root: string): Violation[] =>
  sourceFiles(root, "src/app", /\.tsx$/)
    .filter((file) => FRAME.test(file))
    .filter((file) => ALERT.test(stripComments(read(root, file))))
    .map((file) =>
      violation(
        "banner-blindness",
        file,
        "alert-toned notice in a layout or page: put the notice beside what it is about",
      ),
    );
