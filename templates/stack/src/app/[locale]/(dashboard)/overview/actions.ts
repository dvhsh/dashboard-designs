/**
 * @file actions.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Server actions for the overview: writes. Reads go through GET routes and the
 *   query cache, because Next runs server actions one at a time.
 * @whererun [SERVER]
 */

"use server";

import { archiveActivity } from "@/lib/sample/activity-data";

/**
 * Archives one activity event.
 * @param id The event's id.
 */
export const archiveEvent = async (id: string): Promise<void> => archiveActivity(id);
