/**
 * @file key-with.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Builds a message key that carries its values (`errors.fieldShort?min=8`), escaped,
 *   so a text value holding `&`, `#`, `?` or `=` reaches the translator whole. textOf reads it back.
 * @whererun [SHARED]
 */

/**
 * A message key with values attached as an escaped query.
 * @param key The message key.
 * @param values Values for its placeholders.
 */
export const keyWith = (key: string, values: Record<string, string | number>): string =>
  `${key}?${new URLSearchParams(Object.entries(values).map(([k, v]) => [k, String(v)]))}`;
