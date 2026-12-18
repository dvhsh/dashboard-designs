/**
 * @file records-import.test.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Picking a CSV shows what will happen before anything is written: the good rows counted, each bad one with its line and field.
 * @whererun [CLIENT]
 */

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, beforeAll, describe, expect, test, vi } from "vitest";
import { RecordsImport } from "@/components/records/records-import";
import { pick, stubFiles } from "../../_helpers/files";
import { act, render, stubDialog } from "../../_helpers/render";

beforeAll(() => {
  stubFiles();
  stubDialog();
});

afterEach(() => {
  document.body.innerHTML = "";
});

const flush = () => act(() => new Promise((r) => setTimeout(r, 0)));

describe("RecordsImport", () => {
  test("a file with two good rows and one bad shows the counts and the bad line", async () => {
    const run = vi.fn(async () => ({ ok: true as const, added: 2 }));
    const { container } = render(
      <QueryClientProvider client={new QueryClient()}>
        <RecordsImport importAction={run} onDone={() => {}} />
      </QueryClientProvider>,
    );
    const open = [...container.querySelectorAll("button")].find(
      (b) => b.textContent === "Import CSV",
    );
    act(() => open?.click());
    const picker = document.querySelector('input[type="file"]:not([hidden])') as HTMLInputElement;
    const csv = "title,kind,amount\nA,Invoice,1\nB,Nope,2\nC,Deploy,3\n";
    act(() => pick(picker, [new File([csv], "r.csv", { type: "text/csv" })]));
    // The schema loads with a dynamic import, so the preview lands a few ticks later.
    await vi.waitFor(() => expect(document.body.textContent).toContain("Line 3"));
    const text = document.body.textContent ?? "";
    expect(text).toContain("kind");
    const go = [...document.querySelectorAll("button")].find(
      (b) => b.textContent === "Import 2 rows",
    );
    expect(go).toBeTruthy();
    act(() => go?.click());
    await flush();
    expect(run).toHaveBeenCalledWith([
      expect.objectContaining({ title: "A" }),
      expect.objectContaining({ title: "C" }),
    ]);
  });

  test("a file over the import cap says so before anything is sent", async () => {
    const run = vi.fn();
    const { container } = render(
      <QueryClientProvider client={new QueryClient()}>
        <RecordsImport importAction={run} onDone={() => {}} />
      </QueryClientProvider>,
    );
    act(() =>
      [...container.querySelectorAll("button")]
        .find((b) => b.textContent === "Import CSV")
        ?.click(),
    );
    const picker = document.querySelector('input[type="file"]:not([hidden])') as HTMLInputElement;
    const csv = `title,kind,amount\n${"A,Invoice,1\n".repeat(2001)}`;
    act(() => pick(picker, [new File([csv], "r.csv", { type: "text/csv" })]));
    await vi.waitFor(() =>
      expect(document.body.textContent).toContain("more rows than one import takes"),
    );
    expect(run).not.toHaveBeenCalled();
  });
});
