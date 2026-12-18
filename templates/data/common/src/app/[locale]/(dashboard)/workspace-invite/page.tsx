/**
 * @file page.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description A workspace invitation from its emailed link: accept it as the account it was sent to.
 * @whererun [SERVER]
 */

import { useTranslations } from "next-intl";
import { Card } from "@/components/shared/card";
import { InviteFromLink } from "@/components/workspaces/invite-from-link";
import { titled } from "@/i18n/metadata";
import { Messages } from "@/i18n/provider";

export const generateMetadata = titled("workspaces.inviteTitle");

/** The page; the invitation id is in `?id=`. */
const WorkspaceInvitePage = ({ searchParams }: { searchParams: Promise<{ id?: string }> }) => {
  const t = useTranslations("workspaces");
  return (
    <Messages ns={["workspaces"]}>
      <main id="main" className="mx-auto flex max-w-xl flex-col gap-5 p-5">
        <h1 className="text-xl font-semibold">{t("inviteTitle")}</h1>
        <Card>
          <InviteFromLink searchParams={searchParams} />
        </Card>
      </main>
    </Messages>
  );
};

export default WorkspaceInvitePage;
