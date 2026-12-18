/**
 * @file file-input.test.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The file input submits the files it kept, refuses ones too big or of the wrong type, lists a file once, and works as a plain file input before hydration.
 * @whererun [CLIENT]
 */

import { NextIntlClientProvider } from "next-intl";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, beforeAll, describe, expect, test, vi } from "vitest";
import { FileInput } from "@/components/shared/inputs/file-input";
import { ENGLISH } from "@/i18n/english";
import { fakeFile, pick, stubFiles } from "../../../_helpers/files";
import { act, render } from "../../../_helpers/render";

beforeAll(stubFiles);

const mount = (ui: React.ReactNode) => {
  const r = render(<form>{ui}</form>);
  const form = r.container.querySelector("form") as HTMLFormElement;
  // React Aria's own picker input: the one without our name.
  const picker = r.container.querySelector('input[type="file"]:not([name])') as HTMLInputElement;
  // jsdom's FormData cannot see files set from script, so read the named input the browser
  // would submit.
  const named = r.container.querySelector('input[name="files"]') as HTMLInputElement;
  const names = () => [...(named.files ?? [])].map((f) => f.name);
  return { ...r, form, picker, names };
};

afterEach(() => {
  document.body.innerHTML = "";
});

describe("FileInput", () => {
  test("submits every file it kept", () => {
    const { picker, names } = mount(<FileInput name="files" label="Files" multiple />);
    act(() => pick(picker, [fakeFile("a.txt", 10), fakeFile("b.txt", 10)]));
    expect(names()).toEqual(["a.txt", "b.txt"]);
  });

  test("refuses a file over maxBytes and keeps the rest", () => {
    const { picker, names, container } = mount(
      <FileInput name="files" label="Files" multiple maxBytes={1_000_000} />,
    );
    act(() => pick(picker, [fakeFile("big.txt", 2_000_000), fakeFile("ok.txt", 10)]));
    expect(names()).toEqual(["ok.txt"]);
    expect(container.textContent).toContain("big.txt is over");
  });

  test("refuses the wrong type", () => {
    const { picker, names, container } = mount(
      <FileInput name="files" label="Files" multiple accept="image/*" />,
    );
    act(() => pick(picker, [fakeFile("notes.txt", 10), fakeFile("cat.png", 10, "image/png")]));
    expect(names()).toEqual(["cat.png"]);
    expect(container.textContent).toContain("notes.txt is not a file type");
  });

  test("the same file picked twice is listed once", () => {
    const { picker, names } = mount(<FileInput name="files" label="Files" multiple />);
    act(() => pick(picker, [fakeFile("a.txt", 10)]));
    act(() => pick(picker, [fakeFile("a.txt", 10)]));
    expect(names()).toEqual(["a.txt"]);
  });

  test("removing a file drops it from the form", () => {
    const { picker, names, container } = mount(<FileInput name="files" label="Files" multiple />);
    act(() => pick(picker, [fakeFile("a.txt", 10), fakeFile("b.txt", 10)]));
    const remove = container.querySelector(
      'button[aria-label="Remove a.txt"]',
    ) as HTMLButtonElement;
    act(() => remove.click());
    expect(names()).toEqual(["b.txt"]);
  });

  test("before hydration it is a plain, visible file input", () => {
    const html = renderToString(
      <NextIntlClientProvider locale="en" messages={ENGLISH}>
        <FileInput name="files" label="Files" />
      </NextIntlClientProvider>,
    );
    const doc = new DOMParser().parseFromString(html, "text/html");
    const input = doc.querySelector('input[type="file"][name="files"]');
    expect(input).not.toBeNull();
    expect(input?.hasAttribute("hidden")).toBe(false);
  });

  test("a file picked before hydration is listed after it and kept when another is added", () => {
    const tree = (
      <NextIntlClientProvider locale="en" messages={ENGLISH}>
        <form>
          <FileInput name="files" label="Files" multiple />
        </form>
      </NextIntlClientProvider>
    );
    const container = document.createElement("div");
    container.innerHTML = renderToString(tree);
    document.body.append(container);
    const named = container.querySelector('input[name="files"]') as HTMLInputElement;
    named.files = [fakeFile("early.txt", 10)] as unknown as FileList;
    act(() => {
      hydrateRoot(container, tree);
    });
    expect(container.textContent).toContain("early.txt");
    const picker = container.querySelector('input[type="file"]:not([name])') as HTMLInputElement;
    act(() => pick(picker, [fakeFile("late.txt", 10)]));
    expect([...(named.files ?? [])].map((f) => f.name)).toEqual(["early.txt", "late.txt"]);
  });

  test("two refusals with the same text do not collide", () => {
    const errors = vi.spyOn(console, "error").mockImplementation(() => {});
    const { picker } = mount(<FileInput name="files" label="Files" multiple maxBytes={5} />);
    act(() => pick(picker, [fakeFile("a.txt", 10), new File([new Uint8Array(20)], "a.txt")]));
    expect(errors.mock.calls.flat().join(" ")).not.toContain("same key");
    errors.mockRestore();
  });

  test("submitFiles off: the files stay out of the form", () => {
    const { container } = render(
      <form>
        <FileInput name="files" label="Files" submitFiles={false} />
      </form>,
    );
    expect(container.querySelector('input[name="files"]')).toBeNull();
  });
});
