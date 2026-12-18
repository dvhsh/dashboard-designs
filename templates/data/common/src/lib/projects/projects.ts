/**
 * @file projects.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The projects sample: list and create projects in the caller's active workspace, through scopedRepo.
 * @whererun [SERVER]
 */

import type { Actor } from "@/lib/auth/actor";
import type { Auth } from "@/lib/auth/auth";
import { type Project, projects } from "@/lib/db/collections/projects";
import { scopedRepo } from "@/lib/db/scoped";
import type { Db } from "@/lib/db/types";
import { AppError } from "@/lib/errors";
import { reportError } from "@/lib/observability/report-error";
import { emit } from "@/lib/webhooks/emit";
import { requireMember } from "@/lib/workspaces/membership";

type Deps = { auth: Auth; db: Db; now?: () => Date };

/**
 * The active workspace's projects, newest first.
 * @param actor The caller.
 * @param deps Auth and database.
 */
export const listProjects = async (actor: Actor, { auth, db }: Deps): Promise<Project[]> => {
  const { orgId } = await requireMember(actor, { auth });
  const page = await scopedRepo(db, projects, orgId).findMany({ limit: 200, order: "desc" });
  return page.items.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
};

/**
 * Creates a project in the active workspace.
 * @param actor The caller.
 * @param name 1 to 80 characters.
 * @param deps Auth, database and clock.
 */
export const createProject = async (
  actor: Actor,
  name: string,
  { auth, db, now = () => new Date() }: Deps,
): Promise<Project> => {
  const { orgId } = await requireMember(actor, { auth });
  const clean = name.trim();
  if (!clean || clean.length > 80)
    throw new AppError("VALIDATION", "workspaces.errors.projectName");
  const project = await scopedRepo(db, projects, orgId).insert({
    name: clean,
    createdBy: actor.kind === "user" ? actor.id : "",
    createdAt: now().toISOString(),
  });
  // Telling other systems is a side effect: it must never fail the project it follows.
  await emit(orgId, "project.created", { id: project.id, name: project.name }, { db, now }).catch(
    (error: unknown) => reportError("error", error, { area: "webhooks", step: "emit", orgId }),
  );
  return project;
};
