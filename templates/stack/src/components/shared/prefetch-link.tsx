/**
 * @file prefetch-link.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description A link that prefetches its route, and optionally its data, when the pointer
 *   arrives or a finger lands: intent, not every link in view. The click then finds both cached.
 * @whererun [CLIENT]
 */

"use client";

import { type FetchQueryOptions, useQueryClient } from "@tanstack/react-query";
import type { Route } from "next";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { type ComponentProps, useRef } from "react";

type PrefetchLinkProps = Omit<ComponentProps<typeof Link>, "href" | "prefetch"> & {
  href: Route;
  /** Data the next page reads first; prefetched into the query cache alongside the route. */
  query?: FetchQueryOptions;
};

/**
 * next/link with prefetch on hover or touch start, once.
 * @param props.href Route to open.
 * @param props.query Optional query to warm with the route.
 */
export const PrefetchLink = ({
  href,
  query,
  onPointerEnter,
  onTouchStart,
  ...props
}: PrefetchLinkProps) => {
  const router = useRouter();
  const client = useQueryClient();
  const done = useRef(false);
  const warm = () => {
    if (done.current) return;
    done.current = true;
    router.prefetch(href);
    if (query) void client.prefetchQuery(query);
  };
  return (
    <Link
      href={href}
      prefetch={false}
      onPointerEnter={(e) => {
        warm();
        onPointerEnter?.(e);
      }}
      onTouchStart={(e) => {
        warm();
        onTouchStart?.(e);
      }}
      {...props}
    />
  );
};
