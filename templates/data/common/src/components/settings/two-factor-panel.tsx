/**
 * @file two-factor-panel.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Security's Two-factor section: set it up, or regenerate backup codes and turn it off.
 * @whererun [CLIENT]
 */
"use client";

import { useTranslations } from "next-intl";
import {
  disableTotpAction,
  regenerateBackupCodesAction,
} from "@/app/[locale]/(dashboard)/settings/actions";
import { PasswordAction } from "@/components/settings/password-action";
import { TwoFactorSetup } from "@/components/settings/two-factor-setup";

/**
 * The Two-factor section.
 * @param props Whether TOTP is on, and whether the policy keeps it on (no "Turn off").
 */
export const TwoFactorPanel = ({ enabled, required }: { enabled: boolean; required: boolean }) => {
  const t = useTranslations("settings");
  if (!enabled) return <TwoFactorSetup next="/settings/security" />;
  return (
    <div className="flex flex-col gap-5">
      <p className="text-sm">{t("twoFactor.onDetail")}</p>
      <PasswordAction
        run={regenerateBackupCodesAction}
        label={t("twoFactor.newCodes")}
        pending={t("twoFactor.making")}
      />
      {required ? null : (
        <PasswordAction
          run={disableTotpAction}
          label={t("twoFactor.turnOff")}
          pending={t("twoFactor.turningOff")}
        />
      )}
    </div>
  );
};
