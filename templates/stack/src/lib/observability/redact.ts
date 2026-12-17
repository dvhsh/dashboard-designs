/**
 * @file redact.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Deep redaction for logs and reports: censors sensitive keys, scrubs strings, never throws.
 * @whererun [SERVER]
 */

import { REDACT_CENSOR, REDACT_KEYS } from "@/constants/observability";
import { scrubSecrets } from "@/utils/scrub-secrets";

/** Subtrees deeper than this become `"[Truncated]"`. */
const MAX_DEPTH = 12;

/**
 * True when `key` names a field that must never reach a log line.
 * @param key Object key.
 */
export const isSensitiveKey = (key: string): boolean =>
  REDACT_KEYS.has(key.toLowerCase().replace(/[-_]/g, ""));

type Seen = WeakSet<object>;

const walkEntries = (
  entries: Iterable<[string, unknown]>,
  seen: Seen,
  depth: number,
  out: Record<string, unknown> = {},
): Record<string, unknown> => {
  for (const [key, value] of entries) {
    out[key] = isSensitiveKey(key) ? REDACT_CENSOR : guarded(value, seen, depth + 1);
  }
  return out;
};

const walk = (value: unknown, seen: Seen, depth: number): unknown => {
  if (typeof value === "string") return scrubSecrets(value);
  if (value === null || typeof value !== "object") return value;
  if (value instanceof Date) return value;
  if (ArrayBuffer.isView(value) || value instanceof ArrayBuffer)
    return `[Binary ${value.byteLength} bytes]`;
  if (value instanceof URL) return scrubSecrets(value.href);
  if (value instanceof RegExp) return String(value);
  if (seen.has(value)) return "[Circular]";
  if (depth >= MAX_DEPTH) return "[Truncated]";
  seen.add(value);
  try {
    if (Array.isArray(value)) return value.map((item) => guarded(item, seen, depth + 1));
    if (value instanceof Set) return [...value].map((item) => guarded(item, seen, depth + 1));
    if (value instanceof Map)
      return walkEntries(
        [...value].map(([k, v]): [string, unknown] => [String(k), v]),
        seen,
        depth,
      );
    if (value instanceof Error) {
      const out: Record<string, unknown> = {
        name: value.name,
        message: scrubSecrets(value.message),
      };
      if (value.stack) out.stack = scrubSecrets(value.stack);
      walkEntries(Object.entries(value), seen, depth, out);
      if (value.cause !== undefined) out.cause = guarded(value.cause, seen, depth + 1);
      return out;
    }
    return walkEntries(Object.entries(value), seen, depth);
  } finally {
    seen.delete(value);
  }
};

/** One value; anything that throws while being read (a getter, a proxy) is censored. */
const guarded = (value: unknown, seen: Seen, depth: number): unknown => {
  try {
    return walk(value, seen, depth);
  } catch {
    // The redactor must never throw: censor what cannot be read.
    return REDACT_CENSOR;
  }
};

/**
 * A redacted, JSON-safe copy of `value`; the input is never changed. Strings are scrubbed,
 * sensitive keys censored, cycles become `"[Circular]"`, binary becomes `[Binary n bytes]`.
 * Never throws.
 * @param value Anything about to be logged.
 */
export const redactObject = <T>(value: T): T => guarded(value, new WeakSet(), 0) as T;
