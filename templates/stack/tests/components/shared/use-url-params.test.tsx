/**
 * @file use-url-params.test.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Tests URL writes: unrelated keys kept, deletes, page reset, replace mode and scroll.
 * @whererun [CLIENT]
 */

import { afterEach, describe, expect, test, vi } from "vitest";
import { PAGE_PARAMS } from "@/constants/data-views";
import { render } from "../../_helpers/render";

const push = vi.fn();
const replace = vi.fn();
let search = "";
vi.mock("next/navigation", async (importOriginal) => ({
  ...(await importOriginal<typeof import("next/navigation")>()),
  useRouter: () => ({ push, replace }),
  usePathname: () => "/records",
  useSearchParams: () => new URLSearchParams(search),
}));

const { useUrlParams } = await import("@/components/shared/use-url-params");

type Api = ReturnType<typeof useUrlParams>;
let api: Api | undefined;
const Probe = () => {
  api = useUrlParams();
  return null;
};
const mount = (qs: string): Api => {
  search = qs;
  api = undefined;
  render(<Probe />);
  if (!api) throw new Error("not mounted");
  return api;
};

afterEach(() => {
  push.mockReset();
  replace.mockReset();
});

describe("useUrlParams", () => {
  test("keeps unrelated keys", () => {
    mount("q=a&sort=title").set("dir", "desc");
    expect(push).toHaveBeenCalledWith("/records?q=a&sort=title&dir=desc");
  });
  test("null and empty delete; nothing left is the bare path", () => {
    mount("q=a").setMany({ q: "" });
    expect(push).toHaveBeenCalledWith("/records");
  });
  test("reset drops the page position", () => {
    mount("q=a&page=4&cursor=c&before=b").set("q", "b", { reset: PAGE_PARAMS });
    expect(push).toHaveBeenCalledWith("/records?q=b");
  });
  test("replace mode and scroll", () => {
    mount("").set("q", "x", { mode: "replace", scroll: false });
    expect(replace).toHaveBeenCalledWith("/records?q=x", { scroll: false });
    expect(push).not.toHaveBeenCalled();
  });
  test("reads the current params", () => {
    expect(mount("q=hello").params.get("q")).toBe("hello");
  });
});
