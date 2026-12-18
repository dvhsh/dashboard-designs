/**
 * @file avatar-form.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The profile picture: the current one (or a placeholder), an upload field for a new one, and Save.
 * @whererun [CLIENT]
 */

"use client";

import { useTranslations } from "next-intl";
import { useActionState, useEffect } from "react";
import { setAvatarAction } from "@/app/[locale]/(dashboard)/settings/actions";
import { startUploadAction } from "@/app/[locale]/(dashboard)/upload-actions";
import { FormError } from "@/components/shared/form-error";
import { Img } from "@/components/shared/img";
import { SubmitButton } from "@/components/shared/submit-button";
import { UploadField } from "@/components/shared/upload-field";
import { announce } from "@/lib/feedback/announce";

/** The avatar picture and its form. `image` is the current URL, if any. */
export const AvatarForm = ({ image }: { image: string | null }) => {
  const t = useTranslations("settings.avatar");
  const [state, submit] = useActionState(setAvatarAction, {});
  useEffect(() => {
    if (state.ok) announce(t("saved"));
  }, [state, t]);
  return (
    <form action={submit} className="flex flex-col gap-3" noValidate>
      {image ? (
        // Private and per person: served as is, never through the image optimizer.
        <Img
          unoptimized
          src={image}
          alt={t("current")}
          width={72}
          height={72}
          className="concentric size-7 object-cover"
        />
      ) : (
        <p className="text-muted-fg text-sm">{t("none")}</p>
      )}
      <UploadField
        name="avatar"
        label={t("label")}
        hint={t("hint")}
        kind="avatar"
        start={startUploadAction}
        attempt={state}
        error={state.fields?.avatar}
      />
      <FormError message={state.error} />
      <SubmitButton pendingLabel={t("saving")}>{t("save")}</SubmitButton>
    </form>
  );
};
