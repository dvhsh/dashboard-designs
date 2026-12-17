/**
 * @file allowlist.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Allowlists that need a reason per entry and fail when stale.
 * @whererun [SERVER]
 */

import type { Violation } from "./files";

/** Path to the reason it may break a rule. Entries only ever get removed. */
export type Allowlist = Record<string, string>;

/**
 * Drop allowlisted violations, then report entries with no reason or no matching violation.
 * @param rule Rule name, for messages.
 * @param found Violations the rule reported.
 * @param allow Allowlist for this rule.
 * @returns Violations that still fail.
 */
export function applyAllowlist(
  rule: string,
  found: Violation[],
  allow: Allowlist = {},
): Violation[] {
  const kept = found.filter((v) => !(v.path in allow));
  const problems = Object.entries(allow).flatMap(
    ([path, reason]): Violation[] => {
      if (!reason.trim())
        return [
          {
            rule: "stale-allowlist",
            path,
            message: `${path} is allowlisted for ${rule} and needs a reason`,
          },
        ];
      if (!found.some((v) => v.path === path))
        return [
          {
            rule: "stale-allowlist",
            path,
            message: `${path} is allowlisted for ${rule} but no longer violates it: remove the entry`,
          },
        ];
      return [];
    },
  );
  return [...kept, ...problems];
}
