/**
 * @file stream-status.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description A small dot and word for a live stream's state: Live, Connecting, Reconnecting,
 *   Offline or Paused. The word carries the meaning; the dot only repeats it. Not a live region: a dropped
 *   connection that recovers by itself is not worth interrupting a screen reader for.
 * @whererun [SHARED]
 */

import { useTranslations } from "next-intl";
import type { StreamStatus as Status } from "@/lib/streaming/use-event-stream";

/**
 * The stream's state as a dot and a word.
 * @param props.status From useEventStream.
 */
export const StreamStatus = ({ status }: { status: Status }) => {
  const t = useTranslations("shell.stream");
  return (
    <span className="text-muted-fg inline-flex items-center gap-2 text-xs">
      <span
        aria-hidden
        className={`size-2 rounded-full ${status === "live" ? "bg-success" : status === "paused" || status === "ended" ? "bg-muted-fg" : status === "offline" ? "bg-danger" : "bg-warning"}`}
      />
      {t(status)}
    </span>
  );
};
