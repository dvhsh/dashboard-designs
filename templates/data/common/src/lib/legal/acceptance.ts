/**
 * @file acceptance.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Terms acceptance in legal mode: recorded at sign-up with the age confirmation, and asked for again when the terms version changes.
 * @whererun [SERVER]
 */

import { legalAcceptances } from "@/lib/db/collections/legal";
import type { Db } from "@/lib/db/types";

type Deps = { db: Db; version: string; now?: () => Date };

/**
 * True when the person has not accepted the current terms.
 * @param userId The person.
 * @param deps The database and the current version.
 */
export const needsAcceptance = async (userId: string, { db, version }: Deps): Promise<boolean> =>
  (await db.repo(legalAcceptances).findById(userId))?.version !== version;

/**
 * Records that the person accepted the current terms.
 * @param userId The person.
 * @param deps The database, the version and the clock.
 */
export const acceptTerms = async (
  userId: string,
  { db, version, now = () => new Date() }: Deps,
): Promise<void> => {
  const repo = db.repo(legalAcceptances);
  const acceptedAt = now().toISOString();
  if (await repo.findById(userId)) await repo.update(userId, { version, acceptedAt });
  else await repo.insert({ id: userId, version, acceptedAt });
};
