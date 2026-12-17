/**
 * @file global-setup.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description One in-memory MongoDB replica set (transactions need one) for the whole integration run.
 * @whererun [SERVER]
 */

import { MongoMemoryReplSet } from "mongodb-memory-server";
import type { TestProject } from "vitest/node";

declare module "vitest" {
  export interface ProvidedContext {
    /** The shared server's URL, without a database name. */
    mongoUrl: string;
  }
}

/**
 * Start the server once and hand its URL to every test file; stop it after the run.
 * @param project The Vitest project being set up.
 */
const setup = async (project: TestProject): Promise<() => Promise<void>> => {
  const server = await MongoMemoryReplSet.create({
    replSet: { count: 1, storageEngine: "wiredTiger" },
  });
  project.provide("mongoUrl", server.getUri());
  return async () => {
    await server.stop();
  };
};

export default setup;
