/**
 * @file events.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The events a workspace can subscribe its webhooks to. Shared by the settings form and the server.
 * @whererun [SHARED]
 */

/** Subscribable events. Add one here when a feature starts emitting it. */
export const WEBHOOK_EVENTS = ["project.created", "webhook.test"] as const;
