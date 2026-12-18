/**
 * @file heading.test.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Help headings: ids from nested text, unique per page, with a matching anchor.
 * @whererun [SERVER]
 */
import { afterEach, describe, expect, test } from "vitest";
import { headingComponents } from "@/components/mdx/heading";
import { render } from "../../_helpers/render";

afterEach(() => {
  document.body.innerHTML = "";
});

describe("headingComponents", () => {
  test("id comes from nested text and the anchor points at it", () => {
    const { h2: H2 } = headingComponents((h) => `Link to ${h}`);
    render(
      <H2>
        Use <code>x</code>
      </H2>,
    );
    const heading = document.querySelector("h2");
    expect(heading?.id).toBe("use-x");
    expect(heading?.querySelector("a")?.getAttribute("href")).toBe("#use-x");
  });

  test("repeated headings on one page get unique ids", () => {
    const { h2: H2, h3: H3 } = headingComponents((h) => `Link to ${h}`);
    render(
      <>
        <H2>Setup</H2>
        <H3>Setup</H3>
      </>,
    );
    expect([...document.querySelectorAll("h2, h3")].map((h) => h.id)).toEqual(["setup", "setup-1"]);
  });
});
