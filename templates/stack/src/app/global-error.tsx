/**
 * @file global-error.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Last-resort error page when the root layout itself fails. Reports the crash once.
 * @whererun [CLIENT]
 */
"use client";

import "./globals.css";
import { useEffect } from "react";
import { sendClientError } from "@/lib/observability/client";

/** Replaces the root layout, so it renders its own html and body and loads the styles itself. */
const GlobalError = ({ error }: Readonly<{ error: Error & { digest?: string } }>) => {
  useEffect(() => {
    void sendClientError({
      message: error.message || error.name,
      digest: error.digest,
      pathname: location.pathname,
    });
  }, [error]);
  return (
    <html lang="en">
      <body>
        <main className="flex min-h-svh flex-col items-center justify-center gap-4 p-4 text-center">
          <title>Something went wrong</title>
          <h1 className="text-xl font-semibold">Something went wrong</h1>
          <p className="text-muted-fg max-w-sm">
            The app could not start. Reload the page; if it keeps failing, send us the reference.
          </p>
          {error.digest ? (
            <p className="text-sm">
              Reference: <code>{error.digest}</code>
            </p>
          ) : null}
          {/* A full reload: the client router may be the thing that broke. */}
          <a href="/" className="bg-accent text-accent-fg concentric px-4 py-2 text-sm font-medium">
            Reload
          </a>
        </main>
      </body>
    </html>
  );
};

export default GlobalError;
