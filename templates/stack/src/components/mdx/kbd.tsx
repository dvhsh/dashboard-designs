/**
 * @file kbd.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description A key or shortcut in help pages.
 * @whererun [SHARED]
 */

import type { ReactNode } from "react";

/**
 * One key.
 * @param props.children The key's name, such as ⌘ or K.
 */
export const Kbd = ({ children }: { children: ReactNode }) => (
  <kbd className="border-border rounded-sm border px-1.5 py-0.5 font-mono text-xs">{children}</kbd>
);
