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
  <kbd className="concentric border-border border px-1 font-mono text-xs">{children}</kbd>
);
