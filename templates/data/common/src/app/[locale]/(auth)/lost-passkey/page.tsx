/**
 * @file page.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Lost passkey: ask for an emailed link to add a new one. A 404 with passkeys off.
 * @whererun [SERVER]
 */

import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AuthCard } from "@/components/auth/auth-card";
import { LostPasskeyForm } from "@/components/auth/lost-passkey-form";
import { SIGN_IN } from "@/constants/auth";
import { Link } from "@/i18n/navigation";

export const metadata: Metadata = { title: "Lost passkey" };

/** The lost-passkey page. */
const LostPasskeyPage = () => {
  if (!SIGN_IN.passkey) notFound();
  return (
    <AuthCard title="Lost passkey">
      <p className="text-muted-fg text-sm">We email you a link to add a new passkey.</p>
      <LostPasskeyForm />
      <p className="text-muted-fg text-sm">
        Found it? <Link href="/sign-in">Sign in</Link>
      </p>
    </AuthCard>
  );
};

export default LostPasskeyPage;
