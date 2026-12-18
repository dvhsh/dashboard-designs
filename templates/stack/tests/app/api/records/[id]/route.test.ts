/**
 * @file route.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description DELETE /api/records/[id]: 204 when deleted, 404 for an unknown id.
 * @whererun [SERVER]
 */

import { afterEach, describe, expect, test } from "vitest";
import { DELETE } from "@/app/api/records/[id]/route";
import { resetRecords } from "@/lib/sample/records-data";

const del = (id: string) =>
  DELETE(new Request(`http://x/api/records/${id}`, { method: "DELETE" }), {
    params: Promise.resolve({ id }),
  });

afterEach(() => resetRecords());

describe("DELETE /api/records/[id]", () => {
  test("204, then 404 for the same id", async () => {
    expect((await del("rec-0001")).status).toBe(204);
    expect((await del("rec-0001")).status).toBe(404);
  });

  test("403 from another site: a cross-site form or fetch cannot delete", async () => {
    const res = await DELETE(
      new Request("http://localhost:3000/api/records/rec-0001", {
        method: "DELETE",
        headers: { "sec-fetch-site": "cross-site", origin: "https://evil.test" },
      }),
      { params: Promise.resolve({ id: "rec-0001" }) },
    );
    expect(res.status).toBe(403);
    expect((await del("rec-0001")).status).toBe(204);
  });
});
