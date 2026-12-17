/**
 * @file route.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description GET /api/setup-steps: the signed-in user's first-run steps for the overview
 *   checklist.
 * @whererun [SERVER]
 */

import { setupStepsRoute } from "@/lib/setup/load";

/** See setupStepsRoute. */
export const GET = setupStepsRoute();
