/**
 * @file run.db.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The job run: due jobs only, oldest first; results stored; failures retried with backoff then given up; unknown kinds fail; one job never stops the rest; leases keep a job to one run; old finished jobs are cleared.
 * @whererun [SERVER]
 */

import { beforeEach, describe, expect, test, vi } from "vitest";
import { jobs } from "@/lib/db/collections/jobs";
import type { Db } from "@/lib/db/types";
import { enqueue } from "@/lib/jobs/enqueue";
import {
  claimJob,
  JOB_LEASE_MS,
  JOB_RETRY_AFTER_MS,
  JOB_TIMEOUT_MS,
  runJobs,
} from "@/lib/jobs/run";
import { openTestDb } from "../../_helpers/test-db";

const T0 = new Date("2026-12-17T12:00:00Z");
let db: Db;
beforeEach(async () => {
  db = await openTestDb();
});

const at = (ms: number) => () => new Date(T0.getTime() + ms);
const get = async (id: string) => db.repo(jobs).findById(id);

describe("runJobs", () => {
  test("only due jobs run, oldest first, and results are stored", async () => {
    const order: string[] = [];
    const handlers = { "x.run": async (p: { n: string }) => (order.push(p.n), { done: p.n }) };
    const b = await enqueue("x.run", { n: "b" }, { db, now: at(1000) });
    const a = await enqueue("x.run", { n: "a" }, { db, now: at(0) });
    await enqueue(
      "x.run",
      { n: "later" },
      { db, now: at(0), runAt: new Date(T0.getTime() + 3_600_000) },
    );
    expect(await runJobs({ db, handlers: handlers as never, now: at(2000), limit: 10 })).toEqual({
      ran: 2,
    });
    expect(order).toEqual(["a", "b"]);
    expect(await get(a.id)).toMatchObject({ status: "done", result: { done: "a" } });
    expect((await get(b.id))?.status).toBe("done");
  });

  test("a failure retries with backoff, then gives up; an unknown kind fails at once", async () => {
    const handlers = { "x.run": async () => Promise.reject(new Error("boom")) };
    const job = await enqueue("x.run", {}, { db, now: at(0) });
    const odd = await enqueue("nope", {}, { db, now: at(0) });
    await runJobs({ db, handlers: handlers as never, now: at(0), limit: 10 });
    expect(await get(job.id)).toMatchObject({ status: "pending", attempts: 1, lastError: "boom" });
    expect((await get(job.id))?.runAt).toBe(at(JOB_RETRY_AFTER_MS[0] as number)().toISOString());
    expect((await get(odd.id))?.status).toBe("failed");
    let t = 0;
    for (const wait of JOB_RETRY_AFTER_MS) {
      t += wait;
      await runJobs({ db, handlers: handlers as never, now: at(t), limit: 10 });
    }
    expect((await get(job.id))?.status).toBe("failed");
  });

  test("one throwing job does not stop the rest", async () => {
    const handlers = {
      bad: async () => Promise.reject(new Error("x")),
      good: async () => "ok",
    };
    await enqueue("bad", {}, { db, now: at(0) });
    const good = await enqueue("good", {}, { db, now: at(1) });
    await runJobs({ db, handlers: handlers as never, now: at(10), limit: 10 });
    expect((await get(good.id))?.status).toBe("done");
  });

  test("two overlapping runs run a job once", async () => {
    const handler = vi.fn(async () => "ok");
    await enqueue("x.run", {}, { db, now: at(0) });
    await Promise.all([
      runJobs({ db, handlers: { "x.run": handler } as never, now: at(0), limit: 10 }),
      runJobs({ db, handlers: { "x.run": handler } as never, now: at(0), limit: 10 }),
    ]);
    expect(handler).toHaveBeenCalledTimes(1);
  });

  test("finished jobs older than a week go; pending ones stay", async () => {
    const old = await enqueue("x.run", {}, { db, now: at(0) });
    await db.repo(jobs).update(old.id, { status: "done", finishedAt: T0.toISOString() });
    const waiting = await enqueue(
      "x.run",
      {},
      { db, now: at(0), runAt: new Date(T0.getTime() + 30 * 86_400_000) },
    );
    await runJobs({ db, handlers: {} as never, now: at(8 * 86_400_000), limit: 10 });
    expect(await get(old.id)).toBeNull();
    expect(await get(waiting.id)).not.toBeNull();
  });

  test("a run working from an old view of the job cannot claim it after another run did", async () => {
    const job = await enqueue("x.run", {}, { db, now: at(0) });
    expect(await claimJob(db, job, at(0)())).not.toBeNull();
    expect(await claimJob(db, job, at(0)())).toBeNull();
  });

  test("a job that crashes its run counts the attempt and finally fails", async () => {
    const job = await enqueue("x.run", {}, { db, now: at(0) });
    let t = 0;
    for (let i = 0; i <= JOB_RETRY_AFTER_MS.length + 1; i++) {
      const fresh = await get(job.id);
      if (fresh?.status !== "pending") break;
      await claimJob(db, fresh, at(t)()); // the run dies here, leaving the claim behind
      t += JOB_LEASE_MS + 1;
    }
    await runJobs({ db, handlers: { "x.run": async () => "ok" } as never, now: at(t), limit: 10 });
    expect((await get(job.id))?.status).toBe("failed");
  });

  test("a handler that hangs past the time limit counts as a failure", async () => {
    const job = await enqueue("x.run", {}, { db, now: at(0) });
    await runJobs({
      db,
      handlers: { "x.run": () => new Promise(() => {}) } as never,
      now: at(0),
      limit: 10,
      timeoutMs: 50,
    });
    expect(await get(job.id)).toMatchObject({
      status: "pending",
      attempts: 1,
      lastError: "timeout",
    });
  }, 30_000);

  test("a run past its time budget starts nothing more", async () => {
    await enqueue("x.run", {}, { db, now: at(0) });
    expect(
      await runJobs({
        db,
        handlers: { "x.run": async () => "ok" } as never,
        now: at(0),
        budgetMs: -1,
      }),
    ).toEqual({ ran: 0 });
  });
});
