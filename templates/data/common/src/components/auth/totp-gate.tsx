/**
 * @file totp-gate.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The dashboard's TOTP gate. With the policy at "admins" or "required", each page waits\n * for the session check; otherwise it renders straight through.
 * @whererun [SERVER]
 */

import { type ReactNode, Suspense } from "react";
import { TotpCheck } from "@/components/auth/totp-check";
import { RouteSkeleton } from "@/components/shared/route-skeleton";
import { SIGN_IN } from "@/constants/auth";

/** Wraps the dashboard's pages. */
export const TotpGate = ({ children }: { children: ReactNode }) =>
  SIGN_IN.totp === "admins" || SIGN_IN.totp === "required" ? (
    <Suspense fallback={<RouteSkeleton />}>
      <TotpCheck>{children}</TotpCheck>
    </Suspense>
  ) : (
    children
  );
