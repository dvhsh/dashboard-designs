/**
 * @file two-factor-setup.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description TOTP setup in three steps: password, scan and confirm a code, save the backup codes.\n * Used on /setup-2fa and in Security.
 * @whererun [CLIENT]
 */
"use client";

import type { Route } from "next";
import Link from "next/link";
import { useActionState } from "react";
import { confirmTotpAction, enableTotpAction } from "@/app/(dashboard)/settings/actions";
import { BackupCodes } from "@/components/settings/backup-codes";
import { TotpQr } from "@/components/settings/totp-qr";
import { Field } from "@/components/shared/field";
import { FormError } from "@/components/shared/form-error";
import { SubmitButton } from "@/components/shared/submit-button";

/**
 * The setup flow. TOTP is on only after step 2 succeeds.
 * @param props `next`: where "Done" goes after the backup codes.
 */
export const TwoFactorSetup = ({ next }: { next: string }) => {
  const [started, start] = useActionState(enableTotpAction, {});
  const [confirmed, confirm] = useActionState(confirmTotpAction, {});
  if (confirmed.ok)
    return (
      <div className="flex flex-col gap-3">
        <p>Two-factor is on.</p>
        <BackupCodes codes={started.backupCodes ?? []} />
        <Link href={next as Route} className="text-sm font-medium">
          Done
        </Link>
      </div>
    );
  if (started.ok && started.totpURI) {
    const secret = new URL(started.totpURI).searchParams.get("secret") ?? "";
    return (
      <form action={confirm} className="flex flex-col gap-3" noValidate>
        <p className="text-sm">Scan this with your authenticator app, or type the key in.</p>
        <TotpQr uri={started.totpURI} />
        <code className="text-sm break-all">{secret}</code>
        <Field
          name="code"
          label="Code from the app"
          inputMode="numeric"
          autoComplete="one-time-code"
          required
          error={confirmed.fields?.code}
        />
        <FormError message={confirmed.error} />
        <SubmitButton pendingLabel="Checking">Turn on</SubmitButton>
      </form>
    );
  }
  return (
    <form action={start} className="flex flex-col gap-3" noValidate>
      <Field
        name="password"
        label="Password"
        type="password"
        autoComplete="current-password"
        required
        error={started.fields?.password}
      />
      <FormError message={started.error} />
      <SubmitButton pendingLabel="Starting">Set up two-factor</SubmitButton>
    </form>
  );
};
