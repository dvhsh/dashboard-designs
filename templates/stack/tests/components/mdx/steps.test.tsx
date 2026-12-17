/**
 * @file steps.test.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Steps: an ordered list whose items say Step N of M.
 * @whererun [SERVER]
 */
import { afterEach, describe, expect, test } from "vitest";
import { Steps } from "@/components/mdx/steps";
import { render } from "../../_helpers/render";

afterEach(() => {
  document.body.innerHTML = "";
});

describe("Steps", () => {
  test("numbers each step out of the total", () => {
    render(
      <Steps>
        <p>Install</p>
        <p>Configure</p>
        <p>Run</p>
      </Steps>,
    );
    const items = [...document.querySelectorAll("ol > li")];
    expect(items.map((li) => li.textContent?.slice(0, 11))).toEqual([
      "Step 1 of 3",
      "Step 2 of 3",
      "Step 3 of 3",
    ]);
  });
});
