/**
 * @file page.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Security: change password, signed-in devices, API keys.
 * @whererun [SERVER]
 */

import type { Metadata } from "next";
import { Suspense } from "react";
import { SecurityBody } from "@/components/settings/security-body";
import { CardSkeleton } from "@/components/shared/card-skeleton";

export const metadata: Metadata = { title: "Security" };

/** The security page. */
const SecurityPage = () => (
  <main id="main" className="mx-auto flex max-w-3xl flex-col gap-5 p-5">
    <h1 className="text-xl font-semibold">Security</h1>
    <Suspense fallback={<CardSkeleton />}>
      <SecurityBody />
    </Suspense>
  </main>
);

export default SecurityPage;
