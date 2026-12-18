/**
 * @file page.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The projects sample: data that belongs to the active workspace.
 * @whererun [SERVER]
 */

import { useTranslations } from "next-intl";
import { Suspense } from "react";
import { CardSkeleton } from "@/components/shared/card-skeleton";
import { ProjectsBody } from "@/components/workspaces/projects-body";
import { titled } from "@/i18n/metadata";
import { Messages } from "@/i18n/provider";

export const generateMetadata = titled("workspaces.projectsTitle");

/** The page. */
const ProjectsPage = () => {
  const t = useTranslations("workspaces");
  return (
    <Messages ns={["workspaces"]}>
      <main id="main" className="mx-auto flex max-w-3xl flex-col gap-5 p-5">
        <h1 className="text-xl font-semibold">{t("projectsTitle")}</h1>
        <Suspense fallback={<CardSkeleton />}>
          <ProjectsBody />
        </Suspense>
      </main>
    </Messages>
  );
};

export default ProjectsPage;
