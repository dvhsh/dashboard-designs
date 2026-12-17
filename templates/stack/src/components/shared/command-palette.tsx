/**
 * @file command-palette.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The ⌘K command palette: recent pages, every page in NAV, the current page's
 *   actions, and record search (debounced, cancelled when the text changes, grouped by type).
 *   Opens on the open-palette shortcut or CommandButton; Escape closes it and focus returns.
 *   Records a recent visit on every NAV page the user reaches.
 * @whererun [CLIENT]
 */

"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { Command } from "cmdk";
import type { Route } from "next";
import { usePathname, useRouter } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { useCommandActions } from "@/components/shared/command-actions-provider";
import { OPEN_PALETTE_EVENT } from "@/components/shared/command-button";
import { useDebouncedValue } from "@/components/shared/use-debounced-value";
import { useReturnFocus } from "@/components/shared/use-return-focus";
import { PALETTE_ATTR, useShortcut } from "@/components/shared/use-shortcut";
import { NAV } from "@/constants/nav";
import { getRecents, type Recent, recordVisit } from "@/lib/command/recents";
import { announce } from "@/lib/feedback/announce";
import { fetchCommandSearch } from "@/lib/query/command-search";
import { queryKeys } from "@/lib/query/keys";

const GROUP =
  "flex flex-col gap-1 px-2 pb-2 text-sm [&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:py-1 [&_[cmdk-group-heading]]:text-muted-fg [&_[cmdk-group-heading]]:text-xs";
const ITEM =
  "flex items-center justify-between gap-3 rounded-2 px-2 py-2 data-[selected=true]:bg-secondary";

/** The palette; mount once in the root layout, inside QueryProvider and CommandActionsProvider. */
const CommandPaletteInner = () => {
  const router = useRouter();
  const pathname = usePathname();
  const actions = useCommandActions();
  const [open, setOpen] = useState(false);
  useReturnFocus(open);
  const [text, setText] = useState("");
  const [recents, setRecents] = useState<Recent[]>([]);
  const q = useDebouncedValue(text.trim());

  useShortcut("open-palette", () => setOpen((o) => !o));

  useEffect(() => {
    const show = () => setOpen(true);
    window.addEventListener(OPEN_PALETTE_EVENT, show);
    return () => window.removeEventListener(OPEN_PALETTE_EVENT, show);
  }, []);

  useEffect(() => {
    const page = NAV.find((n) => n.href === pathname);
    if (page) recordVisit(page.href, page.label);
  }, [pathname]);

  useEffect(() => {
    if (open) setRecents(getRecents());
    else setText("");
  }, [open]);

  const { data, isError, isPlaceholderData } = useQuery({
    queryKey: queryKeys.commandSearch(q),
    queryFn: ({ signal }) => fetchCommandSearch(q, signal),
    enabled: open && q.length > 0,
    placeholderData: keepPreviousData,
  });
  // Only the current text's results: cleared text shows no stale groups.
  const groups = q ? (data ?? []) : [];
  const count = groups.reduce((n, g) => n + g.results.length, 0);

  const go = (href: string, label: string) => {
    setOpen(false);
    recordVisit(href, label);
    // Hrefs come from NAV, recents and server search, all built from real routes.
    router.push(href as Route);
  };

  // Announced only for the current text's own answer, never the previous search's.
  const status =
    q && data && !isPlaceholderData ? `${count} ${count === 1 ? "result" : "results"}` : "";

  useEffect(() => (status ? announce(status) : undefined), [status]);

  return (
    <Command.Dialog
      open={open}
      onOpenChange={setOpen}
      label="Command palette"
      {...{ [PALETTE_ATTR]: "" }}
      overlayClassName="fixed inset-0 bg-black/50"
      contentClassName="surface-3 fixed top-1/4 left-1/2 w-full max-w-xl -translate-x-1/2 overflow-hidden rounded-4"
    >
      <Command.Input
        value={text}
        onValueChange={setText}
        placeholder="Search or jump to…"
        className="focus-visible:ring-accent w-full border-b bg-transparent px-4 py-3 text-base outline-none focus-visible:ring-2 focus-visible:ring-inset"
      />
      {q && isError && (
        <p role="alert" className="text-danger px-4 py-2 text-sm">
          Search failed. Try again.
        </p>
      )}
      <Command.List className="max-h-dvh overflow-y-auto py-2">
        {/* cmdk counts only items its own filter scored; server results are already matched. */}
        {groups.length === 0 && (
          <Command.Empty className="text-muted-fg px-4 py-3 text-sm">No results</Command.Empty>
        )}
        {!text && recents.length > 0 && (
          <Command.Group heading="Recent" className={GROUP}>
            {recents.map((r) => (
              <Command.Item
                key={r.href}
                value={`recent:${r.href}`}
                keywords={[r.label]}
                onSelect={() => go(r.href, r.label)}
                className={ITEM}
              >
                {r.label}
              </Command.Item>
            ))}
          </Command.Group>
        )}
        <Command.Group heading="Pages" className={GROUP}>
          {NAV.map((n) => (
            <Command.Item
              key={n.href}
              value={`page:${n.href}`}
              keywords={[n.label, ...(n.keywords ?? [])]}
              onSelect={() => go(n.href, n.label)}
              className={ITEM}
            >
              {n.label}
            </Command.Item>
          ))}
        </Command.Group>
        {actions.length > 0 && (
          <Command.Group heading="Actions" className={GROUP}>
            {actions.map((a) => (
              <Command.Item
                key={a.id}
                value={`action:${a.id}`}
                keywords={[a.label]}
                onSelect={() => {
                  setOpen(false);
                  a.run();
                }}
                className={ITEM}
              >
                {a.label}
              </Command.Item>
            ))}
          </Command.Group>
        )}
        {groups.map((g) => (
          <Command.Group key={g.kind} heading={g.title} forceMount className={GROUP}>
            {g.results.map((r) => (
              // Matched on the server, so cmdk's own filter must not hide them.
              <Command.Item
                key={r.id}
                value={`${g.kind}:${r.id}`}
                forceMount
                onSelect={() => go(r.href, r.label)}
                className={ITEM}
              >
                {r.label}
                {r.hint && <span className="text-muted-fg text-xs">{r.hint}</span>}
              </Command.Item>
            ))}
          </Command.Group>
        ))}
      </Command.List>
    </Command.Dialog>
  );
};

/**
 * CommandPalette in its own Suspense boundary: it reads the pathname, which a page with a `[param]`
 * segment only knows at request time, and must not block that page's prerender.
 */
export const CommandPalette = () => (
  <Suspense fallback={null}>
    <CommandPaletteInner />
  </Suspense>
);
