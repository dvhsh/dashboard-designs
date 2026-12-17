/**
 * @file global-setup.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Runs once before the integration project. Nothing to start here; a database variant replaces this file.
 * @whererun [SERVER]
 */

/** Start shared services for the run; return a teardown. */
const setup = async (): Promise<() => Promise<void>> => async () => {};

export default setup;
