/**
 * @file streaming.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Streaming check: EventSource, response body readers and event-stream responses
 *   live only in src/lib/streaming, so features use useEventStream, readEventStream and
 *   sseResponse instead of copying them.
 * @whererun [SERVER]
 */

import { code, violation } from "./design";
import { read, stripComments, type Violation } from "./files";

const HOME = "src/lib/streaming/";

/** Code with strings blanked, so a string never reads as a call. */
const calls = (text: string): string => text.replace(/(["'`])(?:\\.|(?!\1)[^\\\n])*\1/g, '""');

/**
 * `new EventSource(`, `.getReader(` in a client file, or a `text/event-stream` string outside
 * `src/lib/streaming/`. Server code may read a request body (`src/lib/http/body.ts` caps one).
 * @param root Project root.
 */
export const checkStreamHome = (root: string): Violation[] =>
  code(root)
    .filter((file) => !file.startsWith(HOME))
    .filter((file) => {
      const text = stripComments(read(root, file), true);
      const browser = /^\s*["']use client["']/m.test(text);
      return (
        /\bnew\s+(?:(?:window|globalThis|self)\s*\.\s*)?EventSource\s*\(/.test(calls(text)) ||
        (browser && /\.getReader\s*\(/.test(calls(text))) ||
        /text\/event-stream/.test(text)
      );
    })
    .map((file) =>
      violation(
        "stream-home",
        file,
        "stream code lives in src/lib/streaming: use useEventStream, readEventStream or sseResponse",
      ),
    );
