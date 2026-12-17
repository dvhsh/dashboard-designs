/**
 * @file index.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Every collection the app owns. Their indexes are built when the database connects.
 * @whererun [SERVER]
 */

import { auditLog } from "@/lib/db/collections/audit-log";
import type { Collection, Doc } from "@/lib/db/types";

/** Add each new collection here. */
export const COLLECTIONS: Collection<Doc>[] = [auditLog as unknown as Collection<Doc>];
