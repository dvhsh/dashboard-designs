// @vitest-environment jsdom
/**
 * @file use-event-stream.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Tests the live stream hook: events land in the query cache, a reconnect asks past
 *   the latest seq with growing delays, the poll fallback dedupes against the stream, a hidden tab
 *   pauses, and unmount closes everything.
 * @whererun [CLIENT]
 */

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { createElement } from "react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { STREAM_POLL_MS } from "@/constants/streaming";
import { lastSeq, mergeBySeq } from "@/lib/streaming/merge";
import { useEventStream } from "@/lib/streaming/use-event-stream";
import { act, render } from "../../_helpers/render";

type Item = { seq: number };

class FakeEventSource {
  static all: FakeEventSource[] = [];
  closed = false;
  listeners = new Map<string, ((e: MessageEvent) => void)[]>();
  constructor(readonly url: string) {
    FakeEventSource.all.push(this);
  }
  addEventListener(name: string, fn: (e: MessageEvent) => void) {
    this.listeners.set(name, [...(this.listeners.get(name) ?? []), fn]);
  }
  close() {
    this.closed = true;
  }
  emit(name: string, data = "") {
    act(() => {
      for (const fn of this.listeners.get(name) ?? []) fn(new MessageEvent(name, { data }));
    });
  }
}

const latest = () => FakeEventSource.all.at(-1) as FakeEventSource;
const key = ["items"];
const merge = (prev: Item[] | undefined, more: Item[]) =>
  mergeBySeq(prev ?? [], more, { order: "asc", max: 50 });

let hidden = false;
let client: QueryClient;

const Probe = () => {
  const { status } = useEventStream<Item[]>({
    url: "/api/items/stream",
    queryKey: key,
    cursor: (d) => lastSeq(d ?? []),
    events: { item: (prev, payload) => merge(prev, [payload as Item]) },
    poll: {
      url: "/api/items",
      apply: (prev, body) => merge(prev, (body as { items: Item[] }).items),
    },
  });
  return createElement("p", null, status);
};

const mount = () => render(createElement(QueryClientProvider, { client }, createElement(Probe)));
const seqs = () => (client.getQueryData<Item[]>(key) ?? []).map((i) => i.seq);

beforeEach(() => {
  vi.useFakeTimers();
  FakeEventSource.all = [];
  vi.stubGlobal("EventSource", FakeEventSource);
  hidden = false;
  Object.defineProperty(document, "hidden", { configurable: true, get: () => hidden });
  client = new QueryClient();
  client.setQueryData(key, [{ seq: 1 }, { seq: 2 }]);
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("useEventStream", () => {
  test("opens past the cached seq and writes events into the cache", () => {
    const r = mount();
    expect(latest().url).toBe("/api/items/stream?after=2");
    expect(r.container.textContent).toBe("connecting");
    latest().emit("open");
    expect(r.container.textContent).toBe("live");
    latest().emit("item", JSON.stringify({ seq: 3 }));
    latest().emit("item", "not json");
    expect(seqs()).toEqual([1, 2, 3]);
    r.unmount();
  });

  test("an error polls, reconnects past the latest seq with growing delays, and dedupes", async () => {
    vi.spyOn(Math, "random").mockReturnValue(1);
    const fetch = vi.fn(async () => Response.json({ items: [{ seq: 3 }, { seq: 4 }] }));
    vi.stubGlobal("fetch", fetch);
    const r = mount();
    latest().emit("error");
    expect(latest().closed).toBe(true);
    expect(r.container.textContent).toBe("polling");
    await act(async () => {
      await vi.advanceTimersByTimeAsync(STREAM_POLL_MS);
    });
    expect(fetch).toHaveBeenCalledWith("/api/items?after=2", expect.anything());
    expect(seqs()).toEqual([1, 2, 3, 4]);
    expect(FakeEventSource.all).toHaveLength(2);
    expect(latest().url).toBe("/api/items/stream?after=2");
    latest().emit("item", JSON.stringify({ seq: 4 }));
    expect(seqs()).toEqual([1, 2, 3, 4]);
    latest().emit("error");
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1999);
    });
    expect(FakeEventSource.all).toHaveLength(2);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1);
    });
    expect(FakeEventSource.all).toHaveLength(3);
    expect(latest().url).toBe("/api/items/stream?after=4");
    latest().emit("open");
    expect(r.container.textContent).toBe("live");
    fetch.mockClear();
    await act(async () => {
      await vi.advanceTimersByTimeAsync(STREAM_POLL_MS * 3);
    });
    expect(fetch).not.toHaveBeenCalled();
    r.unmount();
  });

  test("a hidden tab pauses and closes; visible reconnects", () => {
    const r = mount();
    hidden = true;
    act(() => {
      document.dispatchEvent(new Event("visibilitychange"));
    });
    expect(latest().closed).toBe(true);
    expect(r.container.textContent).toBe("paused");
    hidden = false;
    act(() => {
      document.dispatchEvent(new Event("visibilitychange"));
    });
    expect(FakeEventSource.all).toHaveLength(2);
    expect(latest().closed).toBe(false);
    r.unmount();
  });

  test("unmount closes the stream and clears every timer", () => {
    const before = vi.getTimerCount();
    const r = mount();
    latest().emit("error");
    r.unmount();
    expect(latest().closed).toBe(true);
    expect(vi.getTimerCount()).toBe(before);
  });
});
