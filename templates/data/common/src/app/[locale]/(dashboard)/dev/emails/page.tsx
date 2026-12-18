/**
 * @file page.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Dev-only preview of every email template. A 404 in production.
 *   i18n-ignore-file: dev-only email preview page; it renders the emails, which translate themselves.
 * @whererun [SERVER]
 */

import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { EmailPreviews } from "@/components/dev/email-previews";
import { CardSkeleton } from "@/components/shared/card-skeleton";

export const metadata: Metadata = { title: "Email previews" };

/** The email preview page. */
const EmailsPage = () => {
  if (process.env.NODE_ENV === "production") notFound();
  return (
    <main id="main" className="mx-auto flex max-w-3xl flex-col gap-5 p-5">
      <h1 className="text-xl font-semibold">Email previews</h1>
      <Suspense fallback={<CardSkeleton />}>
        <EmailPreviews />
      </Suspense>
    </main>
  );
};

export default EmailsPage;
