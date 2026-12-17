/**
 * @file backoff.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Reconnect delay with full jitter, so clients of a server that comes back do not
 *   all reconnect at once.
 * @whererun [SHARED]
 */

/**
 * Milliseconds to wait before reconnect attempt `attempt` (0 first): a random share of
 * `baseMs * 2^attempt`, never above `maxMs`.
 * @param attempt Failed attempts so far.
 * @param rule Base and ceiling, as `STREAM_BACKOFF`.
 * @param random Source of 0 to 1; injectable for tests.
 */
export const backoffDelay = (
  attempt: number,
  rule: { baseMs: number; maxMs: number },
  random: () => number = Math.random,
): number => random() * Math.min(rule.maxMs, rule.baseMs * 2 ** attempt);
