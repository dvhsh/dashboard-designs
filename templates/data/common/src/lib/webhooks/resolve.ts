/**
 * @file resolve.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Resolves a webhook host before each send, so names pointing at private addresses are refused. Workers cannot resolve first, and there the edge cannot reach a private network anyway.
 * @whererun [SERVER]
 */

/** True inside the Workers runtime, which names itself in navigator.userAgent. */
const isWorkers = (): boolean => globalThis.navigator?.userAgent === "Cloudflare-Workers";

/**
 * Every address `host` resolves to; empty on Workers, or when it does not resolve (the send then fails).
 * @param host The URL's hostname.
 */
export const resolveHost = async (host: string): Promise<string[]> => {
  if (isWorkers()) return [];
  try {
    const { lookup } = await import("node:dns/promises");
    return (await lookup(host, { all: true })).map((a) => a.address);
  } catch {
    return []; // Unresolvable: fetch fails on its own and the retry schedule takes over.
  }
};
