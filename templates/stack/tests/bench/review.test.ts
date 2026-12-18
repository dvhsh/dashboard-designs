/**
 * @file review.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Review fixes for the bench: server teardown kills the whole process group, click-to-content waits for the new page, tap and heading rules, and speed metrics a side lacks.
 * @whererun [SERVER]
 */

import { describe, expect, test } from "vitest";
import { spawnGroup } from "../../bench/lib/app";
import { headingFindings } from "../../bench/lib/headings";
import { contentSettled } from "../../bench/lib/settle";
import { compareSpeed } from "../../bench/lib/speed";
import { tapFinding } from "../../bench/lib/tap";

const alive = (pid: number) => {
  try {
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
};

describe("spawnGroup", () => {
  test("stop kills grandchildren too", async () => {
    const group = spawnGroup("sh", ["-c", "sleep 30 & echo $!; wait"], {});
    const pid = await new Promise<number>((resolve) =>
      group.child.stdout?.once("data", (d) => resolve(Number(String(d).trim()))),
    );
    expect(alive(pid)).toBe(true);
    await group.stop();
    await new Promise((r) => setTimeout(r, 100));
    expect(alive(pid)).toBe(false);
  });
});

describe("spawnGroup stop", () => {
  test("a process that ignores SIGTERM is killed after the grace period", async () => {
    const group = spawnGroup(
      process.execPath,
      ["-e", "process.on('SIGTERM', () => {}); setInterval(() => {}, 1000);"],
      {},
    );
    // Let it install its handler first.
    await new Promise((resolve) => setTimeout(resolve, 500));
    const started = Date.now();
    await group.stop(300);
    expect(group.child.exitCode !== null || group.child.signalCode !== null).toBe(true);
    expect(Date.now() - started).toBeLessThan(5_000);
  }, 10_000);
});

describe("contentSettled", () => {
  const quiet = 150;
  test("changes before the URL reaches the route do not count", () => {
    const events = [
      { t: 5, path: "/a" },
      { t: 300, path: "/b" },
      { t: 340, path: "/b" },
    ];
    expect(contentSettled(0, events, "/b", 1000, quiet)).toBe(340);
  });
  test("never arriving is null, never NaN or zero", () => {
    expect(contentSettled(0, [{ t: 5, path: "/a" }], "/b", 1000, quiet)).toBeNull();
  });
  test("not yet quiet is null", () => {
    expect(contentSettled(0, [{ t: 300, path: "/b" }], "/b", 400, quiet)).toBeNull();
  });
});

describe("tapFinding", () => {
  test("controls need 44, checkboxes and radios 24, links in text nothing", () => {
    expect(tapFinding({ kind: "button", inText: false, width: 43, height: 50 })).toContain("< 44");
    expect(tapFinding({ kind: "checkbox", inText: false, width: 24, height: 24 })).toBeNull();
    expect(tapFinding({ kind: "checkbox", inText: false, width: 16, height: 16 })).toContain(
      "< 24",
    );
    expect(tapFinding({ kind: "link", inText: true, width: 30, height: 16 })).toBeNull();
    expect(tapFinding({ kind: "link", inText: false, width: 30, height: 16 })).toContain("< 44");
  });
});

describe("headingFindings", () => {
  test("one h1, no skipped levels", () => {
    expect(headingFindings([1, 2, 3, 2])).toEqual([]);
    expect(headingFindings([2])).toEqual([
      "0 h1 elements, expected 1",
      "heading jumps from h0 to h2",
    ]);
    expect(headingFindings([1, 3])).toEqual(["heading jumps from h1 to h3"]);
  });
});

describe("compareSpeed with missing metrics", () => {
  const full = { ttfbCold: 10, ttfbWarm: 10, lcpCold: 10, lcpWarm: 10, clickToContent: 10 };
  test("a metric the baseline has but the run lacks fails", () => {
    const { clickToContent: _, ...partial } = full;
    expect(compareSpeed({ "/a": partial } as never, { "/a": full })).toEqual([
      expect.stringContaining("clickToContent: not measured"),
    ]);
  });
  test("a metric only the run has passes", () => {
    const { clickToContent: _, ...partial } = full;
    expect(compareSpeed({ "/a": full }, { "/a": partial } as never)).toEqual([]);
  });
});
