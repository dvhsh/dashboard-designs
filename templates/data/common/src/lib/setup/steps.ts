/**
 * @file steps.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description First-run setup steps for the overview checklist: the step shape and where the
 *   browser reads them. Safe in client code; the data side is load.ts.
 * @whererun [SHARED]
 */

import type { AppPath } from "@/i18n/navigation";

/** One setup step. */
export type SetupStep = {
  /** Stable id. */
  id: string;
  /** What to do, as an imperative. */
  label: string;
  /** Where it is done. */
  href: AppPath;
  /** True when the thing exists. */
  done: boolean;
};

/** Where the browser reads the signed-in user's steps. */
export const SETUP_STEPS_URL: string | null = "/api/setup-steps";
