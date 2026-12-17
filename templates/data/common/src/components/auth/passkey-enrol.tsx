/**
 * @file passkey-enrol.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Register a passkey with a one-time enrol token: after password-less sign-up, and
 * from a recovery link.
 * @whererun [CLIENT]
 */
"use client";

import type { Route } from "next";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { FormError } from "@/components/shared/form-error";
import { PendingButton } from "@/components/shared/pending-button";
import { addPasskey } from "@/lib/auth/client";

/**
 * One button: the browser asks for the passkey, then the page moves on. A button, not an
 * automatic prompt, because Safari only creates a passkey after a tap.
 * @param props The enrol token, whether to sign in after, and where to go.
 */
export const PasskeyEnrol = ({
  token,
  signIn,
  next,
}: {
  token: string;
  signIn: boolean;
  next: string;
}) => {
  const router = useRouter();
  const [error, setError] = useState<string>();

  const start = async () => {
    const { error: failed } = await addPasskey({ context: token, signIn });
    if (failed) setError(failed);
    else router.push(next as Route);
  };

  return (
    <div className="flex flex-col gap-3">
      <p>Your device saves a passkey for this account. You sign in with it from now on.</p>
      <PendingButton
        action={start}
        pendingLabel="Waiting for passkey"
        className="bg-accent text-accent-fg concentric px-4 py-2 text-sm font-medium"
      >
        Create your passkey
      </PendingButton>
      <FormError message={error} />
    </div>
  );
};
