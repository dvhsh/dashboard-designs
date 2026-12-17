/**
 * @file mdx-link.test.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Help links: app paths use next/link, hash and mailto stay plain, other sites get noreferrer without a new tab.
 * @whererun [SERVER]
 */
import type { ReactNode } from "react";
import { afterEach, describe, expect, test, vi } from "vitest";
import { render } from "../../_helpers/render";

vi.mock("next/link", () => ({
  default: ({ children, ...props }: { href: string; children: ReactNode }) => (
    <a {...props} data-next-link="">
      {children}
    </a>
  ),
}));

const { MdxLink } = await import("@/components/mdx/mdx-link");

afterEach(() => {
  document.body.innerHTML = "";
});

const link = (href: string) => {
  render(<MdxLink href={href}>x</MdxLink>);
  const a = document.querySelector("a");
  if (!a) throw new Error("no link");
  return a;
};

describe("MdxLink", () => {
  test("an app path goes through next/link", () => {
    expect(link("/help").hasAttribute("data-next-link")).toBe(true);
  });

  test("an app path keeps its other attributes", () => {
    render(
      <MdxLink href="/help" title="Help index" aria-describedby="d">
        x
      </MdxLink>,
    );
    const a = document.querySelector("a");
    expect(a?.getAttribute("title")).toBe("Help index");
    expect(a?.getAttribute("aria-describedby")).toBe("d");
  });

  test("a hash link is a plain anchor", () => {
    const a = link("#setup");
    expect(a.hasAttribute("data-next-link")).toBe(false);
    expect(a.getAttribute("rel")).toBeNull();
  });

  test("another site gets noreferrer and stays in this tab", () => {
    const a = link("https://example.com");
    expect(a.getAttribute("rel")).toBe("noreferrer");
    expect(a.getAttribute("target")).toBeNull();
  });

  test("mailto is not treated as another site", () => {
    expect(link("mailto:help@example.com").getAttribute("rel")).toBeNull();
  });
});
