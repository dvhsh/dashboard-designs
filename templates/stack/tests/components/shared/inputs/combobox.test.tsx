/**
 * @file combobox.test.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The combobox submits the chosen key, matches across accents, shows hint then error, and ignores a stale search answer.
 * @whererun [CLIENT]
 */

import { afterEach, describe, expect, test } from "vitest";
import { Combobox } from "@/components/shared/inputs/combobox";
import type { InputItem } from "@/components/shared/inputs/input-item";
import { press, type } from "../../../_helpers/keys";
import { render, settle } from "../../../_helpers/render";

const ITEMS: InputItem[] = [
  { id: "cafe-id", label: "Café" },
  { id: "tea-id", label: "Tea" },
];

const mount = (ui: React.ReactNode) => {
  const r = render(<form>{ui}</form>);
  const form = r.container.querySelector("form") as HTMLFormElement;
  const input = r.container.querySelector('input[role="combobox"]') as HTMLInputElement;
  return { ...r, form, input };
};

afterEach(() => {
  document.body.innerHTML = "";
});

describe("Combobox", () => {
  test("submits the chosen key, matched without the accent", async () => {
    const { form, input } = mount(<Combobox name="owner" label="Owner" items={ITEMS} />);
    type(input, "cafe");
    await settle();
    press(input, "ArrowDown");
    press(input, "Enter");
    await settle();
    expect(new FormData(form).get("owner")).toBe("cafe-id");
  });

  test("submits empty when nothing is chosen", () => {
    const { form } = mount(<Combobox name="owner" label="Owner" items={ITEMS} />);
    expect(new FormData(form).get("owner")).toBe("");
  });

  test("hint, then error, then hint again on a new attempt", () => {
    const ui = (error?: string, attempt?: unknown) => (
      <form>
        <Combobox
          name="owner"
          label="Owner"
          items={ITEMS}
          hint="Pick one"
          error={error}
          attempt={attempt}
        />
      </form>
    );
    const r = render(ui());
    expect(r.container.textContent).toContain("Pick one");
    r.rerender(ui("Owner is required", 1));
    expect(r.container.textContent).toContain("Owner is required");
    expect(r.container.textContent).not.toContain("Pick one");
    expect(r.container.querySelector("input")?.getAttribute("aria-invalid")).toBe("true");
    r.rerender(ui(undefined, 2));
    expect(r.container.textContent).toContain("Pick one");
  });

  test("a stale search answer never replaces a newer one", async () => {
    const calls: { q: string; signal: AbortSignal; resolve: (items: InputItem[]) => void }[] = [];
    const load = (q: string, signal: AbortSignal) =>
      new Promise<InputItem[]>((resolve) => calls.push({ q, signal, resolve }));
    const { input } = mount(<Combobox name="owner" label="Owner" load={load} />);
    type(input, "ca");
    await settle(400);
    type(input, "caf");
    await settle(400);
    const [older, newer] = [calls.at(-2), calls.at(-1)];
    expect(older?.signal.aborted).toBe(true);
    newer?.resolve([{ id: "new", label: "Café new" }]);
    await settle();
    older?.resolve([{ id: "old", label: "Café old" }]);
    await settle();
    const text = document.body.textContent ?? "";
    expect(text).toContain("Café new");
    expect(text).not.toContain("Café old");
  });
});
