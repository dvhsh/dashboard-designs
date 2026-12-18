/**
 * @file enqueue.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Hands work to the background: stores a job for the cron run. A key makes it idempotent while a job with that key is pending.
 * @whererun [SERVER]
 */

import { type Job, jobs } from "@/lib/db/collections/jobs";
import type { Db, Json } from "@/lib/db/types";
import { AppError } from "@/lib/errors";

/**
 * True for values that survive JSON unchanged: no dates, classes, functions or NaN.
 * @param value Anything.
 */
export const isJson = (value: unknown): value is Json => {
  if (value === null || typeof value === "string" || typeof value === "boolean") return true;
  if (typeof value === "number") return Number.isFinite(value);
  if (Array.isArray(value)) return value.every(isJson);
  if (typeof value === "object" && Object.getPrototypeOf(value) === Object.prototype)
    return Object.values(value as object).every(isJson);
  return false;
};

/** Options for {@link enqueue}. */
export type EnqueueOptions = { db: Db; now?: () => Date; runAt?: Date; key?: string };

/**
 * Stores a job.
 * @param kind A key of JOB_HANDLERS.
 * @param payload Plain JSON: ids, not secrets.
 * @param options The database, clock, when to run, and an idempotency key (best effort: two
 *   enqueues racing with one key can both land, so handlers stay idempotent).
 * @returns The job (the pending one with that key, when there is one).
 */
export const enqueue = async (
  kind: string,
  payload: Json,
  { db, now = () => new Date(), runAt, key }: EnqueueOptions,
): Promise<Job> => {
  if (!isJson(payload)) throw new AppError("VALIDATION", "errors.jobPayload");
  const repo = db.repo(jobs);
  if (key) {
    const waiting = await repo.findOne({ key, status: "pending" });
    if (waiting) return waiting;
  }
  const at = now();
  return repo.insert({
    kind,
    payload,
    key: key ?? null,
    status: "pending",
    attempts: 0,
    runAt: (runAt ?? at).toISOString(),
    lease: null,
    lastError: null,
    result: null,
    createdAt: at.toISOString(),
    finishedAt: null,
  });
};
