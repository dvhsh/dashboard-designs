/**
 * @file data-table.test.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Tests DataTable behaviour: sort headers write the URL, empty versus no matches, clear filters, busy state, virtual rows above the limit.
 * @whererun [CLIENT]
 */

import { afterAll, afterEach, beforeAll, describe, expect, test, vi } from "vitest";
import { act, render } from "../../_helpers/render";

const push = vi.fn();
let search = "";
vi.mock("next/navigation", async (importOriginal) => ({
  ...(await importOriginal<typeof import("next/navigation")>()),
  useRouter: () => ({ push, replace: vi.fn() }),
  usePathname: () => "/records",
  useSearchParams: () => new URLSearchParams(search),
}));

const { DataTable } = await import("@/components/shared/data-table");

type Row = { id: string; name: string; amount: number };
const rows = (n: number): Row[] =>
  Array.from({ length: n }, (_, i) => ({ id: `r${i}`, name: `Row ${i}`, amount: i }));
const columns = [
  { id: "name", header: "Name", cell: (r: Row) => r.name, sortable: true },
  { id: "amount", header: "Amount", cell: (r: Row) => r.amount, numeric: true, sortable: true },
];

const mounted: { unmount: () => void }[] = [];
const show = (qs: string, data: Row[], extra: Record<string, unknown> = {}) => {
  search = qs;
  const view = render(
    <DataTable
      sort={new URLSearchParams(qs).get("sort") ?? "name"}
      dir={new URLSearchParams(qs).get("dir") === "desc" ? "desc" : "asc"}
      columns={columns}
      rows={data}
      getRowKey={(r) => r.id}
      caption="Rows"
      empty="Nothing yet"
      {...extra}
    />,
  );
  mounted.push(view);
  return view.container;
};
const click = (el: Element | null | undefined) => act(() => (el as HTMLElement).click());
const header = (c: HTMLElement, name: string) =>
  [...c.querySelectorAll("th")].find((th) => th.textContent?.includes(name));

afterEach(() => {
  for (const m of mounted.splice(0)) m.unmount();
  push.mockReset();
});

describe("DataTable", () => {
  test("sorting an unsorted column writes asc and resets the page", () => {
    const c = show("q=a&page=3", rows(3));
    click(header(c, "Amount")?.querySelector("button"));
    expect(push).toHaveBeenCalledWith("/records?q=a&sort=amount&dir=asc");
  });
  test("sorting the active asc column writes desc; aria-sort follows the URL", () => {
    const c = show("sort=amount&dir=asc", rows(3));
    expect(header(c, "Amount")?.getAttribute("aria-sort")).toBe("ascending");
    expect(header(c, "Name")?.getAttribute("aria-sort")).toBe("none");
    click(header(c, "Amount")?.querySelector("button"));
    expect(push).toHaveBeenCalledWith("/records?sort=amount&dir=desc");
  });
  test("the default sort shows as active; its first click flips the default direction", () => {
    const c = show("", rows(3), { sort: "amount", dir: "desc" });
    expect(header(c, "Amount")?.getAttribute("aria-sort")).toBe("descending");
    click(header(c, "Amount")?.querySelector("button"));
    expect(push).toHaveBeenCalledWith("/records?sort=amount&dir=asc");
  });
  test("no rows and no filters shows the empty message", () => {
    const c = show("", []);
    expect(c.textContent).toContain("Nothing yet");
    expect(c.textContent).not.toContain("Clear filters");
  });
  test("no rows with a filter offers Clear filters, which keeps sort and size", () => {
    const c = show("q=zzz&page=2&sort=amount&dir=desc&size=50", []);
    expect(c.textContent).not.toContain("Nothing yet");
    const clear = [...c.querySelectorAll("button")].find((b) => b.textContent === "Clear filters");
    click(clear);
    expect(push).toHaveBeenCalledWith("/records?sort=amount&dir=desc&size=50");
  });
  test("declared filter keys count as filters", () => {
    const c = show("kind=Alert", [], { filterKeys: ["q", "kind"] });
    expect(c.textContent).toContain("Clear filters");
  });
  test("busy keeps rows and marks the table", () => {
    const c = show("", rows(3), { busy: true });
    expect(c.querySelector("table")?.getAttribute("aria-busy")).toBe("true");
    expect(c.querySelectorAll("tbody tr")).toHaveLength(3);
  });
  test("numeric cells use tabular figures", () => {
    const c = show("", rows(1));
    expect(c.querySelector("tbody td:nth-child(2)")?.className).toContain("tabular-nums");
  });
});

describe("DataTable windowing", () => {
  // jsdom has no layout: the scroll box is 440px tall and each row measures 44px.
  const height = Object.getOwnPropertyDescriptor(Element.prototype, "clientHeight");
  const offset = Object.getOwnPropertyDescriptor(HTMLElement.prototype, "offsetHeight");
  beforeAll(() => {
    Object.defineProperty(Element.prototype, "clientHeight", {
      configurable: true,
      get: () => 440,
    });
    Object.defineProperty(HTMLElement.prototype, "offsetHeight", {
      configurable: true,
      get: () => 44,
    });
  });
  afterAll(() => {
    if (height) Object.defineProperty(Element.prototype, "clientHeight", height);
    if (offset) Object.defineProperty(HTMLElement.prototype, "offsetHeight", offset);
  });

  test("25 rows render all; 250 rows render a window", () => {
    expect(show("", rows(25)).querySelectorAll("tbody tr")).toHaveLength(25);
    const big = show("", rows(250)).querySelectorAll("tbody tr[data-index]");
    expect(big.length).toBeGreaterThan(0);
    expect(big.length).toBeLessThan(250);
  });
});
