/**
 * @file report.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The sample report form's check: required owner, up to three known tags, a due date from today on, small attachments, and the values sent back on an error.
 * @whererun [SERVER]
 */

import { describe, expect, test } from "vitest";
import { checkReport, REPORT_MAX_BYTES } from "@/lib/sample/report";

const TODAY = "2026-12-17";

const form = (entries: [string, string | File][]) => {
  const data = new FormData();
  for (const [k, v] of entries) data.append(k, v);
  return data;
};

describe("checkReport", () => {
  test("a missing owner and a past date are field errors, and the values come back", () => {
    const state = checkReport(
      form([
        ["tags", "billing"],
        ["due", "2026-12-01"],
      ]),
      TODAY,
    );
    expect(state.ok).toBeUndefined();
    expect(state.fields?.owner).toBe("overview.report.ownerRequired");
    expect(state.fields?.due).toBe("overview.report.dueInPast");
    expect(state.values).toEqual({ owner: "", tags: ["billing"], due: "2026-12-01" });
  });

  test("an unknown owner or tag, or more than three tags, is refused", () => {
    const state = checkReport(
      form([
        ["owner", "nobody"],
        ["tags", "billing"],
        ["tags", "ops"],
        ["tags", "growth"],
        ["tags", "design"],
        ["due", TODAY],
      ]),
      TODAY,
    );
    expect(state.fields?.owner).toBe("overview.report.ownerRequired");
    expect(state.fields?.tags).toBe("overview.report.tagsInvalid");
  });

  test("an attachment over the limit is refused", () => {
    const big = new File([new Uint8Array(REPORT_MAX_BYTES + 1)], "big.bin");
    const state = checkReport(
      form([
        ["owner", "ana"],
        ["due", TODAY],
        ["attachments", big],
      ]),
      TODAY,
    );
    expect(state.fields?.attachments).toBe("overview.report.attachmentTooBig");
  });

  test("a valid report is ok, the empty file entry of a blank picker is ignored", () => {
    const state = checkReport(
      form([
        ["owner", "ana"],
        ["tags", "billing"],
        ["due", TODAY],
        ["attachments", new File([], "")],
      ]),
      TODAY,
    );
    expect(state).toEqual({
      ok: true,
      values: { owner: "ana", tags: ["billing"], due: TODAY },
      files: 0,
    });
  });

  test("the browser's today counts when it is within a day of the server's", () => {
    const due = "2026-12-17";
    const near = checkReport(
      form([
        ["owner", "ana"],
        ["due", due],
        ["today", due],
      ]),
      "2026-12-18",
    );
    expect(near.ok).toBe(true);
    const far = checkReport(
      form([
        ["owner", "ana"],
        ["due", "2026-12-10"],
        ["today", "2026-12-10"],
      ]),
      "2026-12-18",
    );
    expect(far.fields?.due).toBe("overview.report.dueInPast");
  });

  test("a repeated tag counts once", () => {
    const state = checkReport(
      form([
        ["owner", "ana"],
        ["due", TODAY],
        ["tags", "ops"],
        ["tags", "ops"],
      ]),
      TODAY,
    );
    expect(state.values?.tags).toEqual(["ops"]);
  });
});
