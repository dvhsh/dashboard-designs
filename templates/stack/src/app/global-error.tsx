/**
 * @file global-error.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Last-resort error page when the root layout itself fails.
 * @whererun [CLIENT]
 */
"use client";

/** Replaces the root layout, so it renders its own html and body. */
export default function GlobalError({
  error,
}: Readonly<{ error: Error & { digest?: string } }>) {
  return (
    <html lang="en">
      <body>
        <h1>Something went wrong</h1>
        {error.digest ? <p>Reference: {error.digest}</p> : null}
        <a href="/">Reload</a>
      </body>
    </html>
  );
}
