/**
 * @file data-views.test.ts
 * @author David Heffler (@dvhsh)
 * @created 2026-12-17
 * @description Tests the data-view checks: column labels for non-string headers, table markup only
 *   in the primitives, and URL writes only through useUrlParams.
 * @whererun [SERVER]
 */

// biome-ignore-all lint/suspicious/noTemplateCurlyInString: fixtures are source text, not templates.
import { describe, expect, test } from "vitest";
import {
  checkRawTables,
  checkTableLabels,
  checkUrlWrites,
} from "../../templates/stack/tests/architecture/rules/data-views";
import { project } from "../_helpers/project";

const paths = (vs: { path: string }[]) => vs.map((v) => v.path);

describe("data-view rules", () => {
  test("the house patterns pass", () => {
    const root = project({
      "src/components/ui/table.tsx":
        "export const Table = () => <table><tbody><tr><td /></tr></tbody></table>;",
      "src/components/shared/virtual-table-body.tsx":
        "export const V = () => <tr aria-hidden><td /></tr>;",
      "src/components/shared/use-url-params.ts":
        "const n = new URLSearchParams(p); router.push(`${pathname}?${qs}`);",
      "src/hooks/shared/use-url-params.ts":
        "const n = new URLSearchParams(p); router.replace(`?${n}`);",
      "src/lib/data-views/page-href.ts":
        "const next = new URLSearchParams(params.toString());",
      "src/components/records/cols.tsx": `const COLUMNS = [
  { id: "title", header: "Title", cell: (r) => r.title },
  {
    id: "amount",
    header: <span className="sr-only">Amount</span>,
    label: "Amount",
    cell: (r) => r.amount,
  },
];
// <table> in a comment
router.push("/records");`,
    });
    expect([
      ...checkTableLabels(root),
      ...checkRawTables(root),
      ...checkUrlWrites(root),
    ]).toEqual([]);
  });

  test("a non-string header without a label fails", () => {
    const root = project({
      "src/components/a.tsx": `const C = [
  { id: "a", header: <span>A</span>, cell: (r) => r.a },
  { id: "b", header: render("b"), cell: (r) => r.b },
  { id: "c", header: t("c"), cell: (r) => r.c },
];`,
    });
    // A translator call (t, getTranslations' t) returns a string: no label needed.
    expect(checkTableLabels(root).map((v) => v.message)).toEqual([
      expect.stringContaining("line 2"),
      expect.stringContaining("line 3"),
    ]);
  });

  test("table markup outside the primitives fails", () => {
    const root = project({
      "src/app/x/page.tsx": "export default () => <table />;",
      "src/components/y.tsx": "export const Y = () => <td>1</td>;",
    });
    expect(paths(checkRawTables(root))).toEqual([
      "src/app/x/page.tsx",
      "src/components/y.tsx",
    ]);
  });

  test("hand-built query strings for navigation fail", () => {
    const root = project({
      "src/components/a.tsx": "router.push(`/x?page=${p}`);",
      "src/components/b.tsx": 'router.replace("/x?q=" + q);',
      "src/components/c.tsx":
        "const s = new URLSearchParams(params); router.push(`/x?${s}`);",
      "src/components/d.tsx":
        "const s = new URLSearchParams(params); fetch(`/api?${s}`);",
    });
    expect(paths(checkUrlWrites(root))).toEqual([
      "src/components/a.tsx",
      "src/components/b.tsx",
      "src/components/c.tsx",
    ]);
  });
});
