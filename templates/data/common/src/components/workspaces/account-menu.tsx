/**
 * @file account-menu.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Who is signed in, shown in the app shell (sidebar and phone drawer footers): the avatar or an initial, the name and email, a link to settings and Sign out.
 * @whererun [CLIENT]
 */

"use client";

import { useTranslations } from "next-intl";
import { signOutAction } from "@/app/[locale]/(dashboard)/settings/actions";
import { Img } from "@/components/shared/img";
import { PendingButton } from "@/components/shared/pending-button";
import { useSignOut } from "@/components/shared/use-sign-out";
import { useShellData } from "@/components/workspaces/use-shell-data";
import { Link } from "@/i18n/navigation";

/** The signed-in person; a placeholder of the same height while loading, nothing when signed out. */
export const AccountMenu = () => {
  const t = useTranslations("me");
  const signOut = useSignOut(signOutAction);
  const data = useShellData();
  if (data === null) return null;
  if (!data) return <div aria-hidden="true" className="h-6" />;
  const { name, email, image } = data.me;
  return (
    <div className="flex items-center gap-2">
      <Link
        href="/settings"
        aria-label={t("label", { name })}
        className="concentric flex min-w-0 flex-1 items-center gap-2 py-1"
      >
        {image ? (
          // Private and per person: served as is, never through the image optimizer.
          <Img
            unoptimized
            src={image}
            alt=""
            width={32}
            height={32}
            className="size-5 shrink-0 rounded-full object-cover"
          />
        ) : (
          <span
            aria-hidden="true"
            className="bg-secondary grid size-5 shrink-0 place-items-center rounded-full text-sm font-medium"
          >
            {(name || email).slice(0, 1).toUpperCase()}
          </span>
        )}
        <span className="flex min-w-0 flex-col leading-tight">
          <span className="truncate text-sm font-medium">{name}</span>
          <span className="text-muted-fg truncate text-xs">{email}</span>
        </span>
      </Link>
      <PendingButton
        className="concentric text-muted-fg shrink-0 px-2 py-1 text-xs"
        pendingLabel={t("signingOut")}
        action={signOut}
      >
        {t("signOut")}
      </PendingButton>
    </div>
  );
};
