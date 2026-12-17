/**
 * @file global-error.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Last-resort error page when the root layout itself fails. Reports the crash once.
 * @whererun [CLIENT]
 */
"use client";

import { useEffect } from "react";
import { sendClientError } from "@/lib/observability/client";

/** Replaces the root layout, so it renders its own html and body. */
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
        <h1>Something went wrong</h1>
        {error.digest ? <p>Reference: {error.digest}</p> : null}
        <a href="/">Reload</a>
      </body>
    </html>
  );
};

export default GlobalError;
