/**
 * @file web-vitals-reporter.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Reports Core Web Vitals from real visits to /api/vitals. Mount once in the root layout.
 * @whererun [CLIENT]
 */
"use client";

import { useEffect } from "react";
import { type Metric, onCLS, onFCP, onINP, onLCP, onTTFB } from "web-vitals";
import { mayMeasure } from "@/lib/legal/consent";
import { createVitalsQueue } from "@/lib/observability/client";

const beacon = (body: string): boolean =>
  navigator.sendBeacon("/api/vitals", new Blob([body], { type: "application/json" }));

/** Collects vitals and sends them when the page is hidden or unloads. Renders nothing. */
const WebVitalsReporter = ({ legal = false }: { legal?: boolean }) => {
  useEffect(() => {
    // In legal mode, nothing is measured or sent without analytics consent, checked at every
    // measurement and send, so withdrawing consent takes effect at once.
    const allowed = () => mayMeasure(legal, document.cookie);
    const queue = createVitalsQueue((body) => (allowed() ? beacon(body) : true));
    const push = (metric: Metric) =>
      allowed() &&
      queue.push({
        metric: metric.name,
        rating: metric.rating,
        value: metric.value,
        navigationType: metric.navigationType,
      });
    for (const on of [onCLS, onFCP, onINP, onLCP, onTTFB]) on(push);
    const flushIfHidden = () => {
      if (document.visibilityState === "hidden") queue.flush();
    };
    document.addEventListener("visibilitychange", flushIfHidden);
    window.addEventListener("pagehide", queue.flush);
    return () => {
      document.removeEventListener("visibilitychange", flushIfHidden);
      window.removeEventListener("pagehide", queue.flush);
    };
  }, [legal]);
  return null;
};

export default WebVitalsReporter;
