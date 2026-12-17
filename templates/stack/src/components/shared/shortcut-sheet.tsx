/**
 * @file shortcut-sheet.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The keyboard shortcut sheet: ? opens a filterable list of every SHORTCUTS entry by
 *   group, with keys for this platform. Built on cmdk's dialog, so it traps focus and Escape
 *   closes it.
 * @whererun [CLIENT]
 */

"use client";

import { Command } from "cmdk";
import { useMemo, useState } from "react";
import { useReturnFocus } from "@/components/shared/use-return-focus";
import { useShortcut } from "@/components/shared/use-shortcut";
import { SHORTCUTS } from "@/constants/shortcuts";
import { formatChord, isApple } from "@/lib/command/chord";

/** Mount once in the root layout. */
export const ShortcutSheet = () => {
  const [open, setOpen] = useState(false);
  useReturnFocus(open);
  useShortcut("show-shortcuts", () => setOpen(true));
  const groups = useMemo(() => Map.groupBy(SHORTCUTS, (s) => s.group), []);
  // Rendered only while open, in the browser, so the platform is known.
  const apple = open && isApple(navigator);
  return (
    <Command.Dialog
      open={open}
      onOpenChange={setOpen}
      label="Keyboard shortcuts"
      overlayClassName="fixed inset-0 bg-black/50"
      contentClassName="surface-3 fixed top-1/4 left-1/2 w-full max-w-xl -translate-x-1/2 overflow-hidden rounded-4"
    >
      <Command.Input
        placeholder="Filter shortcuts"
        className="focus-visible:ring-accent w-full border-b bg-transparent px-4 py-3 text-base outline-none focus-visible:ring-2 forced-colors:outline focus-visible:ring-inset"
      />
      <Command.List className="max-h-dvh overflow-y-auto py-2">
        <Command.Empty className="text-muted-fg px-4 py-3 text-sm">No shortcuts</Command.Empty>
        {[...groups].map(([group, shortcuts]) => (
          <Command.Group
            key={group}
            heading={group}
            className="flex flex-col gap-1 px-2 pb-2 text-sm"
          >
            {shortcuts.map((s) => (
              <Command.Item
                key={s.id}
                value={s.id}
                keywords={[s.label]}
                className="rounded-2 data-[selected=true]:bg-secondary flex items-center justify-between gap-3 px-2 py-2"
              >
                {s.label}
                <kbd className="text-muted-fg font-sans text-xs">{formatChord(s.keys, apple)}</kbd>
              </Command.Item>
            ))}
          </Command.Group>
        ))}
      </Command.List>
    </Command.Dialog>
  );
};
