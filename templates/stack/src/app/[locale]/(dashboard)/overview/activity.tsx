/**
 * @file activity.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Sample activity panel for the overview page: tabs with a sliding indicator and
 *   direction-aware panels, selectable rows that reflow, swipe to archive, a floating toolbar for
 *   the selection, and an undo window. Reads come from the query cache (prefetched on the server);
 *   archiving leaves the cache at once and rolls back if the server write fails. New events stream
 *   into the same cache entry, with polling while the stream is down.
 * @whererun [CLIENT]
 */

"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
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
import { StreamStatus } from "@/components/shared/stream-status";
import { STREAM_ITEMS_MAX } from "@/constants/streaming";
import { fetchActivity } from "@/lib/query/activity";
import { queryKeys } from "@/lib/query/keys";
import { optimisticRemove, restore } from "@/lib/query/optimistic";
import type { ActivityEvent as Event } from "@/lib/sample/activity-data";
import { lastSeq, mergeBySeq } from "@/lib/streaming/merge";
import { useEventStream } from "@/lib/streaming/use-event-stream";
import { archiveEvent } from "./actions";

const merge = (prev: Event[] | undefined, more: Event[]) =>
  mergeBySeq(prev ?? [], more, { order: "desc", max: STREAM_ITEMS_MAX });

const TABS = [
  { id: "all", label: "all" },
  { id: "error", label: "errors" },
] as const;

/** Recent events with every list motion pattern. */
export const Activity = () => {
  const t = useTranslations("overview.activity");
  const tabs = TABS.map((x) => ({ id: x.id, label: t(x.label) }));
  const [tab, setTab] = useState("all");
  const client = useQueryClient();
  const key = queryKeys.activity();
  const { data: events = [] } = useQuery({
    queryKey: key,
    queryFn: ({ signal }) => fetchActivity(signal),
    // The stream and its poll keep this key current from a cursor, so a focus or stale refetch
    // would only download the whole list again.
    staleTime: Number.POSITIVE_INFINITY,
  });
  const { status } = useEventStream<Event[]>({
    url: "/api/activity/stream",
    queryKey: key,
    cursor: (data) => lastSeq(data ?? []),
    events: { activity: (prev, event) => merge(prev, [event as Event]) },
    poll: {
      url: "/api/activity",
      apply: (prev, body) => merge(prev, (body as { items: Event[] }).items),
    },
  });
  const archiveWrite = useMutation({
    mutationFn: archiveEvent,
    onMutate: (id: string) => optimisticRemove<Event>(client, key, (e) => e.id === id),
    // The removal already is the new state; a refetch would only send the same list back.
    onError: (_error, _id, removal) => restore(client, key, removal),
  });
  const [selected, setSelected] = useState<ReadonlySet<string>>(new Set());
  const archive = useUndoableRemoval<Event>({
    getId: (e) => e.id,
    onCommit: (e) => archiveWrite.mutateAsync(e.id),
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
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <h2 className="text-lg font-semibold">{t("title")}</h2>
          <StreamStatus status={status} />
        </div>
        {pending.length > 0 && (
          <Press
            onClick={() => {
              archiveWrite.reset();
              for (const e of pending) archive.undo(e);
            }}
            className="concentric bg-secondary text-secondary-fg px-3 py-1 text-sm"
          >
            {t("undo", { count: pending.length })}
          </Press>
        )}
      </div>
      {archiveWrite.isError && (
        <p role="alert" className="text-danger text-sm">
          {t("failed")}
        </p>
      )}
      <TabIndicator tabs={tabs} value={tab} onChange={setTab} panelId="activity-panel" />
      <div id="activity-panel" role="tabpanel" aria-labelledby={tabId("activity-panel", tab)}>
        <SlideDirection index={TABS.findIndex((t) => t.id === tab)}>
          <EmptyState
            empty={shown.length === 0}
            fallback={<p className="text-muted-fg py-5 text-center text-sm">{t("empty")}</p>}
          >
            <MotionRows
              rows={shown}
              getId={(e) => e.id}
              className="flex flex-col gap-1"
              render={(e) => (
                <SwipeRow actions={[{ label: t("archive"), onAction: () => archive.remove(e) }]}>
                  <Press
                    aria-pressed={selected.has(e.id)}
                    onClick={() => toggle(e.id)}
                    className={`concentric flex w-full items-center justify-between gap-3 px-3 py-2 text-left text-sm transition-colors ${selected.has(e.id) ? "bg-accent/10" : "hover:bg-secondary"}`}
                  >
                    {/* Event text is data from the server, not interface text. */}
                    <span translate="no" className={e.kind === "error" ? "text-danger" : ""}>
                      {e.title}
                    </span>
                    <span translate="no" className="text-muted-fg text-xs">
                      {e.time}
                    </span>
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
          {t("archive")}
        </Press>
      </FloatingToolbar>
    </Card>
  );
};
