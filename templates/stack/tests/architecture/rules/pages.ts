/**
 * @file pages.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The default pages every app ships: sign-in, register, invite, settings, security,
 * 404, and the two error pages.
 * @whererun [SERVER]
 */

import { existsSync } from "node:fs";
import path from "node:path";
import { violation } from "./design";
import { sourceFiles, type Violation } from "./files";
import { routeOf } from "./governance";

/** Routes that must have a page. */
const ROUTES = [
  "/sign-in",
  "/register",
  "/invite",
  "/forgot-password",
  "/reset-password",
  "/lost-passkey",
  "/add-passkey",
  "/verify-2fa",
  "/setup-2fa",
  "/settings",
  "/settings/security",
];
/** Special files that must exist at the app root. */
const FILES = [
  "src/app/global-not-found.tsx",
  "src/app/[locale]/not-found.tsx",
  "src/app/[locale]/error.tsx",
  "src/app/global-error.tsx",
];

/**
 * Every default page exists (`dashboard-pages`). Route groups do not matter.
 * @param root Project root.
 */
export const checkDefaultPages = (root: string): Violation[] => {
  const routes = new Set(sourceFiles(root, "src/app", /\/page\.tsx$/).map(routeOf));
  return [
    ...FILES.filter((file) => !existsSync(path.join(root, file))).map((file) =>
      violation("default-pages", file, `missing ${file}: copy it from the template`),
    ),
    ...ROUTES.filter((route) => !routes.has(route)).map((route) =>
      violation("default-pages", "src/app", `no page serves ${route}: copy it from the template`),
    ),
  ];
};
