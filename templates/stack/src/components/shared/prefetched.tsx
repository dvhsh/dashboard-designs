/**
 * @file prefetched.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Runs queries on the server and hands their results to the browser cache, so the
 *   first paint already has the data and client components read it without a request. Runs per
 *   request (wrap it in Suspense with a skeleton).
 * @whererun [SERVER]
 */

import { dehydrate, type FetchQueryOptions, HydrationBoundary } from "@tanstack/react-query";
import { connection } from "next/server";
import type { ReactNode } from "react";
import { getQueryClient } from "@/lib/query/query-client";

/**
 * Prefetches `queries` with a request-scoped client, then renders `children` with the results.
 * @param props.queries Query options, each with a key and a query function.
 * @param props.children Client components that read those queries.
 */
export const Prefetched = async ({
  queries,
  children,
}: {
  queries: FetchQueryOptions[];
  children: ReactNode;
}) => {
  // Per-request data: render at request time, inside the caller's Suspense, never at build.
  await connection();
  const client = getQueryClient();
  await Promise.all(queries.map((q) => client.prefetchQuery(q)));
  return <HydrationBoundary state={dehydrate(client)}>{children}</HydrationBoundary>;
};
