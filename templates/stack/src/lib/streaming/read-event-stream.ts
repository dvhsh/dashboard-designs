/**
 * @file read-event-stream.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Reads server-sent events from a fetch response, for streams EventSource cannot
 *   open: a POST body, custom headers, an AI reply.
 * @whererun [SHARED]
 */

import { parseSse, type SseFrame } from "./sse";

/**
 * Calls `onFrame` for each frame until the stream ends or `signal` aborts.
 * @param res A fetch response with an event-stream body. Throws when not ok or bodiless.
 * @param onFrame Gets each frame in order.
 * @param signal Stops reading and releases the body.
 */
export const readEventStream = async (
  res: Response,
  onFrame: (frame: SseFrame) => void,
  signal?: AbortSignal,
): Promise<void> => {
  if (!res.ok) throw new Error(`stream failed: ${res.status}`);
  if (!res.body) throw new Error("stream failed: no body");
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  const stop = () =>
    void reader.cancel().catch(() => {
      // a finished or errored reader rejects cancel; nothing is left to release
    });
  signal?.addEventListener("abort", stop);
  let carry = "";
  try {
    while (!signal?.aborted) {
      const { done, value } = await reader.read();
      if (done) break;
      const out = parseSse(decoder.decode(value, { stream: true }), carry);
      carry = out.carry;
      for (const frame of out.frames) {
        if (signal?.aborted) break;
        onFrame(frame);
      }
    }
  } finally {
    signal?.removeEventListener("abort", stop);
    if (signal?.aborted) stop();
  }
};
