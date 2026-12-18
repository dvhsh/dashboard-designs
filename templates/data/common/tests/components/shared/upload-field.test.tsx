/**
 * @file upload-field.test.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Each picked file uploads at once; a finished one joins the form as its id, a failed one says why and offers Try again.
 * @whererun [CLIENT]
 */

import { afterEach, beforeAll, describe, expect, test, vi } from "vitest";
import { UploadField } from "@/components/shared/upload-field";
import type { UploadOutcome } from "@/lib/uploads/client";
import { fakeFile, pick, stubFiles } from "../../_helpers/files";
import { act, render } from "../../_helpers/render";

beforeAll(stubFiles);

afterEach(() => {
  document.body.innerHTML = "";
});

const mount = (
  upload: (
    file: File,
    onProgress: (f: number) => void,
    signal: AbortSignal,
  ) => Promise<UploadOutcome>,
) => {
  const r = render(
    <form>
      <UploadField name="avatar" label="Picture" kind="avatar" start={vi.fn()} upload={upload} />
    </form>,
  );
  const picker = r.container.querySelector('input[type="file"]:not([hidden])') as HTMLInputElement;
  const form = r.container.querySelector("form") as HTMLFormElement;
  return { ...r, picker, form };
};

const flush = () => act(() => new Promise((r) => setTimeout(r, 0)));

describe("UploadField", () => {
  test("a finished upload joins the form as its id, the file itself does not", async () => {
    const { picker, form } = mount(async () => ({ ok: true, id: "u1" }));
    act(() => pick(picker, [fakeFile("me.png", 10, "image/png")]));
    await flush();
    expect(new FormData(form).getAll("avatar")).toEqual(["u1"]);
  });

  test("a failure says why and Try again sends it again", async () => {
    const upload = vi
      .fn<(file: File) => Promise<UploadOutcome>>()
      .mockResolvedValueOnce({ ok: false, error: "errors.uploadMismatch" })
      .mockResolvedValueOnce({ ok: true, id: "u2" });
    const { picker, form, container } = mount(upload);
    act(() => pick(picker, [fakeFile("me.png", 10, "image/png")]));
    await flush();
    expect(container.textContent).toContain("do not match its type");
    const retry = [...container.querySelectorAll("button")].find(
      (b) => b.textContent === "Try again",
    );
    act(() => retry?.click());
    await flush();
    expect(new FormData(form).getAll("avatar")).toEqual(["u2"]);
  });

  test("removing a file cancels its upload", async () => {
    let signal: AbortSignal | undefined;
    const { picker, container } = mount((_f, _p, s) => {
      signal = s;
      return new Promise(() => {});
    });
    act(() => pick(picker, [fakeFile("me.png", 10, "image/png")]));
    const remove = container.querySelector(
      'button[aria-label="Remove me.png"]',
    ) as HTMLButtonElement;
    act(() => remove.click());
    expect(signal?.aborted).toBe(true);
  });

  test("Try again while an attempt runs starts no second one", async () => {
    const upload = vi
      .fn<(file: File) => Promise<UploadOutcome>>()
      .mockResolvedValueOnce({ ok: false, error: "errors.uploadMismatch" })
      .mockReturnValue(new Promise(() => {}));
    const { picker, container } = mount(upload);
    act(() => pick(picker, [fakeFile("me.png", 10, "image/png")]));
    await flush();
    const retry = [...container.querySelectorAll("button")].find(
      (b) => b.textContent === "Try again",
    );
    act(() => {
      retry?.click();
      retry?.click();
    });
    await flush();
    expect(upload).toHaveBeenCalledTimes(2);
  });
});
