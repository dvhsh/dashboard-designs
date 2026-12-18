/**
 * @file date-range-picker.test.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The range picker submits From and To, refuses an end before the start, and its presets count back from today.
 * @whererun [CLIENT]
 */

import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { DateRangePicker } from "@/components/shared/inputs/date-range-picker";
import { act, render } from "../../../_helpers/render";

const mount = (ui: React.ReactNode) => {
  const r = render(<form>{ui}</form>);
  return { ...r, form: r.container.querySelector("form") as HTMLFormElement };
};

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date(2026, 11, 17, 12));
});

afterEach(() => {
  vi.useRealTimers();
  document.body.innerHTML = "";
});

describe("DateRangePicker", () => {
  test("submits nameFrom and nameTo", () => {
    const { form } = mount(
      <DateRangePicker
        name="created"
        label="Created"
        defaultValue={{ from: "2026-12-01", to: "2026-12-17" }}
      />,
    );
    const data = new FormData(form);
    expect(data.get("createdFrom")).toBe("2026-12-01");
    expect(data.get("createdTo")).toBe("2026-12-17");
  });

  test("an end before the start is refused", () => {
    const { container } = mount(
      <DateRangePicker
        name="created"
        label="Created"
        defaultValue={{ from: "2026-12-17", to: "2026-12-10" }}
      />,
    );
    expect(container.textContent).toContain("The end comes before the start.");
  });

  test("the last-7-days preset ends today and hands over ISO strings", () => {
    const onChange = vi.fn();
    const { container } = mount(
      <DateRangePicker name="created" label="Created" presets onChange={onChange} />,
    );
    const button = [...container.querySelectorAll("button")].find(
      (b) => b.textContent === "Last 7 days",
    ) as HTMLButtonElement;
    act(() => button.click());
    expect(onChange).toHaveBeenLastCalledWith({ from: "2026-12-11", to: "2026-12-17" });
  });

  test("presets can count in UTC, as a UTC filter needs", () => {
    // 20:00 on Dec 17 in Los Angeles is already Dec 18 in UTC.
    vi.setSystemTime(new Date(2026, 11, 17, 20));
    const onChange = vi.fn();
    const { container } = mount(
      <DateRangePicker name="created" label="Created" presets timeZone="UTC" onChange={onChange} />,
    );
    const button = [...container.querySelectorAll("button")].find(
      (b) => b.textContent === "Today",
    ) as HTMLButtonElement;
    act(() => button.click());
    expect(onChange).toHaveBeenLastCalledWith({ from: "2026-12-18", to: "2026-12-18" });
  });
});
