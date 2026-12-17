/**
 * @file route-progress.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Route progress: a thin accent bar creeps toward ROUTE_PROGRESS_CAP while a link click navigates, fills and fades when the route commits, and hides after ROUTE_PROGRESS_TIMEOUT_MS if it never does. Render once in the root layout.
 * @whererun [CLIENT]
 */

"use client";

import { animate, motion, useMotionValue } from "motion/react";
import { usePathname } from "next/navigation";
import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import {
  DURATION,
  ROUTE_PROGRESS_CAP,
  ROUTE_PROGRESS_TIMEOUT_MS,
  ROUTE_PROGRESS_TRICKLE,
} from "@/constants/motion";

/**
 * True when a click on `anchor` will navigate this app to another page in the same tab.
 * @param event The click.
 * @param anchor The link clicked.
 * @param here The current location.
 */
export const isNavigation = (event: MouseEvent, anchor: HTMLAnchorElement, here: URL): boolean => {
  if (event.defaultPrevented || event.button !== 0) return false;
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return false;
  if (anchor.hasAttribute("download")) return false;
  if (anchor.target && anchor.target !== "_self") return false;
  const to = new URL(anchor.href, here);
  return to.origin === here.origin && (to.pathname !== here.pathname || to.search !== here.search);
};

/** The route progress bar. */
const RouteProgressInner = () => {
  const width = useMotionValue(0);
  const opacity = useMotionValue(0);
  const timeout = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [active, setActive] = useState(false);

  /** Fill and fade the bar if a navigation is in flight. */
  const done = useCallback(() => {
    if (!timeout.current) return;
    clearTimeout(timeout.current);
    timeout.current = null;
    setActive(false);
    animate(width, 1, { duration: DURATION.fast });
    animate(opacity, 0, { duration: DURATION.base, delay: DURATION.fast });
  }, [width, opacity]);

  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      const anchor = (event.target as Element | null)?.closest?.("a");
      if (!anchor || !isNavigation(event, anchor, new URL(window.location.href))) return;
      if (timeout.current) clearTimeout(timeout.current);
      width.set(0);
      opacity.set(1);
      setActive(true);
      animate(width, ROUTE_PROGRESS_CAP, { duration: ROUTE_PROGRESS_TRICKLE, ease: "easeOut" });
      timeout.current = setTimeout(done, ROUTE_PROGRESS_TIMEOUT_MS);
    };
    // Query-only navigations keep the pathname; the Navigation API reports them where it exists.
    const nav = (window as { navigation?: EventTarget }).navigation;
    document.addEventListener("click", onClick);
    nav?.addEventListener("currententrychange", done);
    return () => {
      document.removeEventListener("click", onClick);
      nav?.removeEventListener("currententrychange", done);
    };
  }, [width, opacity, done]);

  // A new pathname means the navigation committed.
  const pathname = usePathname();
  const last = useRef(pathname);
  useEffect(() => {
    if (last.current === pathname) return;
    last.current = pathname;
    done();
  }, [pathname, done]);

  return (
    <motion.div
      aria-hidden="true"
      data-active={active}
      className="bg-accent fixed inset-x-0 top-0 z-50 h-px origin-left"
      style={{ scaleX: width, opacity }}
    />
  );
};

/**
 * RouteProgress in its own Suspense boundary: it reads the pathname, which a page with a `[param]`
 * segment only knows at request time, and must not block that page's prerender.
 */
export const RouteProgress = () => (
  <Suspense fallback={null}>
    <RouteProgressInner />
  </Suspense>
);
