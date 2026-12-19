/**
 * @file server.test.ts
 * @author David Heffler (@dvhsh)
 * @created 2026-12-16
 * @description Tests the "use server" export rule and the cache scope rule.
 * @whererun [SERVER]
 */

import { describe, expect, test } from "vitest";
import {
  checkCacheScope,
  checkUseServerExports,
} from "../../templates/stack/tests/architecture/rules/server";
import { project } from "../_helpers/project";

const actions = (body: string) =>
  checkUseServerExports(
    project({ "src/app/users/actions.ts": `"use server";\n${body}` }),
  );

describe("checkUseServerExports", () => {
  test("use server async exports pass", () => {
    expect(
      actions(
        "export async function invite() {}\nexport const remove = async () => {};",
      ),
    ).toEqual([]);
  });

  test("use server type export fails", () => {
    expect(actions("export type Input = { a: string };")[0]?.rule).toBe(
      "use-server-exports",
    );
    expect(actions("export interface Input { a: string }")).toHaveLength(1);
  });

  test("use server non-async const fails", () => {
    expect(actions("export const LIMIT = 10;")[0]?.message).toMatch(/LIMIT/);
    expect(actions('export { x } from "./x";')).toHaveLength(1);
  });

  test("wrapped actions and local async re-exports pass", () => {
    expect(
      actions(
        "export const save = action(schema, async (input) => input);\nasync function a() {}\nconst b = async () => {};\nexport { a, b };",
      ),
    ).toEqual([]);
    expect(actions("const c = 1;\nexport { c };")).toHaveLength(1);
  });

  test("wrapped actions with async on a later line pass", () => {
    expect(
      actions(
        'export const save = defineAction(\n  { permission: "x", revalidate: () => ["/a"] },\n  async (input) => input,\n);',
      ),
    ).toEqual([]);
    expect(
      actions(
        "export const run = defineAction(\n  { p: 1 },\n  (ctx, id: string): Promise<Result> =>\n    send(id),\n);",
      ),
    ).toEqual([]);
    expect(
      actions("export const LIMITS = wrap(\n  { a: 1 },\n);"),
    ).toHaveLength(1);
  });

  test("files without the directive are ignored", () => {
    expect(
      checkUseServerExports(project({ "src/lib/x.ts": "export const A = 1;" })),
    ).toEqual([]);
  });
});

describe("checkCacheScope", () => {
  test("scoped cached function passes", () => {
    expect(
      checkCacheScope(
        project({
          "src/lib/users.ts": `export async function listUsers(scope: CacheScope, page: number) {\n  "use cache";\n  return page;\n}`,
        }),
      ),
    ).toEqual([]);
  });

  test("unscoped cached function fails", () => {
    const [v] = checkCacheScope(
      project({
        "src/lib/users.ts": `export async function listUsers(page: number) {\n  "use cache";\n  return page;\n}`,
      }),
    );
    expect(v?.rule).toBe("cache-scope");
    expect(v?.message).toMatch(/listUsers/);
  });

  test("cache in an auth path fails", () => {
    expect(
      checkCacheScope(
        project({
          "src/lib/auth/session.ts": `export async function s(scope: CacheScope) {\n  "use cache";\n}`,
        }),
      )[0]?.message,
    ).toMatch(/never cache/);
  });

  test("cache in a secrets path fails", () => {
    expect(
      checkCacheScope(
        project({
          "src/lib/secrets/vault.ts": `export const read = async (scope: CacheScope) => {\n  "use cache";\n  return 1;\n};`,
        }),
      ).map((v) => v.rule),
    ).toEqual(["cache-scope"]);
  });
});
