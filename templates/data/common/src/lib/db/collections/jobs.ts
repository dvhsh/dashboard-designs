/**
 * @file jobs.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Background jobs: what to do, when, how it went. Payloads are stored in plain text: pass ids, never secrets.
 * @whererun [SERVER]
 */

import { defineCollection, type Json } from "@/lib/db/types";

/** One job. `key` makes enqueueing idempotent while the job is pending. */
export type Job = {
  id: string;
  kind: string;
  payload: Json;
  key: string | null;
  status: "pending" | "done" | "failed";
  attempts: number;
  runAt: string;
  lease: string | null;
  lastError: string | null;
  result: Json;
  createdAt: string;
  finishedAt: string | null;
};

/** Jobs, found by state and due time, and by key. */
export const jobs = defineCollection<Job>("jobs", [
  { fields: ["status", "runAt"] },
  { fields: ["key"] },
]);
