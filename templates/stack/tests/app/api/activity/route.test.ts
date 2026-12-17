/**
 * @file route.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Tests GET /api/activity: the full list, and only newer events with `after`.
 * @whererun [SERVER]
 */

import { describe, expect, test } from "vitest";
import { GET } from "@/app/api/activity/route";

const seqs = async (url: string) =>
  ((await (await GET(new Request(url))).json()).items as { seq: number }[]).map((e) => e.seq);

describe("GET /api/activity", () => {
  test("every event, or only those past after", async () => {
    expect(await seqs("http://x/api/activity")).toEqual([4, 3, 2, 1]);
    expect(await seqs("http://x/api/activity?after=2")).toEqual([4, 3]);
    expect(await seqs("http://x/api/activity?after=junk")).toEqual([4, 3, 2, 1]);
  });
});
