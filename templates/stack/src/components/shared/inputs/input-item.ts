/**
 * @file input-item.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Shared types and classes for the React Aria inputs.
 * @whererun [SHARED]
 */

/** One choice in a combobox or multi-select. */
export type InputItem = { id: string; label: string; description?: string };

/** The props every input shares. `hint` and `error` are text or message keys. */
export type ShellProps = { label: string; hint?: string; error?: string; attempt?: unknown };

/** Classes for a text box inside a field, matching Input. */
export const BOX =
  "rounded-2 bg-surface-1 outline-accent border px-3 py-2 text-base data-[invalid]:border-danger";
