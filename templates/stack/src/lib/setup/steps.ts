/**
 * @file steps.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description First-run setup steps for the overview checklist: the step shape and where the
 *   browser reads them. The stack has no accounts, so no URL and no checklist; a data tier
 *   replaces this file and serves the steps from /api/setup-steps.
 * @whererun [SHARED]
 */

import type { Route } from "next";

/** One setup step. */
export type SetupStep = {
  /** Stable id. */
  id: string;
  /** What to do, as an imperative. */
  label: string;
  /** Where it is done. */
  href: Route;
  /** True when the thing exists. */
  done: boolean;
};

/** Where the browser reads the signed-in user's steps; null when the app has no accounts. */
export const SETUP_STEPS_URL: string | null = null;
