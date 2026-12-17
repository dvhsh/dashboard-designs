/**
 * @file route.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description POST /api/ai/summarize: summarize text with Workers AI.
 * @whererun [SERVER]
 */

import { summarizeRoute } from "@/lib/ai";

/** See summarizeRoute. */
export const POST = summarizeRoute();
