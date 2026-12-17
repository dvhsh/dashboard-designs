/**
 * @file sse.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Server-sent events framing: parse a byte stream's text into frames, carrying a
 *   partial frame between chunks, and format one frame for the wire.
 * @whererun [SHARED]
 */

/** One event off the stream. `event` is "message" when the frame names none. */
export type SseFrame = { event: string; data: string; id?: string };

const frame = (block: string): SseFrame | null => {
  let event = "message";
  let id: string | undefined;
  const data: string[] = [];
  for (const line of block.split("\n")) {
    if (line === "" || line.startsWith(":")) continue;
    const colon = line.indexOf(":");
    const field = colon === -1 ? line : line.slice(0, colon);
    const value = colon === -1 ? "" : line.slice(colon + 1).replace(/^ /, "");
    if (field === "event") event = value;
    else if (field === "data") data.push(value);
    else if (field === "id") id = value;
  }
  if (data.length === 0) return null;
  return id === undefined ? { event, data: data.join("\n") } : { event, data: data.join("\n"), id };
};

/**
 * Frames completed by this chunk, and the unfinished rest to pass back in with the next chunk.
 * @param chunk Decoded text just read.
 * @param carry The `carry` the previous call returned ("" at first).
 */
export const parseSse = (chunk: string, carry: string): { frames: SseFrame[]; carry: string } => {
  let text = carry + chunk;
  // A lone "\r" at the end may be half of a "\r\n" still in flight.
  const held = text.endsWith("\r") ? "\r" : "";
  if (held) text = text.slice(0, -1);
  const blocks = text.replace(/\r\n?/g, "\n").split("\n\n");
  const rest = (blocks.pop() as string) + held;
  return { frames: blocks.map(frame).filter((f): f is SseFrame => f !== null), carry: rest };
};

/**
 * One frame as wire text. Data that is not a string is sent as JSON.
 * @param f Event name (default "message"), data and optional id.
 */
export const formatSse = (f: { event?: string; data: unknown; id?: string | number }): string => {
  const data = typeof f.data === "string" ? f.data : JSON.stringify(f.data);
  const head = `${f.event ? `event: ${f.event}\n` : ""}${f.id === undefined ? "" : `id: ${f.id}\n`}`;
  return `${head}${data
    .split("\n")
    .map((line) => `data: ${line}\n`)
    .join("")}\n`;
};
