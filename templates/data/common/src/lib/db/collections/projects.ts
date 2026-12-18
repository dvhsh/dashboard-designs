/**
 * @file projects.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The sample workspace collection: projects belong to one workspace and are reached only through scopedRepo.
 * @whererun [SERVER]
 */

import { defineOrgCollection } from "@/lib/db/types";

/** One project. */
export type Project = {
  id: string;
  orgId: string;
  name: string;
  createdBy: string;
  createdAt: string;
};

/** Projects, by workspace. */
export const projects = defineOrgCollection<Project>("projects");
