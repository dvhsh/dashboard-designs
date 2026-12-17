/**
 * @file passkey-enrolments.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description One-time tokens that let someone without a session register a passkey: at
 * password-less sign-up, and from an emailed recovery link.
 * @whererun [SERVER]
 */

import { defineCollection } from "@/lib/db/types";

/** Why the token was issued. */
export type EnrolPurpose = "signup" | "recover";

/** An enrolment. Only the token's hash is kept. */
export type Enrolment = {
  id: string;
  tokenHash: string;
  userId: string;
  purpose: EnrolPurpose;
  expiresAt: string;
  usedAt: string | null;
};

/** Enrolments by token hash. */
export const passkeyEnrolments = defineCollection<Enrolment>("passkey_enrolments", [
  { fields: ["tokenHash"], unique: true },
]);
