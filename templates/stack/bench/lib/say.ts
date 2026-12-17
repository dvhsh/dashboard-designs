/**
 * @file say.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Bench output: one line to stdout. The bench is a command-line tool; app code logs through the logger instead.
 * @whererun [SERVER]
 */

/**
 * Prints one line.
 * @param parts Joined with spaces; objects as JSON.
 */
export const say = (...parts: unknown[]): void => {
  const line = parts.map((p) => (typeof p === "string" ? p : JSON.stringify(p))).join(" ");
  process.stdout.write(`${line}\n`);
};
