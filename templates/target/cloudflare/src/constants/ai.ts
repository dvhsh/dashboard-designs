/**
 * @file ai.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Workers AI model ids and limits.
 * @whererun [SERVER]
 */

/** Text generation model. See the Workers AI catalogue before changing it. */
export const TEXT_MODEL = "@cf/meta/llama-3.1-8b-instruct";

/** Longest prompt, in UTF-8 bytes. */
export const MAX_PROMPT_BYTES = 8192;

/** Default reply length cap, in tokens. */
export const DEFAULT_MAX_TOKENS = 512;
