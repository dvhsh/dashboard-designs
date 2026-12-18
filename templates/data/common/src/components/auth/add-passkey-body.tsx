/**
 * @file add-passkey-body.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The token from an add-a-passkey link, handed to the enrol button.
 * @whererun [SERVER]
 */

import { getTranslations } from "next-intl/server";
import { PasskeyEnrol } from "@/components/auth/passkey-enrol";
import type { Search } from "@/components/auth/sign-in-body";
import { Link } from "@/i18n/navigation";

/**
 * The enrol button, or a way to ask again when the link is incomplete. A used or expired token
 * fails at the ceremony with the same advice.
 * @param props The page's search params.
 */
export const AddPasskeyBody = async ({ searchParams }: { searchParams: Promise<Search> }) => {
  const t = await getTranslations("auth");
  const { token } = await searchParams;
  if (typeof token === "string" && token)
    return <PasskeyEnrol token={token} signIn next="/overview" />;
  return <p>{t.rich("linkIncomplete", { link: (c) => <Link href="/lost-passkey">{c}</Link> })}</p>;
};
