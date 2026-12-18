/**
 * @file passkey-sign-in.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description "Sign in with a passkey", and passkeys offered in the email field's autofill.
 * @whererun [CLIENT]
 */
"use client";

import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { FormError } from "@/components/shared/form-error";
import { PendingButton } from "@/components/shared/pending-button";
import { useRouter } from "@/i18n/navigation";
import { autofillReady, signInWithPasskey } from "@/lib/auth/client";

/**
 * The passkey button. On load it also starts the autofill request, so the browser lists saved
 * passkeys under any field with `autocomplete="username webauthn"`.
 * @param props Where to go after.
 */
export const PasskeySignIn = ({ next }: { next: string }) => {
  const t = useTranslations("auth");
  const router = useRouter();
  const [error, setError] = useState<string>();

  useEffect(() => {
    let live = true;
    void (async () => {
      if (!(await autofillReady())) return;
      const { error: failed } = await signInWithPasskey(true);
      // Autofill waits quietly; a cancel or a page change is not worth a message.
      if (live && !failed) router.push(next);
    })();
    return () => {
      live = false;
    };
  }, [next, router]);

  const start = async () => {
    const { error: failed } = await signInWithPasskey(false);
    if (failed) setError(failed);
    else router.push(next);
  };

  return (
    <div className="flex flex-col gap-2">
      <PendingButton
        action={start}
        pendingLabel={t("passkey.waiting")}
        className="concentric border px-4 py-2 text-sm font-medium"
      >
        {t("passkey.signIn")}
      </PendingButton>
      <FormError message={error} />
    </div>
  );
};
