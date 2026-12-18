/**
 * @file legal.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Which terms version each person accepted, and when (legal mode).
 * @whererun [SERVER]
 */

import { defineCollection } from "@/lib/db/types";

/** One person's latest acceptance; the id is the user id. */
export type LegalAcceptance = { id: string; version: string; acceptedAt: string };

/** Acceptances, one per person. */
export const legalAcceptances = defineCollection<LegalAcceptance>("legal_acceptances");
