/**
 * @file page.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The help index: every page in src/content/help/, in order, with its summary.
 * @whererun [SERVER]
 */

import type { Metadata, Route } from "next";
import Link from "next/link";
import { helpIndex } from "@/content/help/index";

export const metadata: Metadata = { title: "Help" };

/** Lists the help pages. */
const HelpPage = async () => {
  const pages = await helpIndex();
  return (
    <main id="main" className="mx-auto flex max-w-3xl flex-col gap-5 p-5">
      <h1 className="text-xl font-semibold">Help</h1>
      <ul className="flex flex-col gap-3">
        {pages.map((page) => (
          <li key={page.slug} className="flex flex-col gap-1">
            <Link
              href={`/help/${page.slug}` as Route}
              className="text-accent font-medium underline"
            >
              {page.title}
            </Link>
            <p className="text-muted-fg text-sm">{page.summary}</p>
          </li>
        ))}
      </ul>
    </main>
  );
};

export default HelpPage;
