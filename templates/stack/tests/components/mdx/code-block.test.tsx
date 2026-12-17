/**
 * @file code-block.test.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Code blocks: copy writes the code, a refused clipboard announces instead of throwing, no label without a language, and the block scrolls by keyboard.
 * @whererun [SERVER]
 */
import { afterEach, describe, expect, test, vi } from "vitest";
import { CodeBlock } from "@/components/mdx/code-block";
import * as feedback from "@/lib/feedback/announce";
import { act, render, stubMedia } from "../../_helpers/render";

afterEach(() => {
  document.body.innerHTML = "";
  vi.restoreAllMocks();
});

const setClipboard = (writeText: (text: string) => Promise<void>) =>
  Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });

const copy = () => {
  const button = document.querySelector<HTMLButtonElement>("button");
  if (!button) throw new Error("no copy button");
  return button;
};

describe("CodeBlock", () => {
  test("copies the code and says Copied", async () => {
    stubMedia();
    const writeText = vi.fn(async () => {});
    setClipboard(writeText);
    render(
      <CodeBlock data-language="ts">
        <code>const a = 1;</code>
      </CodeBlock>,
    );
    await act(async () => copy().click());
    expect(writeText).toHaveBeenCalledWith("const a = 1;");
    expect(copy().getAttribute("aria-label")).toBe("Copied");
  });

  test("a refused clipboard announces and keeps Copy", async () => {
    stubMedia();
    const spy = vi.spyOn(feedback, "announce").mockReturnValue(() => {});
    setClipboard(async () => {
      throw new Error("denied");
    });
    render(
      <CodeBlock>
        <code>x</code>
      </CodeBlock>,
    );
    await act(async () => copy().click());
    expect(spy).toHaveBeenCalledWith("Copy failed");
    expect(copy().getAttribute("aria-label")).toBe("Copy code");
  });

  test("the label comes from Shiki's language class; the text fallback has none", () => {
    stubMedia();
    render(
      <>
        <CodeBlock tabIndex={0}>
          <code className="language-ts">x</code>
        </CodeBlock>
        <CodeBlock>
          <code className="language-text">y</code>
        </CodeBlock>
      </>,
    );
    expect([...document.querySelectorAll("[data-code-label]")].map((l) => l.textContent)).toEqual([
      "ts",
    ]);
    expect(document.querySelector("pre")?.hasAttribute("tabindex")).toBe(false);
  });

  test("no language, no label; the scroll region is focusable and named", () => {
    stubMedia();
    render(
      <CodeBlock>
        <code>x</code>
      </CodeBlock>,
    );
    expect(document.querySelector("[data-code-label]")).toBeNull();
    const region = document.querySelector("pre")?.parentElement;
    expect(region?.tabIndex).toBe(0);
    expect(region?.getAttribute("aria-label")).toBe("Code");
  });
});
