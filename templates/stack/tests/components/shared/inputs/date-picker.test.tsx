/**
 * @file date-picker.test.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The date picker submits an ISO date, submits nothing for an impossible one, and says when a date is out of range.
 * @whererun [CLIENT]
 */

import { afterEach, describe, expect, test } from "vitest";
import { DatePicker } from "@/components/shared/inputs/date-picker";
import { render } from "../../../_helpers/render";

const mount = (ui: React.ReactNode) => {
  const r = render(<form>{ui}</form>);
  return { ...r, form: r.container.querySelector("form") as HTMLFormElement };
};

afterEach(() => {
  document.body.innerHTML = "";
});

describe("DatePicker", () => {
  test("submits the date as YYYY-MM-DD", () => {
    const { form } = mount(<DatePicker name="due" label="Due" defaultValue="2026-12-17" />);
    expect(new FormData(form).get("due")).toBe("2026-12-17");
  });

  test("an impossible date submits empty, not a shifted one", () => {
    const { form } = mount(<DatePicker name="due" label="Due" defaultValue="2026-02-30" />);
    expect(new FormData(form).get("due") ?? "").toBe("");
  });

  test("a date before min shows the range error", () => {
    const { container } = mount(
      <DatePicker name="due" label="Due" defaultValue="2026-12-01" min="2026-12-10" />,
    );
    expect(container.textContent).toContain("Pick a date from");
  });
});
