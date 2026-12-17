/**
 * @file routes.test.ts
 * @author David Heffler (@dvhsh)
 * @created 2026-12-16
 * @description Tests metadata, loading files, error boundary inventory and UI primitives.
 * @whererun [SERVER]
 */

import path from "node:path";
import { describe, expect, test } from "vitest";
import {
  checkBoundaryInventory,
  checkLoadingFiles,
  checkMetadata,
  checkUiPrimitives,
} from "../../templates/stack/tests/architecture/rules/routes";
import { project } from "../_helpers/project";

const page = (title: string) =>
  `export const metadata = { title: "${title}" };\nexport default function Page() { return null; }`;
const loading = `import { RouteSkeleton } from "@/components/shared/route-skeleton";\nexport default function Loading() { return <RouteSkeleton />; }`;

describe("route rules", () => {
  test("good routes pass", () => {
    const root = project({
      "src/app/page.tsx": page("Home"),
      "src/app/loading.tsx": loading,
      "src/app/users/page.tsx": page("Users"),
      "src/app/users/[id]/page.tsx": `export async function generateMetadata() { return {}; }\nexport default function P() { return null; }`,
      "src/app/not-found.tsx": "",
      "src/app/global-error.tsx": "",
    });
    expect(checkMetadata(root)).toEqual([]);
    expect(checkLoadingFiles(root)).toEqual([]);
    expect(
      checkBoundaryInventory(root, [
        "src/app/global-error.tsx",
        "src/app/not-found.tsx",
      ]),
    ).toEqual([]);
  });

  test("arrow generateMetadata counts as metadata", () => {
    expect(
      checkMetadata(
        project({
          "src/app/[id]/page.tsx": `export const generateMetadata = async ({ params }: Props): Promise<Metadata> => ({});\nconst P = () => null;\nexport default P;`,
        }),
      ),
    ).toEqual([]);
  });

  test("raw button after an apostrophe in JSX text still fails", () => {
    expect(
      checkUiPrimitives(
        project({
          "src/components/users/row.tsx": `export const Row = () => (\n  <div>\n    <p>Don't refresh</p>\n    <button type="button" />\n  </div>\n);`,
        }),
      ),
    ).toHaveLength(1);
  });

  test("page without metadata fails", () => {
    expect(
      checkMetadata(
        project({
          "src/app/page.tsx": "export default function P() { return null; }",
        }),
      )[0]?.rule,
    ).toBe("metadata");
  });

  test("duplicate title fails", () => {
    const [v] = checkMetadata(
      project({
        "src/app/a/page.tsx": page("Users"),
        "src/app/b/page.tsx": page("Users"),
      }),
    );
    expect(v?.message).toMatch(/"Users"/);
  });

  test("route without loading fails", () => {
    expect(
      checkLoadingFiles(project({ "src/app/users/page.tsx": page("U") }))[0]
        ?.rule,
    ).toBe("loading-files");
  });

  test("loading without shared skeleton fails", () => {
    expect(
      checkLoadingFiles(
        project({
          "src/app/page.tsx": page("H"),
          "src/app/loading.tsx":
            "export default function L() { return <p>Loading</p>; }",
        }),
      )[0]?.message,
    ).toMatch(/Skeleton/);
  });

  test("default and relative skeleton imports pass", () => {
    expect(
      checkLoadingFiles(
        project({
          "src/app/page.tsx": page("H"),
          "src/app/loading.tsx": `import TableSkeleton from "../components/shared/table-skeleton";\nconst L = () => <TableSkeleton />;\nexport default L;`,
        }),
      ),
    ).toEqual([]);
  });

  test("openGraph title is not the page title", () => {
    const og = (t: string) =>
      `export const metadata = { openGraph: { title: "Brand" }, title: "${t}" };\nexport default function P() { return null; }`;
    expect(
      checkMetadata(
        project({
          "src/app/a/page.tsx": og("A"),
          "src/app/b/page.tsx": og("B"),
        }),
      ),
    ).toEqual([]);
  });

  test("tag names inside strings are not raw elements", () => {
    expect(
      checkUiPrimitives(
        project({
          "src/components/users/help.tsx": `export const Help = () => <p title="<button> opens it">Use the menu</p>;`,
        }),
      ),
    ).toEqual([]);
  });

  test("missing not-found fails", () => {
    const [v] = checkBoundaryInventory(
      project({ "src/app/global-error.tsx": "" }),
      ["src/app/global-error.tsx", "src/app/not-found.tsx"],
    );
    expect(v?.path).toBe("src/app/not-found.tsx");
  });

  test("raw button outside ui fails", () => {
    const root = project({
      "src/components/ui/button.tsx": "export const Button = () => <button />;",
      "src/components/users/row.tsx":
        "export const Row = () => <button onClick={x} />;",
    });
    expect(checkUiPrimitives(root).map((v) => v.path)).toEqual([
      "src/components/users/row.tsx",
    ]);
  });

  test("templates pass their own rules", () => {
    const tpl = path.join(__dirname, "..", "..", "templates", "stack");
    expect(checkUiPrimitives(tpl)).toEqual([]);
    expect(checkLoadingFiles(tpl)).toEqual([]);
  });
});
