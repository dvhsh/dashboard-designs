/**
 * @file metrics.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Prometheus text output: request counters, cumulative latency buckets, error counts.
 * @whererun [SERVER]
 */

import { describe, expect, test } from "vitest";
import { createMetrics } from "@/lib/observability/metrics";

describe("createMetrics", () => {
  test("counts requests by route, method and status class", () => {
    const m = createMetrics();
    m.recordRequest("x", "GET", 200, 0.01);
    m.recordRequest("x", "GET", 204, 0.01);
    m.recordRequest("x", "POST", 503, 0.01);
    const text = m.render();
    expect(text).toContain("# TYPE http_requests_total counter");
    expect(text).toContain('http_requests_total{route="x",method="GET",status="2xx"} 2');
    expect(text).toContain('http_requests_total{route="x",method="POST",status="5xx"} 1');
  });

  test("latency buckets are cumulative with sum and count", () => {
    const m = createMetrics();
    m.recordRequest("x", "GET", 200, 0.07);
    m.recordRequest("x", "GET", 200, 3);
    const text = m.render();
    expect(text).toContain("# TYPE http_request_duration_seconds histogram");
    expect(text).toContain('http_request_duration_seconds_bucket{route="x",le="0.05"} 0');
    expect(text).toContain('http_request_duration_seconds_bucket{route="x",le="0.1"} 1');
    expect(text).toContain('http_request_duration_seconds_bucket{route="x",le="5"} 2');
    expect(text).toContain('http_request_duration_seconds_bucket{route="x",le="+Inf"} 2');
    expect(text).toContain('http_request_duration_seconds_sum{route="x"} 3.07');
    expect(text).toContain('http_request_duration_seconds_count{route="x"} 2');
  });

  test("counts reported errors by level", () => {
    const m = createMetrics();
    m.recordError("error");
    expect(m.render()).toContain('errors_total{level="error"} 1');
  });

  test("escapes label values", () => {
    const m = createMetrics();
    m.recordRequest('a"b\\c', "GET", 200, 0);
    expect(m.render()).toContain('route="a\\"b\\\\c"');
  });
});
