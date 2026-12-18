/**
 * @file field.test.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Field: quiet on the first try, checks when focus leaves, clears as soon as the
 *   value is fixed, and hides a server error once the field is edited.
 * @whererun [CLIENT]
 */

import { afterEach, describe, expect, test, vi } from "vitest";
import { Field, type FieldProps } from "@/components/shared/field";
import { act, render } from "../../_helpers/render";

const views: { unmount: () => void }[] = [];
afterEach(() => {
  for (const v of views.splice(0)) v.unmount();
});

const mount = (props: Partial<FieldProps> & { attempt?: unknown } = {}) => {
  const view = render(<Field name="email" label="Email" type="email" required {...props} />);
  views.push(view);
  const input = view.container.querySelector("input") as HTMLInputElement;
  return { ...view, input };
};

/** Sets the value as the browser does on typing, then fires the input event React listens for. */
const type = (input: HTMLInputElement, value: string) =>
  act(() => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set?.call(input, value);
    input.dispatchEvent(new Event("input", { bubbles: true }));
  });
const leave = (input: HTMLInputElement) =>
  act(() => {
    input.dispatchEvent(new FocusEvent("focusout", { bubbles: true }));
  });
const shown = (container: HTMLElement) =>
  container.querySelector("[id$=-error]")?.textContent ?? null;

describe("Field", () => {
  test("no error while typing the first time", () => {
    const { container, input } = mount();
    type(input, "not-an");
    expect(shown(container)).toBeNull();
  });

  test("blur on an empty required field shows required", () => {
    const { container, input } = mount();
    leave(input);
    expect(shown(container)).toBe("Fill in this field.");
  });

  test("blur checks the current value, even one filled with no input event", () => {
    const { container, input } = mount();
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set?.call(
      input,
      "a@b.test",
    );
    leave(input);
    expect(shown(container)).toBeNull();
  });

  test("a valid value clears the error without another blur", () => {
    const { container, input } = mount();
    type(input, "nope");
    leave(input);
    expect(shown(container)).toBe("Enter an email address.");
    type(input, "a@b.test");
    expect(shown(container)).toBeNull();
  });

  test("a server error hides once the field is edited", () => {
    const { container, input } = mount({ error: "account.errors.emailTaken" });
    expect(shown(container)).toBe("An account with that email already exists.");
    type(input, "other@b.test");
    expect(shown(container)).toBeNull();
  });

  test("the same server error shows again after a new attempt", () => {
    const first = {};
    const view = mount({ error: "account.errors.emailTaken", attempt: first });
    type(view.input, "other@b.test");
    view.rerender(
      <Field
        name="email"
        label="Email"
        type="email"
        required
        error="account.errors.emailTaken"
        attempt={{}}
      />,
    );
    expect(shown(view.container)).toBe("An account with that email already exists.");
  });

  test("a new attempt clears a stale client error, so the server's verdict shows", () => {
    const view = mount({ attempt: {} });
    leave(view.input);
    expect(shown(view.container)).toBe("Fill in this field.");
    view.rerender(
      <Field
        name="email"
        label="Email"
        type="email"
        required
        error="account.errors.emailTaken"
        attempt={{}}
      />,
    );
    expect(shown(view.container)).toBe("An account with that email already exists.");
  });

  test("two forms on one page with the same field name label their own inputs", () => {
    const view = render(
      <>
        <Field name="email" label="New email" type="email" />
        <Field name="email" label="Invite email" type="email" />
      </>,
    );
    views.push(view);
    const [first, second] = [...view.container.querySelectorAll("input")];
    expect(first?.id).not.toBe(second?.id);
    const labels = [...view.container.querySelectorAll("label")];
    expect(labels.map((l) => l.htmlFor)).toEqual([first?.id, second?.id]);
  });

  test("a caller's aria-describedby is kept beside the error", () => {
    const { input } = mount({ "aria-describedby": "extra" });
    expect(input.getAttribute("aria-describedby")).toBe("extra");
    leave(input);
    expect(input.getAttribute("aria-describedby")).toBe(`extra ${input.id}-error`);
  });

  test("aria-invalid and aria-describedby follow the shown error", () => {
    const { input } = mount();
    expect(input.getAttribute("aria-invalid")).toBeNull();
    leave(input);
    expect(input.getAttribute("aria-invalid")).toBe("true");
    expect(input.getAttribute("aria-describedby")).toBe(`${input.id}-error`);
    type(input, "a@b.test");
    expect(input.getAttribute("aria-invalid")).toBeNull();
  });

  test("a hint stays through edits, is not an error, and gives way to one", () => {
    const { container, input } = mount({ hint: "auth.form.codeHint" });
    const hint = () => container.querySelector("[id$=-hint]")?.textContent ?? null;
    expect(hint()).toBeTruthy();
    expect(input.getAttribute("aria-invalid")).toBeNull();
    expect(input.getAttribute("aria-describedby")).toBe(`${input.id}-hint`);
    type(input, "a");
    expect(hint()).toBeTruthy();
    leave(input);
    expect(hint()).toBeNull();
    expect(shown(container)).toBe("Enter an email address.");
  });

  test("the caller's onBlur and onInput still run", () => {
    const onBlur = vi.fn();
    const onInput = vi.fn();
    const { input } = mount({ onBlur, onInput });
    type(input, "a");
    leave(input);
    expect(onInput).toHaveBeenCalledOnce();
    expect(onBlur).toHaveBeenCalledOnce();
  });
});
