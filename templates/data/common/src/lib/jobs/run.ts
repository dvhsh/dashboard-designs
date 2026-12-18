/**
 * @file run.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The job run: claims each due job atomically (only one run can win it), counts the attempt at the claim so a job that crashes its run still runs out of retries, gives each handler a time limit, stores the result or retries with backoff, and clears old finished jobs once an hour. One failing job never stops the rest.
 * @whererun [SERVER]
 */

import { type Job, jobs } from "@/lib/db/collections/jobs";
import type { Db, Json, Where } from "@/lib/db/types";
import { isJson } from "@/lib/jobs/enqueue";
import { JOB_HANDLERS, type JobHandlers } from "@/lib/jobs/handlers";
import { reportError } from "@/lib/observability/report-error";

/** Waits before each retry: 1 min, 5 min, 30 min, 2 h. Then the job fails. */
export const JOB_RETRY_AFTER_MS = [60_000, 300_000, 1_800_000, 7_200_000] as const;

/** How long a handler may run. Below the lease, so a slow job is never claimed twice. */
export const JOB_TIMEOUT_MS = 60_000;

/** How long a claim holds before another run may take the job. */
export const JOB_LEASE_MS = 120_000;

/** How long one run keeps starting jobs. */
export const RUN_BUDGET_MS = 25_000;

/** Finished jobs are kept this long. */
const KEEP_MS = 7 * 86_400_000;

/** The most pending jobs one run looks through. Beyond that, move to a real queue (skill). */
const SCAN_PAGES = 50;

/** Every row matching `where`, a bounded number of pages. */
const scan = async (db: Db, where: Where<Job>): Promise<Job[]> => {
  const found: Job[] = [];
  let after: string | undefined;
  for (let pages = 0; pages < SCAN_PAGES; pages++) {
    const page = await db.repo(jobs).findMany({ where, limit: 200, after });
    found.push(...page.items);
    if (!page.next) break;
    after = page.next;
  }
  return found;
};

/**
 * Claims a job as seen in `job`: atomic, so of two runs holding the same view only one wins.
 * The attempt is counted here, so a run that dies mid-job still uses one up.
 * @param db The database.
 * @param job The job as this run read it.
 * @param now The current time.
 * @returns The claimed job, or null when another run got there first.
 */
export const claimJob = (db: Db, job: Job, now: Date): Promise<Job | null> =>
  db.repo(jobs).updateIf(
    job.id,
    { status: "pending", lease: job.lease, runAt: job.runAt },
    {
      lease: crypto.randomUUID(),
      runAt: new Date(now.getTime() + JOB_LEASE_MS).toISOString(),
      attempts: job.attempts + 1,
    },
  );

/** Runs a handler, failing it with "timeout" past JOB_TIMEOUT_MS. */
const withTimeout = <R>(work: (signal: AbortSignal) => Promise<R>, ms: number): Promise<R> => {
  const controller = new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined;
  const limit = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      controller.abort();
      reject(new Error("timeout"));
    }, ms);
  });
  return Promise.race([work(controller.signal), limit]).finally(() => clearTimeout(timer));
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
  timeoutMs = JOB_TIMEOUT_MS,
  budgetMs = RUN_BUDGET_MS,
}: {
  db: Db;
  handlers?: JobHandlers;
  now?: () => Date;
  limit?: number;
  /** A handler's time limit; JOB_TIMEOUT_MS unless a test needs less. */
  timeoutMs?: number;
  /** Stop starting jobs after this long; the next run takes the rest. */
  budgetMs?: number;
}): Promise<{ ran: number }> => {
  const repo = db.repo(jobs);
  const at = now();
  // One indexed query: due jobs only, oldest first.
  const due = (
    await repo.findMany({
      where: { status: "pending" },
      atMost: { runAt: at.toISOString() },
      sortBy: "runAt",
      limit,
    })
  ).items;
  const started = Date.now();
  let ran = 0;
  for (const job of due) {
    // A wall-time budget, so a run ends well inside a minute and runs never pile up.
    if (Date.now() - started > budgetMs) break;
    try {
      const claimed = await claimJob(db, job, now());
      if (!claimed) continue;
      const finish = (patch: Partial<Job>) =>
        repo.updateIf(job.id, { lease: claimed.lease }, { ...patch, lease: null });
      const tooMany = claimed.attempts > JOB_RETRY_AFTER_MS.length + 1;
      const known = Object.hasOwn(handlers, job.kind);
      const handler = handlers[job.kind] as JobHandlers[string];
      if (!known || tooMany) {
        const lastError = known ? "gave up" : "unknown kind";
        await finish({ status: "failed", lastError, finishedAt: now().toISOString() });
        reportError("warn", new Error(lastError), { area: "jobs", jobId: job.id, kind: job.kind });
        continue;
      }
      try {
        const result =
          (await withTimeout(
            (signal) => handler(job.payload as never, { db, now, signal }),
            timeoutMs,
          )) ?? null;
        await finish({
          status: "done",
          result: isJson(result) ? (result as Json) : null,
          lastError: null,
          finishedAt: now().toISOString(),
        });
      } catch (error) {
        const wait = JOB_RETRY_AFTER_MS[claimed.attempts - 1];
        // Kept short: a provider's message can carry request details.
        const lastError = (error instanceof Error ? error.message : String(error)).slice(0, 500);
        if (wait === undefined) {
          await finish({ status: "failed", lastError, finishedAt: now().toISOString() });
          reportError("warn", error, { area: "jobs", jobId: job.id, kind: job.kind });
        } else await finish({ lastError, runAt: new Date(now().getTime() + wait).toISOString() });
      }
      ran++;
    } catch (error) {
      reportError("error", error, { area: "jobs", jobId: job.id, kind: job.kind });
    }
  }
  // Housekeeping once an hour, not on every minute's run.
  if (at.getUTCMinutes() === 0) {
    const cutoff = new Date(at.getTime() - KEEP_MS).toISOString();
    for (const status of ["done", "failed"] as const)
      for (const old of (await scan(db, { status })).filter(
        (j) => (j.finishedAt ?? j.createdAt) < cutoff,
      ))
        await repo.remove(old.id);
  }
  return { ran };
};
