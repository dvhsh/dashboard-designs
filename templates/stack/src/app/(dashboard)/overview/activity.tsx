/**
 * @file activity.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Sample activity panel for the overview page: tabs with a sliding indicator and
 *   direction-aware panels, selectable rows that reflow, swipe to archive, a floating toolbar for
 *   the selection, and an undo window. Replace the data, keep the motion.
 * @whererun [CLIENT]
 */

"use client";

import { useState } from "react";
import { Card } from "@/components/shared/card";
import { EmptyState } from "@/components/shared/motion/empty-state";
import { FloatingToolbar } from "@/components/shared/motion/floating-toolbar";
import { MotionRows } from "@/components/shared/motion/motion-rows";
import { Press } from "@/components/shared/motion/press";
import { SlideDirection } from "@/components/shared/motion/slide-direction";
import { SwipeRow } from "@/components/shared/motion/swipe-row";
import { TabIndicator, tabId } from "@/components/shared/motion/tab-indicator";
import { useUndoableRemoval } from "@/components/shared/motion/use-undoable-removal";

type Event = { id: string; title: string; time: string; kind: "info" | "error" };

const EVENTS: Event[] = [
  { id: "e1", title: "Deploy finished", time: "2m ago", kind: "info" },
  { id: "e2", title: "Payment webhook failed", time: "9m ago", kind: "error" },
  { id: "e3", title: "New member joined", time: "1h ago", kind: "info" },
  { id: "e4", title: "Rate limit hit on /api/export", time: "3h ago", kind: "error" },
];

const TABS = [
  { id: "all", label: "All" },
  { id: "error", label: "Errors" },
];

/** Recent events with every list motion pattern. */
export const Activity = () => {
  const [tab, setTab] = useState("all");
  const [events, setEvents] = useState(EVENTS);
  const [selected, setSelected] = useState<ReadonlySet<string>>(new Set());
  const archive = useUndoableRemoval<Event>({
    getId: (e) => e.id,
    onCommit: (e) => setEvents((all) => all.filter((x) => x.id !== e.id)),
  });
  const shown = events.filter((e) => !archive.isPending(e) && (tab === "all" || e.kind === tab));
  const pending = events.filter(archive.isPending);
  const toggle = (id: string) =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (!next.delete(id)) next.add(id);
      return next;
    });
  const archiveSelected = () => {
    for (const e of events) if (selected.has(e.id)) archive.remove(e);
    setSelected(new Set());
  };

  return (
    <Card>
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-lg font-semibold">Activity</h2>
        {pending.length > 0 && (
          <Press
            onClick={() => {
              for (const e of pending) archive.undo(e);
            }}
            className="concentric bg-secondary text-secondary-fg px-3 py-1 text-sm"
          >
            Undo archive ({pending.length})
          </Press>
        )}
      </div>
      <TabIndicator tabs={TABS} value={tab} onChange={setTab} panelId="activity-panel" />
      <div id="activity-panel" role="tabpanel" aria-labelledby={tabId("activity-panel", tab)}>
        <SlideDirection index={TABS.findIndex((t) => t.id === tab)}>
          <EmptyState
            empty={shown.length === 0}
            fallback={<p className="text-muted-fg py-5 text-center text-sm">Nothing here.</p>}
          >
            <MotionRows
              rows={shown}
              getId={(e) => e.id}
              className="flex flex-col gap-1"
              render={(e) => (
                <SwipeRow actions={[{ label: "Archive", onAction: () => archive.remove(e) }]}>
                  <Press
                    aria-pressed={selected.has(e.id)}
                    onClick={() => toggle(e.id)}
                    className={`concentric flex w-full items-center justify-between gap-3 px-3 py-2 text-left text-sm transition-colors ${selected.has(e.id) ? "bg-accent/10" : "hover:bg-secondary"}`}
                  >
                    <span className={e.kind === "error" ? "text-danger" : ""}>{e.title}</span>
                    <span className="text-muted-fg text-xs">{e.time}</span>
                  </Press>
                </SwipeRow>
              )}
            />
          </EmptyState>
        </SlideDirection>
      </div>
      <FloatingToolbar count={selected.size}>
        <Press
          onClick={archiveSelected}
          className="bg-accent text-accent-fg rounded-full px-3 py-1 text-sm"
        >
          Archive
        </Press>
      </FloatingToolbar>
    </Card>
  );
};
