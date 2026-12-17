/**
 * @file mdx-link.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Links in help pages: app paths through next/link, hash and mailto links as plain anchors, other sites with noreferrer in the same tab.
 * @whererun [SHARED]
 */

import type { Route } from "next";
import Link from "next/link";
import type { ComponentProps } from "react";

/**
 * Replaces MDX's `a`.
 * @param props `a` props; `href` decides the kind of link.
 */
export const MdxLink = ({ href = "", children, ...rest }: ComponentProps<"a">) => {
  const className = "text-accent underline underline-offset-2";
  if (href.startsWith("/") && !href.startsWith("//"))
    return (
      <Link {...rest} href={href as Route} className={className}>
        {children}
      </Link>
    );
  const external = /^https?:\/\//.test(href) || href.startsWith("//");
  return (
    <a {...rest} href={href} rel={external ? "noreferrer" : undefined} className={className}>
      {children}
    </a>
  );
};
