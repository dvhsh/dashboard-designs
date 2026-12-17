/**
 * @file metrics.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Analytics Engine sink: one data point per event, never throws.
 * @whererun [SERVER]
 */

import { describe, expect, test, vi } from "vitest";
import { analyticsMetrics, type DataPoint } from "@/lib/observability/metrics";

const dataset = () => {
  const points: DataPoint[] = [];
  return { points, ds: { writeDataPoint: (p: DataPoint) => points.push(p) } };
};

describe("analyticsMetrics", () => {
  test("a request writes route, method, status class, seconds and status", () => {
    const { points, ds } = dataset();
    analyticsMetrics(() => ds).recordRequest("x", "GET", 201, 0.2);
    expect(points).toEqual([
      { indexes: ["x"], blobs: ["request", "x", "GET", "2xx"], doubles: [0.2, 201] },
    ]);
  });

  test("an error writes its level", () => {
    const { points, ds } = dataset();
    analyticsMetrics(() => ds).recordError("fatal");
    expect(points).toEqual([{ indexes: ["error"], blobs: ["error", "fatal"], doubles: [1] }]);
  });

  test("vitals write the path and count", () => {
    const { points, ds } = dataset();
    analyticsMetrics(() => ds).recordVitals("/a", 3);
    expect(points).toEqual([{ indexes: ["vitals"], blobs: ["vitals", "/a"], doubles: [3] }]);
  });

  test("a throwing dataset or a missing binding never throws", () => {
    const bad = analyticsMetrics(() => ({
      writeDataPoint: vi.fn(() => {
        throw new Error("down");
      }),
    }));
    expect(() => bad.recordRequest("x", "GET", 500, 1)).not.toThrow();
    const none = analyticsMetrics(() => undefined);
    expect(() => none.recordError("error")).not.toThrow();
  });
});
