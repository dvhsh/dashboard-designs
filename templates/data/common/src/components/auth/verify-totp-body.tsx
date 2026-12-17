/**
 * @file verify-totp-body.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The request-time part of /verify-2fa: reads ?next= for the code form.
 * @whererun [SERVER]
 */

import type { Search } from "@/components/auth/sign-in-body";
import { VerifyTotpForm } from "@/components/auth/verify-totp-form";
import { safeNext } from "@/utils/safe-next";

/** Reads `?next=` at request time. */
export const VerifyTotpBody = async ({ searchParams }: { searchParams: Promise<Search> }) => {
  const { next } = await searchParams;
  return <VerifyTotpForm next={safeNext(typeof next === "string" ? next : "/overview")} />;
};
