/**
 * @file id.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description UUIDv7 ids: random, but sortable by creation time, so cursor paging by id is paging by age.
 * @whererun [SHARED]
 */

/** Last timestamp and sequence handed out, so ids from one process never go backwards. */
const state = { ms: 0, seq: 0 };

/**
 * A new UUIDv7 (RFC 9562). Monotonic within this process: ids made in the same millisecond
 * count up through the 12-bit sequence field, and a clock step backwards reuses the last time.
 * @param now Clock in ms, injectable for tests.
 */
export const newId = (now: number = Date.now()): string => {
  if (now > state.ms) {
    state.ms = now;
    state.seq = Math.floor(Math.random() * 0x800);
  } else if (++state.seq > 0xfff) {
    state.ms += 1;
    state.seq = 0;
  }
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  let ms = state.ms;
  for (let i = 5; i >= 0; i--) {
    bytes[i] = ms % 256;
    ms = Math.floor(ms / 256);
  }
  bytes[6] = 0x70 | (state.seq >> 8);
  bytes[7] = state.seq & 0xff;
  bytes[8] = 0x80 | ((bytes[8] as number) & 0x3f);
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
};
