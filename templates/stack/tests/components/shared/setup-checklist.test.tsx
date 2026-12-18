/**
 * @file setup-checklist.test.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description SetupChecklist: counts, open steps first, the finished state once, Hide
 *   remembered, and Hide still works when storage throws.
 * @whererun [SERVER]
 */

import { afterEach, describe, expect, test, vi } from "vitest";
import { SetupChecklist } from "@/components/shared/setup-checklist";
import type { SetupStep } from "@/lib/setup/steps";
import { act, render, stubMedia } from "../../_helpers/render";

vi.mock("next/navigation", async (importOriginal) => ({
  ...(await importOriginal<typeof import("next/navigation")>()),
  useRouter: () => ({ prefetch: () => {} }),
}));
vi.mock("@tanstack/react-query", () => ({ useQueryClient: () => ({ prefetchQuery: () => {} }) }));

afterEach(() => {
  document.body.innerHTML = "";
  localStorage.clear();
  vi.restoreAllMocks();
});

const LABELS = [
  "shell.setup.steps.invite",
  "shell.setup.steps.secure",
  "shell.setup.steps.record",
] as const;

const steps = (done: boolean[]): SetupStep[] =>
  done.map((d, i) => ({ id: `s${i}`, label: LABELS[i % 3], href: "/settings", done: d }));

const region = () => document.querySelector("section");
const hide = () => {
  const button = [...document.querySelectorAll("button")].find((b) => b.textContent === "Hide");
  if (!button) throw new Error("no Hide");
  act(() => button.click());
};

describe("SetupChecklist", () => {
  test("renders nothing for no steps", () => {
    stubMedia();
    render(<SetupChecklist steps={[]} />);
    expect(region()).toBeNull();
  });

  test("counts done steps and lists open ones first", () => {
    stubMedia();
    render(<SetupChecklist steps={steps([true, false, true])} />);
    expect(region()?.textContent).toContain("2 of 3 done");
    const items = [...document.querySelectorAll("li")].map((li) => li.textContent);
    expect(items[0]).toContain("Secure your account");
    const bar = document.querySelector('[role="progressbar"]');
    expect(bar?.getAttribute("aria-valuenow")).toBe("2");
    expect(bar?.getAttribute("aria-valuemax")).toBe("3");
  });

  test("all done shows the finished state, and Hide is remembered", () => {
    stubMedia();
    const first = render(<SetupChecklist steps={steps([true, true])} />);
    expect(region()?.textContent).toContain("All set");
    hide();
    expect(region()).toBeNull();
    expect(localStorage.getItem("setup-hidden")).toBe("1");
    first.unmount();
    render(<SetupChecklist steps={steps([true, true])} />);
    expect(region()).toBeNull();
  });

  test("the finished state shows once: the next visit renders nothing without Hide", () => {
    stubMedia();
    const first = render(<SetupChecklist steps={steps([true, true])} />);
    expect(region()?.textContent).toContain("All set");
    first.unmount();
    render(<SetupChecklist steps={steps([true, true])} />);
    expect(region()).toBeNull();
  });

  test("a stored Hide hides even with open steps", () => {
    stubMedia();
    localStorage.setItem("setup-hidden", "1");
    render(<SetupChecklist steps={steps([false])} />);
    expect(region()).toBeNull();
  });

  test("Hide still works for the session when storage throws", () => {
    stubMedia();
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    render(<SetupChecklist steps={steps([false])} />);
    hide();
    expect(region()).toBeNull();
  });
});
