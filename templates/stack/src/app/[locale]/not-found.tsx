/**
 * @file not-found.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description 404: says what happened and offers the way back.
 * @whererun [SERVER]
 */

import type { Metadata } from "next";
import { Link } from "@/i18n/navigation";

export const metadata: Metadata = { title: "Page not found" };

/** Shown for unknown routes and notFound() calls. */
const NotFound = () => (
  <main
    id="main"
    className="flex min-h-svh flex-col items-center justify-center gap-4 p-4 text-center"
  >
    <p className="text-muted-fg text-sm">404</p>
    <h1 className="text-xl font-semibold">Page not found</h1>
    <p className="text-muted-fg max-w-sm">
      The link may be old, or the page was moved. Check the address, or start from the overview.
    </p>
    <Link
      href="/overview"
      className="bg-accent text-accent-fg concentric px-4 py-2 text-sm font-medium"
    >
      Go to overview
    </Link>
  </main>
);

export default NotFound;
