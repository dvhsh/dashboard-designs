/**
 * @file handlers.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description What each kind of background job does. Add a kind here; enqueue it with enqueue(kind, payload). Handlers must be idempotent: a job runs at least once.
 * @whererun [SERVER]
 */

import type { Db, Json } from "@/lib/db/types";

/** What a handler gets besides its payload. */
export type JobContext = { db: Db; now: () => Date };

/** A handler: does the work, may answer a result to store. */
export type JobHandler = (payload: never, ctx: JobContext) => Promise<Json | void>;

/** Handlers by kind. */
export type JobHandlers = Record<string, JobHandler>;

/** The app's handlers. */
export const JOB_HANDLERS: JobHandlers = {};
