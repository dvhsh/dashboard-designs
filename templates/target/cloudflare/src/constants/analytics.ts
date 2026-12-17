/**
 * @file analytics.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Analytics Engine dataset name. Must match analytics_engine_datasets in wrangler.jsonc.
 * @whererun [SERVER]
 */

/** Dataset names allow letters, digits and underscores only. */
export const METRICS_DATASET = "{{name}}_metrics".replace(/[^A-Za-z0-9_]/g, "_");
