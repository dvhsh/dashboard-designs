/**
 * @file sse-response.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description A server-sent events Response for route handlers, on Node and on Workers: headers
 *   that stop caching and proxy buffering, a comment heartbeat, and cleanup when the client goes.
 * @whererun [SERVER]
 */

import { STREAM_HEARTBEAT_MS } from "@/constants/streaming";
import { formatSse } from "./sse";

/** Sends one frame. A send after the stream closed is ignored. */
export type Send = (frame: { event?: string; data: unknown; id?: string | number }) => void;

/**
 * An event-stream response. `start` runs once; it sends frames and returns a cleanup (unsubscribe,
 * clear timers; `() => {}` when there is none) that runs exactly once when the request aborts or the body is cancelled.
 * @param req The route handler's request; its signal ends the stream.
 * @param start Begins sending; gets `send` and the request's signal.
 */
export const sseResponse = (
  req: Request,
  start: (send: Send, signal: AbortSignal) => () => void,
): Response => {
  const encoder = new TextEncoder();
  let finish = () => {};
  const body = new ReadableStream<Uint8Array>({
    start: (controller) => {
      let open = true;
      const write = (text: string) => {
        if (open) controller.enqueue(encoder.encode(text));
      };
      const heartbeat = setInterval(() => write(": ping\n\n"), STREAM_HEARTBEAT_MS);
      let cleanup: () => void = () => {};
      finish = () => {
        if (!open) return;
        open = false;
        clearInterval(heartbeat);
        req.signal.removeEventListener("abort", end);
        cleanup();
      };
      const end = () => {
        const wasOpen = open;
        finish();
        if (wasOpen) controller.close();
      };
      req.signal.addEventListener("abort", end);
      try {
        cleanup = start((frame) => write(formatSse(frame)), req.signal);
      } catch (error) {
        finish();
        controller.error(error);
        return;
      }
      if (req.signal.aborted) end();
    },
    cancel: () => finish(),
  });
  return new Response(body, {
    headers: {
      "content-type": "text/event-stream; charset=utf-8",
      "cache-control": "no-cache, no-transform",
      "x-accel-buffering": "no",
    },
  });
};
