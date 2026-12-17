/**
 * @file providers.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Tests runProviders: groups capped at five, failing and empty providers dropped, the signal passed on, and an aborted search rejected.
 * @whererun [SERVER]
 */

import { describe, expect, test, vi } from "vitest";
import { runProviders, type SearchProvider, searchProviders } from "@/lib/command/providers";

const rows = (n: number, kind = "x") =>
  Array.from({ length: n }, (_, i) => ({
    id: `${kind}${i}`,
    label: `${kind} ${i}`,
    href: `/x/${i}`,
  }));

const provider = (kind: string, search: SearchProvider["search"]): SearchProvider => ({
  kind,
  title: kind.toUpperCase(),
  search,
});

describe("runProviders", () => {
  test("caps each group at 5", async () => {
    const groups = await runProviders("a", new AbortController().signal, [
      provider("x", async () => rows(9)),
    ]);
    expect(groups).toEqual([{ kind: "x", title: "X", results: rows(5) }]);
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

  test("passes the signal to providers", async () => {
    const search = vi.fn(async () => []);
    const { signal } = new AbortController();
    await runProviders("ab", signal, [provider("x", search)]);
    expect(search).toHaveBeenCalledWith("ab", signal);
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
});
