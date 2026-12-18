/**
 * @file providers.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Tests runProviders: groups capped at five, failing and empty providers dropped, the signal passed on, and an aborted search rejected.
 * @whererun [SERVER]
 */

import { describe, expect, test } from "vitest";
import { runProviders, type SearchProvider, searchProviders } from "@/lib/command/providers";

const rows = (n: number, kind = "x") =>
  Array.from({ length: n }, (_, i) => ({
    id: `${kind}${i}`,
    label: `${kind} ${i}`,
    href: `/x/${i}`,
  }));

const provider = (kind: string, search: SearchProvider["search"]): SearchProvider => ({
  kind,
  title: "nav.records",
  search,
});

describe("runProviders", () => {
  test("caps each group at 5", async () => {
    const groups = await runProviders("a", new AbortController().signal, [
      provider("x", async () => rows(9)),
    ]);
    expect(groups).toEqual([{ kind: "x", title: "nav.records", results: rows(5) }]);
  });

  test("failing provider drops out", async () => {
    const groups = await runProviders("a", new AbortController().signal, [
      provider("bad", async () => {
        throw new Error("down");
      }),
      provider("ok", async () => rows(1, "ok")),
    ]);
    expect(groups.map((g) => g.kind)).toEqual(["ok"]);
  });

  test("empty groups dropped", async () => {
    const groups = await runProviders("a", new AbortController().signal, [
      provider("none", async () => []),
    ]);
    expect(groups).toEqual([]);
  });

  test("passes a signal that follows the request's", async () => {
    let seen: AbortSignal | undefined;
    const ctrl = new AbortController();
    await runProviders("ab", ctrl.signal, [
      provider("x", async (q, signal) => {
        expect(q).toBe("ab");
        seen = signal;
        return [];
      }),
    ]);
    expect(seen?.aborted).toBe(false);
    ctrl.abort();
    expect(seen?.aborted).toBe(true);
  });

  test("rejects when aborted", async () => {
    const ctrl = new AbortController();
    const run = runProviders("a", ctrl.signal, [
      provider("x", async () => {
        ctrl.abort();
        return rows(1);
      }),
    ]);
    await expect(run).rejects.toThrow();
  });

  test("the sample provider searches the sample data", async () => {
    const [sample] = searchProviders;
    const results = await sample!.search("item 1", new AbortController().signal);
    expect(results.length).toBeGreaterThan(0);
    expect(results[0]).toMatchObject({ href: expect.stringMatching(/^\/overview\?item=/) });
  });

  test("a slow provider times out; the others still return", async () => {
    const groups = await runProviders(
      "a",
      new AbortController().signal,
      [provider("slow", () => new Promise(() => {})), provider("ok", async () => rows(1, "ok"))],
      20,
    );
    expect(groups.map((g) => g.kind)).toEqual(["ok"]);
  });

  test("providers get a signal that aborts on timeout", async () => {
    let seen: AbortSignal | undefined;
    await runProviders(
      "a",
      new AbortController().signal,
      [
        provider("slow", (_q, signal) => {
          seen = signal;
          return new Promise(() => {});
        }),
      ],
      20,
    );
    expect(seen?.aborted).toBe(true);
  });
});
