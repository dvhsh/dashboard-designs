/**
 * @file projects-body.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The request-time part of /projects: the active workspace's projects, read through scopedRepo.
 * @whererun [SERVER]
 */

import { getTranslations } from "next-intl/server";
import { Card } from "@/components/shared/card";
import { EmptyMessage } from "@/components/shared/empty-message";
import { ProjectForm } from "@/components/workspaces/project-form";
import { Link } from "@/i18n/navigation";
import { getAuth } from "@/lib/auth/auth";
import { requirePageUser } from "@/lib/auth/session";
import { getDb } from "@/lib/db";
import { listProjects } from "@/lib/projects/projects";

/** The body. */
export const ProjectsBody = async () => {
  const actor = await requirePageUser("/projects");
  const t = await getTranslations("workspaces");
  const list = await listProjects(actor, { auth: await getAuth(), db: await getDb() }).catch(
    () => null, // no active workspace, or not a member: show "choose a workspace"
  );
  if (!list)
    return (
      <Card>
        <p className="text-sm">{t("errors.noWorkspace")}</p>
      </Card>
    );
  return (
    <>
      <Card>
        {list.length === 0 ? (
          <EmptyMessage title={t("noProjects")} />
        ) : (
          <ul className="flex flex-col gap-1 text-sm">
            {list.map((p) => (
              <li key={p.id}>{p.name}</li>
            ))}
          </ul>
        )}
        <ProjectForm />
      </Card>
      <p className="text-sm">
        <Link href="/settings/workspace">{t("settingsLink")}</Link>
        {" · "}
        <Link href="/settings/webhooks">{t("webhooksLink")}</Link>
      </p>
    </>
  );
};
