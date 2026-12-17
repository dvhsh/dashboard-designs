/**
 * @file invites.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Invite links and the one-time claims that make each usable once.
 * @whererun [SERVER]
 */

import { defineCollection } from "@/lib/db/types";

/** An invite. Only the token's hash is kept, so a leaked table cannot be redeemed. */
export type Invite = {
  id: string;
  tokenHash: string;
  /** The only email that may redeem it, or null for anyone holding the link. */
  email: string | null;
  role: string;
  createdBy: string;
  createdAt: string;
  expiresAt: string;
  usedAt: string | null;
  usedBy: string | null;
  revokedAt: string | null;
};

/** Invites by token hash. */
export const invites = defineCollection<Invite>("invites", [
  { fields: ["tokenHash"], unique: true },
  { fields: ["createdAt"] },
]);

/**
 * A claim on something that may happen once: an invite id, or `bootstrap` for the first account.
 * The unique `key` makes the second of two racing claims fail with CONFLICT.
 */
export type Claim = { id: string; key: string; at: string };

/** One row per thing claimed. */
export const inviteClaims = defineCollection<Claim>("invite_claims", [
  { fields: ["key"], unique: true },
]);
