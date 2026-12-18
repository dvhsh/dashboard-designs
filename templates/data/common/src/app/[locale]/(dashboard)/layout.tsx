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
import { AccountMenu } from "@/components/workspaces/account-menu";
import { WorkspaceSwitcher } from "@/components/workspaces/workspace-switcher";
import { Messages } from "@/i18n/provider";
import { env } from "@/lib/env";
import { legalConfig } from "@/lib/legal/config";

/** Wraps dashboard pages in the shell. */
const DashboardLayout = ({ children }: { children: ReactNode }) => (
  <AppShell
    account={
      <Messages ns={["me"]}>
        <AccountMenu />
      </Messages>
    }
    status={
      <Messages ns={["notifications", "workspaces"]}>
        <div className="flex items-center gap-3">
          <WorkspaceSwitcher />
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
