/**
 * @file heading.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description h2 and h3 for help pages: an id from the heading text, unique per page, and a visible # link to it. The page title is the h1, from meta.
 * @whererun [SHARED]
 */

import { Children, isValidElement, type ReactNode } from "react";
import { createSlugger } from "./slug";

/**
 * The plain text inside a React tree.
 * @param node Heading children, which may hold code or links.
 */
const textOf = (node: ReactNode): string =>
  Children.toArray(node)
    .map((child) => {
      if (typeof child === "string" || typeof child === "number") return String(child);
      if (isValidElement<{ children?: ReactNode }>(child)) return textOf(child.props.children);
      return "";
    })
    .join("");

const SIZE = { 2: "text-xl", 3: "text-lg" } as const;

/**
 * Heading components for one page render, sharing one slugger so repeated titles stay unique.
 * Pass the result to the MDX body as `components` each time the page renders.
 * @param anchorLabel Names a heading's `#` link for screen readers, in the page's locale.
 * @returns `h2` and `h3`.
 */
export const headingComponents = (anchorLabel: (heading: string) => string) => {
  const slug = createSlugger();
  const make = (level: 2 | 3) => {
    const Tag = `h${level}` as const;
    // biome-ignore lint/correctness/noComponentHookFactories: one slugger per page render is the point; no hooks inside
    const Heading = ({ children }: { children?: ReactNode }) => {
      const id = slug(textOf(children));
      return (
        <Tag id={id} className={`group mt-5 mb-2 font-semibold ${SIZE[level]}`}>
          {children}{" "}
          <a
            href={`#${id}`}
            className="text-muted-fg inline-flex min-w-5 items-center justify-center align-middle opacity-60 group-focus-within:opacity-100 group-hover:opacity-100 pointer-coarse:min-h-6 pointer-coarse:min-w-6"
            aria-label={anchorLabel(textOf(children))}
          >
            #
          </a>
        </Tag>
      );
    };
    return Heading;
  };
  return { h2: make(2), h3: make(3) };
};
