/**
 * @file components.test.ts
 * @author David Heffler (@dvhsh)
 * @created 2026-12-16
 * @description Tests one component per file, file naming and route files.
 * @whererun [SERVER]
 */

import { describe, expect, test } from "vitest";
import {
  checkComponentFileNames,
  checkOneComponentPerFile,
  checkRouteFilesCompose,
} from "../../templates/stack/tests/architecture/rules/components";
import { project } from "../_helpers/project";

const good = {
  "src/components/users/invite-user-dialog.tsx": `"use client";\nimport { useState } from "react";\nconst useOpen = () => useState(false);\nconst label = (n: number) => \`\${n} users\`;\n/** Dialog. */\nexport function InviteUserDialog() { return <div>{label(1)}</div>; }`,
  "src/components/ui/button.tsx": `/** Button. */\nexport const Button = ({ children }: { children: React.ReactNode }) => <button>{children}</button>;`,
  "src/app/users/page.tsx": `import { InviteUserDialog } from "@/components/users/invite-user-dialog";\n/** Users page. */\nexport default function UsersPage() { return <InviteUserDialog />; }`,
};

describe("component structure", () => {
  test("one component per file passes", () => {
    const root = project(good);
    expect(checkOneComponentPerFile(root)).toEqual([]);
    expect(checkComponentFileNames(root)).toEqual([]);
    expect(checkRouteFilesCompose(root)).toEqual([]);
  });

  test("second private component fails", () => {
    const [v] = checkOneComponentPerFile(
      project({
        "src/components/users/user-table.tsx": `function Row() { return <tr />; }\n/** Table. */\nexport function UserTable() { return <table><Row /></table>; }`,
      }),
    );
    expect(v?.rule).toBe("one-component-per-file");
    expect(v?.message).toMatch(/move Row to row\.tsx/);
  });

  test("shadcn compound primitives in ui/ pass", () => {
    expect(
      checkOneComponentPerFile(
        project({
          "src/components/ui/card.tsx": `const Card = () => <div />;\nconst CardHeader = () => <div />;\nexport { Card, CardHeader };`,
        }),
      ),
    ).toEqual([]);
  });

  test("helper after an apostrophe in JSX text still fails", () => {
    expect(
      checkOneComponentPerFile(
        project({
          "src/components/users/user-table.tsx": `export const UserTable = () => <p>Don't panic</p>;\nconst Row = () => <tr />;\nconst x = 'y';`,
        }),
      ),
    ).toHaveLength(1);
  });

  test("typed and generic helper components are counted", () => {
    expect(
      checkOneComponentPerFile(
        project({
          "src/components/users/user-list.tsx": `export const UserList = () => <ul />;\nconst Row: FC<{ onPick: () => void }> = ({ onPick }) => <li />;\nconst Cell = <T,>(p: { v: T }) => <td />;`,
        }),
      )[0]?.message,
    ).toMatch(/Row.*Cell|Cell.*Row/);
  });

  test("file name mismatch fails", () => {
    const [v] = checkComponentFileNames(
      project({
        "src/components/users/invite-dialog.tsx": `/** D. */\nexport function InviteUserDialog() { return <div />; }`,
      }),
    );
    expect(v?.rule).toBe("component-file-name");
    expect(v?.message).toMatch(/invite-user-dialog\.tsx/);
  });

  test("page declaring a component fails", () => {
    const [v] = checkRouteFilesCompose(
      project({
        "src/app/users/page.tsx": `const Header = () => <h1>Users</h1>;\n/** P. */\nexport default function Page() { return <Header />; }`,
      }),
    );
    expect(v?.rule).toBe("route-files-compose");
    expect(v?.message).toMatch(/Header/);
  });
});
