/**
 * @file page.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Settings for the active workspace: name, members, invitations.
 * @whererun [SERVER]
 */

import { useTranslations } from "next-intl";
import { Suspense } from "react";
import { CardSkeleton } from "@/components/shared/card-skeleton";
import { WorkspaceBody } from "@/components/workspaces/workspace-body";
import { titled } from "@/i18n/metadata";
import { Messages } from "@/i18n/provider";

export const generateMetadata = titled("workspaces.title");

/** The page. */
const WorkspaceSettingsPage = () => {
  const t = useTranslations("workspaces");
  return (
    <Messages ns={["workspaces"]}>
      <main id="main" className="mx-auto flex max-w-3xl flex-col gap-5 p-5">
        <h1 className="text-xl font-semibold">{t("title")}</h1>
        <Suspense fallback={<CardSkeleton />}>
          <WorkspaceBody />
        </Suspense>
      </main>
    </Messages>
  );
};

export default WorkspaceSettingsPage;
