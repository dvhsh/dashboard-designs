/**
 * @file optimistic.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Tests optimistic removal: rows leave the cache at once and come back, in their
 *   old order, when the server write fails.
 * @whererun [SERVER]
 */

import { QueryClient, QueryObserver } from "@tanstack/react-query";
import { describe, expect, test } from "vitest";
import { optimisticRemove, removeFromPages, restore } from "@/lib/query/optimistic";

type Row = { id: string };
const KEY = ["rows"];
const ROWS: Row[] = [{ id: "a" }, { id: "b" }, { id: "c" }];

const seeded = () => {
  const client = new QueryClient();
  client.setQueryData(KEY, ROWS);
  return client;
};

describe("optimistic removal", () => {
  test("removes immediately", async () => {
    const client = seeded();
    const { removed } = await optimisticRemove<Row>(client, KEY, (r) => r.id === "b");
    expect(client.getQueryData(KEY)).toEqual([{ id: "a" }, { id: "c" }]);
    expect(removed).toEqual([{ row: { id: "b" }, index: 1 }]);
  });

  test("rolls back on error", async () => {
    const client = seeded();
    const context = await optimisticRemove<Row>(client, KEY, (r) => r.id === "b");
    restore(client, KEY, context);
    expect(client.getQueryData(KEY)).toEqual(ROWS);
  });

  test("cancels an in-flight fetch so it cannot overwrite the removal", async () => {
    const client = seeded();
    let aborted = false;
    const observer = new QueryObserver(client, {
      queryKey: KEY,
      queryFn: ({ signal }) =>
        new Promise<Row[]>((resolve) => {
          signal.addEventListener("abort", () => {
            aborted = true;
          });
          setTimeout(() => resolve(ROWS), 50);
        }),
      staleTime: 0,
    });
    const stop = observer.subscribe(() => {});
    void client.refetchQueries({ queryKey: KEY });
    await optimisticRemove<Row>(client, KEY, (r) => r.id === "a");
    await new Promise((r) => setTimeout(r, 80));
    expect(aborted).toBe(true);
    expect(client.getQueryData(KEY)).toEqual([{ id: "b" }, { id: "c" }]);
    stop();
  });

  test("a failed write restores only its own rows", async () => {
    const client = seeded();
    await optimisticRemove<Row>(client, KEY, (r) => r.id === "a");
    const failed = await optimisticRemove<Row>(client, KEY, (r) => r.id === "c");
    restore(client, KEY, failed);
    expect(client.getQueryData(KEY)).toEqual([{ id: "b" }, { id: "c" }]);
  });
});

describe("removeFromPages", () => {
  const page = (ids: string[], n: number) => ({
    rows: ids.map((id) => ({ id })),
    total: 5,
    page: n,
    size: 2,
  });

  test("removes the row from every cached page that holds it, without fetching", async () => {
    const client = new QueryClient();
    let fetched = 0;
    const observer = new QueryObserver(client, {
      queryKey: ["p", 1],
      queryFn: () => {
        fetched += 1;
        return page(["a", "b"], 1);
      },
      staleTime: Number.POSITIVE_INFINITY,
    });
    client.setQueryData(["p", 1], page(["a", "b"], 1));
    client.setQueryData(["p", 2], page(["c", "d"], 2));
    const stop = observer.subscribe(() => {});
    await removeFromPages<Row>(client, ["p"], (r) => r.id === "b");
    expect(client.getQueryData(["p", 1])).toEqual({ ...page(["a"], 1), total: 4 });
    expect(client.getQueryData(["p", 2])).toEqual(page(["c", "d"], 2));
    expect(fetched).toBe(0);
    expect(client.getQueryState(["p", 2])?.isInvalidated).toBe(true);
    stop();
  });
});
