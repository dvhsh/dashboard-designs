/**
 * @file global-not-found.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description 404 for a request no route matches at all (next.config `globalNotFound`). It sits under no layout, so it draws its own html and stays plain. Paths inside a locale get [locale]/not-found.tsx.
 * @whererun [SERVER]
 */

import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = { title: "Not found" };

/** The bare global 404. */
const GlobalNotFound = () => (
  <html lang="en">
    <body>
      <main className="grid min-h-svh place-items-center p-6">
        {/* i18n-ignore: no locale exists above this page */}
        <p>Page not found.</p>
      </main>
    </body>
  </html>
);

export default GlobalNotFound;
