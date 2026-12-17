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
import { optimisticRemove, restore } from "@/lib/query/optimistic";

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
    const { previous } = await optimisticRemove<Row>(client, KEY, (r) => r.id === "b");
    expect(client.getQueryData(KEY)).toEqual([{ id: "a" }, { id: "c" }]);
    expect(previous).toEqual(ROWS);
  });

  test("rolls back on error", async () => {
    const client = seeded();
    const { previous } = await optimisticRemove<Row>(client, KEY, (r) => r.id === "a");
    client.setQueryData<Row[]>(KEY, (rows) => rows?.filter((r) => r.id !== "c"));
    restore(client, KEY, previous);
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
});
