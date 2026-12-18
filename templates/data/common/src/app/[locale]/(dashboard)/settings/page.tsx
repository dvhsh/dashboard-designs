/**
 * @file page.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Settings: name, theme and, for admins, invites. Links to Security.
 * @whererun [SERVER]
 */

import type { Metadata } from "next";
import { Suspense } from "react";
import { SettingsBody } from "@/components/settings/settings-body";
import { CardSkeleton } from "@/components/shared/card-skeleton";

export const metadata: Metadata = { title: "Settings" };

/** The settings page. */
const SettingsPage = () => (
  <main id="main" className="mx-auto flex max-w-3xl flex-col gap-5 p-5">
    <h1 className="text-xl font-semibold">Settings</h1>
    <Suspense fallback={<CardSkeleton />}>
      <SettingsBody />
    </Suspense>
  </main>
);

export default SettingsPage;
