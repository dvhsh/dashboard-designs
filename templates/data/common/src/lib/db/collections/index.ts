/**
 * @file index.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Every collection the app owns. Their indexes are built when the database connects.
 * @whererun [SERVER]
 */

import { auditLog } from "@/lib/db/collections/audit-log";
import { inviteClaims, invites } from "@/lib/db/collections/invites";
import { jobs } from "@/lib/db/collections/jobs";
import { legalAcceptances } from "@/lib/db/collections/legal";
import { notificationPrefs, notifications } from "@/lib/db/collections/notifications";
import { passkeyEnrolments } from "@/lib/db/collections/passkey-enrolments";
import { projects } from "@/lib/db/collections/projects";
import { uploads } from "@/lib/db/collections/uploads";
import { webhookDeliveries, webhookEndpoints } from "@/lib/db/collections/webhooks";
import type { Collection, Doc } from "@/lib/db/types";

/** Add each new collection here. */
export const COLLECTIONS: Collection<Doc>[] = [
  auditLog as unknown as Collection<Doc>,
  invites as unknown as Collection<Doc>,
  inviteClaims as unknown as Collection<Doc>,
  passkeyEnrolments as unknown as Collection<Doc>,
  uploads as unknown as Collection<Doc>,
  notifications as unknown as Collection<Doc>,
  notificationPrefs as unknown as Collection<Doc>,
  projects as unknown as Collection<Doc>,
  webhookEndpoints as unknown as Collection<Doc>,
  webhookDeliveries as unknown as Collection<Doc>,
  jobs as unknown as Collection<Doc>,
  legalAcceptances as unknown as Collection<Doc>,
];
