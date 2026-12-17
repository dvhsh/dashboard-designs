/**
 * @file recents.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Tests recent pages: frecency order, the cap, repeat visits, and storage that is corrupt or throws.
 * @whererun [SHARED]
 */

import { beforeEach, describe, expect, test, vi } from "vitest";
import { clearRecents, getRecents, recordVisit } from "@/lib/command/recents";

const HOUR = 3_600_000;
const NOW = 1_800_000_000_000;

const memory = (): Storage => {
  const data = new Map<string, string>();
  return {
    getItem: (k) => data.get(k) ?? null,
    setItem: (k, v) => void data.set(k, v),
    removeItem: (k) => void data.delete(k),
    clear: () => data.clear(),
    key: () => null,
    get length() {
      return data.size;
    },
  };
};

beforeEach(() => {
  vi.stubGlobal("localStorage", memory());
});

describe("recents", () => {
  test("orders by frecency", () => {
    for (let i = 0; i < 5; i++) recordVisit("/busy", "Busy", NOW - HOUR);
    for (let i = 0; i < 5; i++) recordVisit("/old", "Old", NOW - 30 * 24 * HOUR);
    recordVisit("/fresh", "Fresh", NOW);
    expect(getRecents(NOW).map((r) => r.href)).toEqual(["/busy", "/fresh", "/old"]);
  });

  test("caps at 8", () => {
    for (let i = 0; i < 12; i++) recordVisit(`/p${i}`, `P${i}`, NOW + i);
    expect(getRecents(NOW + 12)).toHaveLength(8);
  });

  test("same href updates visits", () => {
    recordVisit("/a", "A", NOW);
    recordVisit("/a", "A2", NOW + 1);
    const [a] = getRecents(NOW + 1);
    expect(getRecents(NOW + 1)).toHaveLength(1);
    expect(a).toMatchObject({ href: "/a", label: "A2", visits: 2, last: NOW + 1 });
  });

  test("tolerates bad storage", () => {
    localStorage.setItem("command:recents", "{not json");
    expect(getRecents(NOW)).toEqual([]);
    localStorage.setItem("command:recents", JSON.stringify([{ href: 1 }]));
    expect(getRecents(NOW)).toEqual([]);
    vi.stubGlobal("localStorage", {
      getItem: () => {
        throw new Error("denied");
      },
      setItem: () => {
        throw new Error("denied");
      },
      removeItem: () => {
        throw new Error("denied");
      },
    });
    expect(() => recordVisit("/a", "A", NOW)).not.toThrow();
    expect(getRecents(NOW)).toEqual([]);
    expect(() => clearRecents()).not.toThrow();
  });

  test("clearRecents empties", () => {
    recordVisit("/a", "A", NOW);
    clearRecents();
    expect(getRecents(NOW)).toEqual([]);
  });
});
