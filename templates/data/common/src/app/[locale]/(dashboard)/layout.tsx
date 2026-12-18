/**
 * @file layout.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Dashboard layout: every page in the group sits in the app shell (sidebar, phone menu,\n * skip link), behind the TOTP policy's gate.
 * @whererun [SERVER]
 */

import { type ReactNode, Suspense } from "react";
import { TotpGate } from "@/components/auth/totp-gate";
import { LegalCheck } from "@/components/legal/legal-check";
import { AppShell } from "@/components/shared/app-shell";
import { NotificationBell } from "@/components/shared/notification-bell";
import { RouteSkeleton } from "@/components/shared/route-skeleton";
import { WorkspaceSwitcher } from "@/components/workspaces/workspace-switcher";
import { Messages } from "@/i18n/provider";
import { env } from "@/lib/env";
import { legalConfig } from "@/lib/legal/config";

/** Wraps dashboard pages in the shell. */
const DashboardLayout = ({ children }: { children: ReactNode }) => (
  <AppShell
    status={
      <Messages ns={["notifications", "workspaces"]}>
        <div className="flex items-start gap-3">
          {/* Reads the session: inside Suspense so the page shell still prerenders. */}
          <Suspense fallback={null}>
            <WorkspaceSwitcher />
          </Suspense>
          <NotificationBell />
        </div>
      </Messages>
    }
  >
    <TotpGate>
      {legalConfig(env) ? (
        <Suspense fallback={<RouteSkeleton />}>
          <LegalCheck>{children}</LegalCheck>
        </Suspense>
      ) : (
        children
      )}
    </TotpGate>
  </AppShell>
);

export default DashboardLayout;
