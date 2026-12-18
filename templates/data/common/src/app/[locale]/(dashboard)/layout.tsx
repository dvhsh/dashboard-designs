/**
 * @file layout.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Dashboard layout: every page in the group sits in the app shell (sidebar, phone menu,\n * skip link), behind the TOTP policy's gate.
 * @whererun [SERVER]
 */

import type { ReactNode } from "react";
import { TotpGate } from "@/components/auth/totp-gate";
import { AppShell } from "@/components/shared/app-shell";
import { NotificationBell } from "@/components/shared/notification-bell";
import { WorkspaceSwitcher } from "@/components/workspaces/workspace-switcher";
import { Messages } from "@/i18n/provider";

/** Wraps dashboard pages in the shell. */
const DashboardLayout = ({ children }: { children: ReactNode }) => (
  <AppShell
    status={
      <Messages ns={["notifications", "workspaces"]}>
        <div className="flex items-start gap-3">
          <WorkspaceSwitcher />
          <NotificationBell />
        </div>
      </Messages>
    }
  >
    <TotpGate>{children}</TotpGate>
  </AppShell>
);

export default DashboardLayout;
