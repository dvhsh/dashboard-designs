/**
 * @file command-palette.test.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Tests the command palette: opening and closing with focus returned, pages and
 *   actions listed, navigation recorded as a recent visit, debounced grouped search with a
 *   count announced, and a search failure that leaves pages usable.
 * @whererun [SERVER]
 */

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { AnnouncerRegion } from "@/components/shared/announcer-region";
import { ANNOUNCER_REGION_ID } from "@/lib/feedback/announce";
import { act, render } from "../../_helpers/render";

const push = vi.fn();
let pathname = "/";
vi.mock("next/navigation", async (importOriginal) => ({
  ...(await importOriginal<typeof import("next/navigation")>()),
  useRouter: () => ({ push }),
  usePathname: () => pathname,
}));
vi.mock("@/constants/nav", () => ({
  NAV: [
    { href: "/overview", label: "nav.overview" },
    { href: "/records", label: "nav.records", keywords: "nav.keywords.records" },
  ],
}));

const { CommandPalette } = await import("@/components/shared/command-palette");
const { CommandButton } = await import("@/components/shared/command-button");
const { CommandActionsProvider, useCommandAction } = await import(
  "@/components/shared/command-actions-provider"
);
const { getRecents } = await import("@/lib/command/recents");

const archive = vi.fn();
const Archive = () => {
  useCommandAction({ id: "archive", label: "Archive all", run: archive });
  return null;
};

const fetches: string[] = [];
const stubFetch = (fail = false) =>
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string) => {
      const q = new URL(url, "http://x").searchParams.get("q") ?? "";
      fetches.push(q);
      if (fail) return new Response(null, { status: 500 });
      return Response.json({
        groups: [
          {
            kind: "sample",
            title: "nav.records",
            results: [
              { id: "1", label: `Invoice ${q}`, href: "/overview?item=1" },
              { id: "2", label: `Deploy ${q}`, href: "/overview?item=2" },
            ],
          },
        ],
      });
    }),
  );

const wait = (ms: number) => act(() => new Promise((r) => setTimeout(r, ms)));
const key = (k: string, init: KeyboardEventInit = {}, target: EventTarget = document) =>
  act(() => {
    target.dispatchEvent(
      new KeyboardEvent("keydown", { key: k, bubbles: true, cancelable: true, ...init }),
    );
  });
const type = (value: string) =>
  act(() => {
    const input = document.querySelector("[cmdk-input]") as HTMLInputElement;
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set?.call(input, value);
    input.dispatchEvent(new Event("input", { bubbles: true }));
  });
const items = () => [...document.querySelectorAll("[cmdk-item]")].map((i) => i.textContent);
const choose = (label: string) =>
  act(() => {
    const item = [...document.querySelectorAll("[cmdk-item]")].find((i) =>
      i.textContent?.includes(label),
    );
    item?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
  });
const dialog = () => document.querySelector('[role="dialog"]');

const mounted: { unmount: () => void }[] = [];
const mount = () => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const r = render(
    <QueryClientProvider client={client}>
      <CommandActionsProvider>
        <AnnouncerRegion />
        <CommandButton />
        <Archive />
        <CommandPalette />
      </CommandActionsProvider>
    </QueryClientProvider>,
  );
  mounted.push(r);
  return r;
};

beforeEach(() => {
  globalThis.ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  } as unknown as typeof ResizeObserver;
  Element.prototype.scrollIntoView = () => {};
  localStorage.clear();
  pathname = "/";
  stubFetch();
});

afterEach(() => {
  for (const r of mounted.splice(0)) r.unmount();
  fetches.length = 0;
  push.mockReset();
  archive.mockReset();
  vi.unstubAllGlobals();
  document.body.innerHTML = "";
});

