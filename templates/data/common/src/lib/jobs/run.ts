/**
 * @file run.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The job run: claims due jobs with a lease (so overlapping runs never run one twice at once), runs each, stores the result or retries with backoff, and clears old finished jobs. One failing job never stops the rest.
 * @whererun [SERVER]
 */

import { type Job, jobs } from "@/lib/db/collections/jobs";
import type { Db, Json, Where } from "@/lib/db/types";
import { JOB_HANDLERS, type JobHandlers } from "@/lib/jobs/handlers";
import { reportError } from "@/lib/observability/report-error";

/** Waits before each retry: 1 min, 5 min, 30 min, 2 h. Then the job fails. */
export const JOB_RETRY_AFTER_MS = [60_000, 300_000, 1_800_000, 7_200_000] as const;

/** How long a claim holds before another run may take the job. */
export const JOB_LEASE_MS = 120_000;

/** Finished jobs are kept this long. */
const KEEP_MS = 7 * 86_400_000;

/** Every row matching `where`, a bounded number of pages. */
const scan = async (db: Db, where: Where<Job>): Promise<Job[]> => {
  const found: Job[] = [];
  let after: string | undefined;
  for (let pages = 0; pages < 50; pages++) {
    const page = await db.repo(jobs).findMany({ where, limit: 200, after });
    found.push(...page.items);
    if (!page.next) break;
    after = page.next;
  }
  return found;
};

/**
 * Runs up to `limit` due jobs.
 * @param deps The database, handlers, clock and batch size.
 * @returns How many jobs ran.
 */
export const runJobs = async ({
  db,
  handlers = JOB_HANDLERS,
  now = () => new Date(),
  limit = 20,
}: {
  db: Db;
  handlers?: JobHandlers;
  now?: () => Date;
  limit?: number;
}): Promise<{ ran: number }> => {
  const repo = db.repo(jobs);
  const at = now();
  const due = (await scan(db, { status: "pending" }))
    .filter((j) => j.runAt <= at.toISOString())
    .sort((a, b) => a.runAt.localeCompare(b.runAt) || a.createdAt.localeCompare(b.createdAt))
    .slice(0, limit);
  let ran = 0;
  for (const job of due) {
    try {
      const lease = crypto.randomUUID();
      await repo.update(job.id, {
        lease,
        runAt: new Date(at.getTime() + JOB_LEASE_MS).toISOString(),
      });
      const claimed = await repo.findById(job.id);
      // Another run claimed it after us: it is theirs.
      if (!claimed || claimed.lease !== lease || claimed.status !== "pending") continue;
      const handler = handlers[job.kind];
      let patch: Partial<Job>;
      if (!handler) {
        patch = { status: "failed", lastError: "unknown kind", finishedAt: now().toISOString() };
      } else {
        try {
          const result = (await handler(job.payload as never, { db, now })) ?? null;
          patch = {
            status: "done",
            result: result as Json,
            lastError: null,
            finishedAt: now().toISOString(),
          };
        } catch (error) {
          const wait = JOB_RETRY_AFTER_MS[job.attempts];
          const lastError = error instanceof Error ? error.message : String(error);
          patch =
            wait === undefined
              ? {
                  status: "failed",
                  attempts: job.attempts + 1,
                  lastError,
                  finishedAt: now().toISOString(),
                }
              : {
                  attempts: job.attempts + 1,
                  lastError,
                  runAt: new Date(at.getTime() + wait).toISOString(),
                };
        }
      }
      // A run that overran its lease lost the job: its late outcome must not overwrite the newer run's.
      const still = await repo.findById(job.id);
      if (still?.lease !== lease) continue;
      await repo.update(job.id, { ...patch, lease: null });
      ran++;
    } catch (error) {
      reportError("error", error, { area: "jobs", jobId: job.id, kind: job.kind });
    }
  }
  const cutoff = new Date(at.getTime() - KEEP_MS).toISOString();
  for (const status of ["done", "failed"] as const)
    for (const old of (await scan(db, { status })).filter(
      (j) => (j.finishedAt ?? j.createdAt) < cutoff,
    ))
      await repo.remove(old.id);
  return { ran };
};
