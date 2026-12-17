/**
 * @file setup-section.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Reads the setup steps on the server and hands them to the checklist.
 * @whererun [SERVER]
 */

import { SetupChecklist } from "@/components/shared/setup-checklist";
import { setupSteps } from "@/lib/setup/steps";

/** The overview's setup checklist, filled from server state. */
export const SetupSection = async () => <SetupChecklist steps={await setupSteps()} />;
