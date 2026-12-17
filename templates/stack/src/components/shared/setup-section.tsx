/**
 * @file setup-section.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Reads the setup steps in the browser after the page loads, so the overview
 *   never waits on them, and hands them to the checklist. Nothing without accounts.
 * @whererun [CLIENT]
 */

"use client";

import { useQuery } from "@tanstack/react-query";
import { SetupChecklist } from "@/components/shared/setup-checklist";
import { queryKeys } from "@/lib/query/keys";
import { SETUP_STEPS_URL, type SetupStep } from "@/lib/setup/steps";

const load = async (signal: AbortSignal): Promise<SetupStep[]> => {
  if (!SETUP_STEPS_URL) return [];
  const res = await fetch(SETUP_STEPS_URL, { signal });
  if (!res.ok) return [];
  return ((await res.json()) as { steps: SetupStep[] }).steps;
};

/** The overview's setup checklist. */
export const SetupSection = () => {
  const { data } = useQuery({
    queryKey: queryKeys.setupSteps(),
    queryFn: ({ signal }) => load(signal),
    enabled: SETUP_STEPS_URL !== null,
  });
  return <SetupChecklist steps={data ?? []} />;
};
