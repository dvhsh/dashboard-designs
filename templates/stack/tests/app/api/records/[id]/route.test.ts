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
});
