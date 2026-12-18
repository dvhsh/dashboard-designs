/**
 * @file audit.test.ts
 * @author David Heffler (@dvhsh)
 * @created 2026-12-17
 * @description The entry audit: an empty folder is a new dashboard, an app on the house stack is improved in place, anything else is ported; findings come back ranked by what matters most.
 * @whererun [SERVER]
 */

import { describe, expect, test } from "vitest";
import { auditApp, choosePath } from "../../scripts/audit";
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
