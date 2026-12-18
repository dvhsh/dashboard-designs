/**
 * @file two-factor-setup.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description TOTP setup in three steps: password, scan and confirm a code, save the backup codes.\n * Used on /setup-2fa and in Security.
 * @whererun [CLIENT]
 */
"use client";

import { useTranslations } from "next-intl";
import { useActionState } from "react";
import { confirmTotpAction, enableTotpAction } from "@/app/[locale]/(dashboard)/settings/actions";
import { BackupCodes } from "@/components/settings/backup-codes";
import { TotpQr } from "@/components/settings/totp-qr";
import { Field } from "@/components/shared/field";
import { FormError } from "@/components/shared/form-error";
import { SubmitButton } from "@/components/shared/submit-button";
import { Link } from "@/i18n/navigation";

/**
 * The setup flow. TOTP is on only after step 2 succeeds.
 * @param props `next`: where "Done" goes after the backup codes.
 */
export const TwoFactorSetup = ({ next }: { next: string }) => {
  const t = useTranslations("settings");
  const [started, start] = useActionState(enableTotpAction, {});
  const [confirmed, confirm] = useActionState(confirmTotpAction, {});
  if (confirmed.ok)
    return (
      <div className="flex flex-col gap-3">
        <p>{t("twoFactor.on")}</p>
        <BackupCodes codes={started.backupCodes ?? []} />
        <Link href={next} className="text-sm font-medium">
          {t("twoFactor.done")}
        </Link>
      </div>
    );
  if (started.ok && started.totpURI) {
    const secret = new URL(started.totpURI).searchParams.get("secret") ?? "";
    return (
      <form action={confirm} className="flex flex-col gap-3" noValidate>
        <p className="text-sm">{t("twoFactor.scan")}</p>
        <TotpQr uri={started.totpURI} />
        <code className="text-sm break-all">{secret}</code>
        <Field
          name="code"
          label={t("twoFactor.code")}
          inputMode="numeric"
          autoComplete="one-time-code"
          required
          error={confirmed.fields?.code}
        />
        <FormError message={confirmed.error} />
        <SubmitButton pendingLabel={t("twoFactor.checking")}>{t("twoFactor.turnOn")}</SubmitButton>
      </form>
    );
  }
  return (
    <form action={start} className="flex flex-col gap-3" noValidate>
      <Field
        name="password"
        label={t("password.label")}
        type="password"
        autoComplete="current-password"
        required
        error={started.fields?.password}
      />
      <FormError message={started.error} />
      <SubmitButton pendingLabel={t("twoFactor.starting")}>{t("twoFactor.setUp")}</SubmitButton>
    </form>
  );
};
