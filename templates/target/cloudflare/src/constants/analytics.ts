/**
 * @file analytics.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Analytics Engine dataset name. Must match analytics_engine_datasets in wrangler.jsonc.
 * @whererun [SERVER]
 */

/** Dataset names allow letters, digits and underscores only: `name_snake` is rendered that way. */
export const METRICS_DATASET = "{{name_snake}}_metrics";
