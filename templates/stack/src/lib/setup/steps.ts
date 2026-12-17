/**
 * @file steps.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description First-run setup steps for the overview checklist. Each step is done when the
 *   thing it asks for exists, never because someone ticked it. The stack has no accounts, so
 *   it has no steps; a data tier replaces this file.
 * @whererun [SERVER]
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

/** The signed-in user's setup steps. */
export const setupSteps = async (): Promise<SetupStep[]> => [];
