/**
 * @file retry.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Retry a transaction on write conflicts, with growing jittered pauses.
 * @whererun [SERVER]
 */

import { AppError } from "@/lib/errors";

/** Attempts before a conflict is reported as AppError CONFLICT. */
export const MAX_ATTEMPTS = 5;

/** Options for {@link withRetry}. */
export type RetryOptions = {
  /** True for errors worth another attempt (write conflicts, deadlocks). */
  retryable: (error: unknown) => boolean;
  attempts?: number;
  /** Wait before the next attempt. Injectable for tests. */
  pause?: (attempt: number) => Promise<void>;
};

const jitter = (attempt: number): Promise<void> =>
  new Promise((resolve) => setTimeout(resolve, 5 + Math.random() * 20 * attempt));

/**
 * Run `work`, retrying retryable errors. Other errors are thrown at once.
 * @param work The transaction body.
 * @param options What to retry and how often.
 * @throws AppError CONFLICT when every attempt conflicted.
 */
export const withRetry = async <R>(
  work: () => Promise<R>,
  { retryable, attempts = MAX_ATTEMPTS, pause = jitter }: RetryOptions,
): Promise<R> => {
  for (let attempt = 1; ; attempt++) {
    try {
      return await work();
    } catch (error) {
      if (!retryable(error)) throw error;
      if (attempt >= attempts) throw new AppError("CONFLICT");
      await pause(attempt);
    }
  }
};
