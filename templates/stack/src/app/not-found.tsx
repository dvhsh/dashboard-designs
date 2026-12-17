/**
 * @file not-found.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description 404 page. The design stage gives it a look.
 * @whererun [SERVER]
 */

import Link from "next/link";

/** Shown for unknown routes and notFound() calls. */
export default function NotFound() {
  return (
    <main>
      <h1>Page not found</h1>
      <Link href="/">Go home</Link>
    </main>
  );
}
