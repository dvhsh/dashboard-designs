/**
 * @file page.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Security: change password, signed-in devices, API keys.
 * @whererun [SERVER]
 */

import type { Metadata } from "next";
import { headers } from "next/headers";
import { Suspense } from "react";
import { KeyPanel } from "@/components/settings/key-panel";
import { PasswordForm } from "@/components/settings/password-form";
import { SessionList } from "@/components/settings/session-list";
import { Card } from "@/components/shared/card";
import { CardSkeleton } from "@/components/shared/card-skeleton";
import { getAuth } from "@/lib/auth/auth";
import { listKeys, listSessions } from "@/lib/auth/forms";
import { heldPermissions } from "@/lib/auth/permissions";
import { requirePageUser } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Security" };

/** The request-time part: sessions and keys. */
const SecurityBody = async () => {
  const actor = await requirePageUser("/settings/security");
  const deps = { auth: await getAuth(), headers: await headers() };
  const [sessions, keys] = await Promise.all([listSessions(deps), listKeys(deps)]);
  return (
    <>
      <Card>
        <h2 className="font-semibold">Password</h2>
        <PasswordForm />
      </Card>
      <Card>
        <h2 className="font-semibold">Devices</h2>
        <SessionList sessions={sessions} />
      </Card>
      <Card>
        <h2 className="font-semibold">API keys</h2>
        <KeyPanel keys={keys} permissions={heldPermissions(actor)} />
      </Card>
    </>
  );
};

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
