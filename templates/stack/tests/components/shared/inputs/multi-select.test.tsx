/**
 * @file multi-select.test.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The multi-select submits one value per choice, removes the last chip on Backspace, and stops at its maximum.
 * @whererun [CLIENT]
 */

import { afterEach, describe, expect, test } from "vitest";
import type { InputItem } from "@/components/shared/inputs/input-item";
import { MultiSelect } from "@/components/shared/inputs/multi-select";
import { press, type } from "../../../_helpers/keys";
import { render, settle } from "../../../_helpers/render";

const ITEMS: InputItem[] = [
  { id: "a", label: "Alpha" },
  { id: "b", label: "Beta" },
  { id: "c", label: "Gamma" },
];

const mount = (ui: React.ReactNode) => {
  const r = render(<form>{ui}</form>);
  const form = r.container.querySelector("form") as HTMLFormElement;
  const input = r.container.querySelector('input[role="combobox"]') as HTMLInputElement;
  return { ...r, form, input };
};

const choose = async (input: HTMLInputElement, text: string) => {
  type(input, text);
  await settle();
  press(input, "ArrowDown");
  press(input, "Enter");
  await settle();
};

afterEach(() => {
  document.body.innerHTML = "";
});

describe("MultiSelect", () => {
  test("submits one value per choice", async () => {
    const { form, input } = mount(<MultiSelect name="tags" label="Tags" items={ITEMS} />);
    await choose(input, "alp");
    await choose(input, "bet");
    expect(new FormData(form).getAll("tags")).toEqual(["a", "b"]);
  });

  test("Backspace in the empty box removes the last chip", async () => {
    const { form, input } = mount(
      <MultiSelect name="tags" label="Tags" items={ITEMS} defaultValue={["a", "b"]} />,
    );
    type(input, "");
    press(input, "Backspace");
    await settle();
    expect(new FormData(form).getAll("tags")).toEqual(["a"]);
  });

  test("stops at max", async () => {
    const { form, input } = mount(
      <MultiSelect name="tags" label="Tags" items={ITEMS} defaultValue={["a", "b"]} max={2} />,
    );
    await choose(input, "gam");
    expect(new FormData(form).getAll("tags")).toEqual(["a", "b"]);
  });
});
