/**
 * @file audit.test.ts
 * @author David Heffler (@dvhsh)
 * @created 2026-12-17
 * @description The entry audit: an empty folder is a new dashboard, an app on the house stack is improved in place, anything else is ported; findings come back ranked by what matters most.
 * @whererun [SERVER]
 */

import { describe, expect, test } from "vitest";
import { auditApp, choosePath, runAudit } from "../../scripts/audit";
import { project } from "../_helpers/project";

const houseStack = JSON.stringify({
  dependencies: {
    next: "16.0.0",
    react: "19.2.0",
    "react-dom": "19.2.0",
    zod: "4.0.0",
  },
  devDependencies: {
    tailwindcss: "4.1.0",
    "@biomejs/biome": "2.3.0",
    vitest: "4.0.0",
    typescript: "5.9.0",
  },
});

describe("choosePath", () => {
  test("an empty folder is a new dashboard", () => {
    expect(choosePath(project({ "README.md": "# x" }))).toEqual({
      path: "create",
      reasons: [],
    });
  });

  test("Next with Tailwind in a src/app layout is improved in place", () => {
    const root = project({
      "package.json": houseStack,
      "src/app/page.tsx": "export default () => null;\n",
    });
    expect(choosePath(root).path).toBe("improve");
  });

  test("another stack is ported, and the audit says which parts differ", () => {
    const root = project({
      "package.json": JSON.stringify({
        dependencies: {
          react: "18.0.0",
          "react-router-dom": "6.0.0",
          "@mui/material": "5.0.0",
          vite: "5.0.0",
        },
      }),
      "src/main.tsx": "",
    });
    const result = choosePath(root);
    expect(result.path).toBe("port");
    expect(result.reasons).toEqual(
      expect.arrayContaining([
        "no Next.js",
        "router: react-router-dom",
        "ui: @mui/material",
        "no Tailwind CSS",
      ]),
    );
  });

  test("Next on the pages router is a port too", () => {
    const root = project({ "package.json": houseStack, "pages/index.tsx": "" });
    expect(choosePath(root)).toMatchObject({
      path: "port",
      reasons: expect.arrayContaining(["pages router, not src/app"]),
    });
  });
});

describe("auditApp", () => {
  test("findings are grouped by skill, accessibility and safety first", () => {
    const root = project({
      "package.json": houseStack,
      "src/app/page.tsx": `export default function Page() {\n  return <div style={{ padding: "13px" }} className="p-[13px] outline-none" onClick={() => alert("x")} />;\n}\n`,
    });
    const report = auditApp(root);
    expect(report.length).toBeGreaterThan(0);
    const tiers = report.map((f) => f.tier);
    expect([...tiers].sort((a, b) => a - b)).toEqual(tiers);
    const skills = report.map((f) => f.skill);
    expect(skills).toEqual(
      expect.arrayContaining([
        "dashboard-a11y",
        "dashboard-feedback",
        "dashboard-design",
        "dashboard-stack",
      ]),
    );
    expect(report[0]?.tier).toBe(1);
  });
});

describe("review cases", () => {
  test("an App Router at app/ (no src/) is still audited, and the reason says how to move", () => {
    const root = project({
      "package.json": houseStack,
      "app/page.tsx": `export default () => <div className="outline-none" onClick={() => alert("x")} />;\n`,
    });
    expect(choosePath(root).reasons).toContain(
      "App Router at app/ (no src/): move it to src/app",
    );
    const report = runAudit(root);
    expect(report.findings.map((f) => f.rule)).toEqual(
      expect.arrayContaining(["focus outline", "browser dialogs"]),
    );
    expect(report.findings[0]?.files[0]).toBe("app/page.tsx");
  });

  test("a rule that cannot run is named, not hidden", () => {
    const report = runAudit(
      project({
        "package.json": houseStack,
        "src/app/page.tsx": "export default () => null;\n",
      }),
      [
        [
          1,
          "dashboard-x",
          "always throws",
          () => {
            throw new Error("needs a template file");
          },
        ],
      ],
    );
    expect(report.skipped).toEqual([
      { rule: "always throws", reason: "needs a template file" },
    ]);
  });

  test("a broken package.json is a reason, not a crash", () => {
    expect(choosePath(project({ "package.json": "{bad" }))).toEqual({
      path: "port",
      reasons: ["package.json is not valid JSON"],
    });
  });

  test("a monorepo names its apps instead of guessing", () => {
    const root = project({
      "package.json": JSON.stringify({ workspaces: ["apps/*"] }),
      "apps/web/package.json": houseStack,
      "apps/web/src/app/page.tsx": "",
    });
    expect(choosePath(root)).toEqual({
      path: "monorepo",
      reasons: ["apps/web"],
    });
    expect(
      choosePath(project({ "apps/web/package.json": houseStack })),
    ).toMatchObject({ path: "monorepo" });
  });

  test("Tailwind through @tailwindcss/postcss counts", () => {
    const pkg = JSON.stringify({
      dependencies: { next: "16.0.0", react: "19.2.0" },
      devDependencies: { "@tailwindcss/postcss": "4.1.0" },
    });
    expect(
      choosePath(project({ "package.json": pkg, "src/app/page.tsx": "" })).path,
    ).toBe("improve");
  });

  test("a bare npm init with no code is a new dashboard", () => {
    expect(
      choosePath(
        project({
          "package.json": JSON.stringify({
            name: "x",
            devDependencies: { "@types/bun": "1.0.0" },
          }),
        }),
      ).path,
    ).toBe("create");
  });

  test("on a port, only rules that mean the same on any stack run", () => {
    const root = project({
      "package.json": JSON.stringify({
        dependencies: { react: "18.0.0", vite: "5.0.0" },
      }),
      "src/lib/data.ts": "export function load() { return 1; }\n",
    });
    const rules = runAudit(root).findings.map((f) => f.rule);
    expect(rules).not.toContain("arrow functions");
  });
});