describe("CommandPalette", () => {
  test("Mod+K opens and Escape closes, focus returns to the opener", async () => {
    const r = mount();
    const opener = r.container.querySelector("button") as HTMLButtonElement;
    opener.focus();
    key("k", { ctrlKey: true });
    expect(dialog()).not.toBeNull();
    key("Escape", {}, document.activeElement ?? document);
    await wait(20);
    expect(dialog()).toBeNull();
    expect(document.activeElement).toBe(opener);
  });

  test("CommandButton opens it", () => {
    const r = mount();
    act(() => (r.container.querySelector("button") as HTMLButtonElement).click());
    expect(dialog()).not.toBeNull();
  });

  test("lists NAV pages and registered actions", () => {
    mount();
    key("k", { ctrlKey: true });
    expect(items()).toEqual(expect.arrayContaining(["Overview", "Records", "Archive all"]));
  });

  test("an accented query still finds the page", async () => {
    stubFetch();
    mount();
    key("k", { ctrlKey: true });
    type("Récörds");
    await wait(10);
    expect(items()).toContain("Records");
  });

  test("selecting a page navigates and records a visit", () => {
    mount();
    key("k", { ctrlKey: true });
    choose("Records");
    expect(push).toHaveBeenCalledWith("/records");
    expect(dialog()).toBeNull();
    expect(getRecents().map((r) => r.href)).toEqual(["/records"]);
  });

  test("selecting an action runs it and closes", () => {
    mount();
    key("k", { ctrlKey: true });
    choose("Archive all");
    expect(archive).toHaveBeenCalledTimes(1);
    expect(dialog()).toBeNull();
  });

  test("pathname change in NAV records a visit", () => {
    pathname = "/overview";
    mount();
    expect(getRecents().map((r) => r.href)).toEqual(["/overview"]);
    pathname = "/elsewhere";
    mount();
    expect(getRecents().map((r) => r.href)).toEqual(["/overview"]);
  });

  test("debounced search shows grouped results and announces the count", async () => {
    mount();
    key("k", { ctrlKey: true });
    type("ab");
    await wait(100);
    type("abc");
    // Debounce, response, then the announcer's own delay: on a busy machine no fixed wait covers them.
    await vi.waitFor(
      async () => {
        await wait(20);
        expect(document.getElementById(ANNOUNCER_REGION_ID)?.textContent).toBe("2 results");
      },
      { timeout: 4000 },
    );
    expect(fetches).toEqual(["abc"]);
    expect(items()).toEqual(expect.arrayContaining(["Invoice abc", "Deploy abc"]));
  });

  test("search failure shows an alert, pages still listed", async () => {
    stubFetch(true);
    mount();
    key("k", { ctrlKey: true });
    type("rec");
    await wait(300);
    await wait(50);
    expect(document.querySelector('[role="alert"]:not(#announcer-alert)')?.textContent).toBe(
      "Search failed. Try again.",
    );
    expect(items()).toContain("Records");
  });

  test("server results show without the empty state", async () => {
    mount();
    key("k", { ctrlKey: true });
    type("zzz");
    await wait(300);
    await wait(50);
    expect(items()).toEqual(expect.arrayContaining(["Invoice zzz"]));
    expect(document.querySelector("[cmdk-empty]")).toBeNull();
  });

  test("a pending search does not announce the previous count", async () => {
    mount();
    key("k", { ctrlKey: true });
    type("ab");
    await wait(300);
    await wait(150);
    expect(document.getElementById(ANNOUNCER_REGION_ID)?.textContent).toBe("2 results");
    vi.stubGlobal(
      "fetch",
      vi.fn(() => new Promise(() => {})),
    );
    type("abcd");
    await wait(300);
    await wait(50);
    expect(document.getElementById(ANNOUNCER_REGION_ID)?.textContent).toBe("");
  });

  test("the palette marker sits inside the dialog (cmdk forwards it)", () => {
    mount();
    key("k", { ctrlKey: true });
    expect(dialog()?.querySelector("[data-command-palette]")).not.toBeNull();
  });
});
