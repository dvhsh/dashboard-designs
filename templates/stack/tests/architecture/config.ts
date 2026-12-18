/**
 * @file config.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description This app's architecture tables and allowlists. Entries need a reason; stale ones fail.
 * @whererun [SERVER]
 */

import { TARGET } from "@/constants/target";
import type { Allowlist } from "./rules/allowlist";
import { type BoundaryRule, HOUSE_BOUNDARIES } from "./rules/boundaries";

/** Import rules. Add app-specific rules after the house ones; never remove a house rule. */
export const BOUNDARIES: BoundaryRule[] = [...HOUSE_BOUNDARIES];

/** Every error boundary in src/app. Adding an error.tsx means adding it here. */
export const EXPECTED_BOUNDARIES = [
  "src/app/[locale]/error.tsx",
  "src/app/global-error.tsx",
  "src/app/[locale]/not-found.tsx",
];

// Allowlists: path to the reason it may break the rule. They only shrink.

/** Files allowed to drop an error without a comment. */
export const SWALLOWED: Allowlist = {};
/** Files allowed to use console. Only the Workers logger, which is the logger on Cloudflare. */
export const CONSOLE: Allowlist =
  TARGET === "cloudflare"
    ? {
        "src/lib/observability/logger.ts":
          "Workers Logs collects console output; this is the logger itself, with redaction",
      }
    : {};
/** lib and utils modules allowed to skip a mirrored test. */
export const TEST_MIRROR: Allowlist = {};
/** Pages allowed to stream without a loading state. */
export const LOADING: Allowlist = {};
/** Files allowed to render raw form or dialog elements outside ui/. */
export const UI_PRIMITIVES: Allowlist = {};
/** Pages allowed to share a title with another page. */
export const DUPLICATE_TITLES: Allowlist = {};
