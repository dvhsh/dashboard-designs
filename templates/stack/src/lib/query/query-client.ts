/**
 * @file query-client.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description TanStack Query client factory. The server makes one client per request, so no
 *   user's data leaks into another's; the browser keeps one for the whole session.
 * @whererun [SHARED]
 */

import { QueryClient } from "@tanstack/react-query";
import { cache } from "react";
import { QUERY_STALE_MS } from "@/constants/performance";

/** A client with the app's defaults: 30 s fresh, one retry, refetch when the tab regains focus. */
export const makeQueryClient = (): QueryClient =>
  new QueryClient({
    defaultOptions: {
      queries: { staleTime: QUERY_STALE_MS, retry: 1, refetchOnWindowFocus: true },
    },
  });

let browserClient: QueryClient | undefined;

/** One client per server request: React's cache() scopes it to the request being rendered. */
const requestClient = cache(makeQueryClient);

/** One client per request on the server (shared by every Prefetched on the page); the same one
 *  every call in the browser. */
export const getQueryClient = (): QueryClient => {
  if (typeof window === "undefined") return requestClient();
  browserClient ??= makeQueryClient();
  return browserClient;
};
