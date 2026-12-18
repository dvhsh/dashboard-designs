/**
 * @file audit.ts
 * @author David Heffler (@dvhsh)
 * @created 2026-12-17
 * @description The plugin's entry audit for an existing folder: says whether to create a dashboard, improve one already on the house stack, or port one from another stack, and ranks what the architecture rules find by what matters most. Usage (Bun): bun scripts/audit.ts <app folder>.
 * @whererun [SERVER]
 */

import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import {
  checkAccessibleAuth,
  checkFocusOutline,
  checkPositiveTabindex,
} from "../templates/stack/tests/architecture/rules/a11y";
import { checkBoundaries } from "../templates/stack/tests/architecture/rules/boundaries";
import {
  checkRawTables,
  checkTableLabels,
  checkUrlWrites,
} from "../templates/stack/tests/architecture/rules/data-views";
import {
  checkArbitraryValues,
  checkRawColors,
  checkShadows,
  checkSpacingScale,
} from "../templates/stack/tests/architecture/rules/design";
import {
  checkArrowFunctions,
  checkNoConsole,
  checkSwallowedErrors,
} from "../templates/stack/tests/architecture/rules/errors";
import {
  checkBrowserDialogs,
  checkLiveRegions,
} from "../templates/stack/tests/architecture/rules/feedback";
import type { Violation } from "../templates/stack/tests/architecture/rules/files";
import { checkJsxText } from "../templates/stack/tests/architecture/rules/i18n";
import {
  checkMotionValues,
  checkReducedMotion,
} from "../templates/stack/tests/architecture/rules/motion";
import {
  checkEffectFetch,
  checkQuerySignal,
  checkRawImg,
} from "../templates/stack/tests/architecture/rules/performance";
import { checkFocusRing } from "../templates/stack/tests/architecture/rules/polish";
import {
  checkCacheScope,
  checkUseServerExports,
} from "../templates/stack/tests/architecture/rules/server";
import { checkTenantScope } from "../templates/stack/tests/architecture/rules/tenant";

/** Which entry path fits a folder, and why. `monorepo` lists the apps to audit one by one. */
export type EntryPath = {
  path: "create" | "improve" | "port" | "monorepo";
  reasons: string[];
};

/** One ranked finding: a rule, the skill that fixes it, its tier (1 first) and where. */
export type Finding = {
  tier: 1 | 2 | 3 | 4;
  skill: string;
  rule: string;
  count: number;
  files: string[];
};

/** A rule the audit could not run on this app, and why: the audit is incomplete by that much. */
export type Skipped = { rule: string; reason: string };

/** One rule: tier, skill, name, check, and whether it only makes sense on the house stack. */
export type AuditRule = [
  Finding["tier"],
  string,
  string,
  (root: string) => Violation[],
  house?: boolean,
];

const ROUTERS = [
  "react-router-dom",
  "react-router",
  "@react-router/dev",
  "@remix-run/react",
  "@tanstack/react-router",
  "wouter",
];
const UIS = [
  "@mui/material",
  "@chakra-ui/react",
  "antd",
  "@mantine/core",
  "bootstrap",
  "styled-components",
  "@emotion/react",
];
/** Frameworks, the more specific first: a framework hides its runtime (nuxt hides vue). */
const OTHER_FRAMEWORKS: [string, string[]][] = [
  ["nuxt", ["vue"]],
  ["@sveltejs/kit", ["svelte"]],
  ["vue", []],
  ["svelte", []],
  ["@angular/core", []],
  ["solid-js", []],
  ["astro", []],
  ["gatsby", []],
];
const SOURCE_DIRS = ["src", "app", "pages", "components", "lib"];

const exists = (root: string, ...parts: string[]) =>
  fs.existsSync(path.join(root, ...parts));

/** Apps of a monorepo: folders under apps/ and packages/ with their own package.json. */
const workspaceApps = (root: string): string[] =>
  ["apps", "packages"].flatMap((dir) =>
    exists(root, dir)
      ? fs
          .readdirSync(path.join(root, dir))
          .filter((name) => exists(root, dir, name, "package.json"))
          .map((name) => `${dir}/${name}`)
      : [],
  );

/**
 * Create, improve, port, or a monorepo whose apps are audited one by one.
 * @param root The folder.
 */
export const choosePath = (root: string): EntryPath => {
  const file = path.join(root, "package.json");
  let pkg: Record<string, unknown> | null = null;
  if (fs.existsSync(file)) {
    try {
      pkg = JSON.parse(fs.readFileSync(file, "utf8")) as Record<
        string,
        unknown
      >;
    } catch {
      return { path: "port", reasons: ["package.json is not valid JSON"] };
    }
  }
  const apps = workspaceApps(root);
  const monorepo =
    Boolean(pkg?.workspaces) ||
    exists(root, "pnpm-workspace.yaml") ||
    exists(root, "turbo.json") ||
    (!pkg && apps.length > 0);
  if (monorepo && apps.length > 0) return { path: "monorepo", reasons: apps };
  if (!pkg) return { path: "create", reasons: [] };
  const deps = {
    ...(pkg.dependencies as Record<string, string> | undefined),
    ...(pkg.devDependencies as Record<string, string> | undefined),
  };
  const has = (name: string) => name in deps;
  const frameworks: string[] = [];
  const hidden = new Set<string>();
  for (const [name, hides] of OTHER_FRAMEWORKS)
    if (has(name) && !hidden.has(name)) {
      frameworks.push(name);
      for (const h of hides) hidden.add(h);
    }
  const routers = ROUTERS.filter(has);
  const uis = UIS.filter(has);
  const code = SOURCE_DIRS.some((d) => exists(root, d));
  // A fresh `npm init` or `bun init`: nothing to improve or port yet.
  if (
    !has("next") &&
    frameworks.length + routers.length + uis.length === 0 &&
    !code
  )
    return { path: "create", reasons: [] };
  const reasons: string[] = [];
  if (!has("next")) reasons.push("no Next.js");
  for (const f of frameworks) reasons.push(`framework: ${f}`);
  for (const r of routers) reasons.push(`router: ${r}`);
  for (const u of uis) reasons.push(`ui: ${u}`);
  if (
    !has("tailwindcss") &&
    !Object.keys(deps).some((d) => d.startsWith("@tailwindcss/"))
  )
    reasons.push("no Tailwind CSS");
  if (has("next") && !exists(root, "src/app"))
    reasons.push(
      exists(root, "app")
        ? "App Router at app/ (no src/): move it to src/app"
        : exists(root, "pages")
          ? "pages router, not src/app"
          : "no src/app",
    );
  return { path: reasons.length === 0 ? "improve" : "port", reasons };
};

/**
 * The rules the audit runs. Tier 1: people locked out or put at risk. Rules marked house only
 * mean something on the house stack and are left out when porting.
 */
export const RULES: AuditRule[] = [
  [1, "dashboard-a11y", "focus outline", checkFocusOutline],
  [1, "dashboard-a11y", "focus ring", checkFocusRing],
  [1, "dashboard-a11y", "positive tabindex", checkPositiveTabindex],
  [1, "dashboard-a11y", "accessible auth", checkAccessibleAuth],
  [1, "dashboard-feedback", "browser dialogs", checkBrowserDialogs],
  [1, "dashboard-feedback", "live regions", checkLiveRegions, true],
  [1, "dashboard-workspaces", "tenant scope", checkTenantScope, true],
  [2, "dashboard-stack", "swallowed errors", checkSwallowedErrors],
  [2, "dashboard-stack", "use server exports", checkUseServerExports],
  [2, "dashboard-performance", "effect fetch", checkEffectFetch],
  [2, "dashboard-performance", "query signal", checkQuerySignal, true],
  [2, "dashboard-data-views", "url writes", checkUrlWrites, true],
  [2, "dashboard-data-views", "table labels", checkTableLabels, true],
  [3, "dashboard-stack", "cache scope", checkCacheScope, true],
  [3, "dashboard-stack", "boundaries", checkBoundaries, true],
  [3, "dashboard-stack", "arrow functions", checkArrowFunctions, true],
  [3, "dashboard-stack", "no console", checkNoConsole],
  [3, "dashboard-i18n", "jsx text", checkJsxText, true],
  [3, "dashboard-performance", "raw img", checkRawImg, true],
  [3, "dashboard-data-views", "raw tables", checkRawTables, true],
  [4, "dashboard-design", "arbitrary values", checkArbitraryValues, true],
  [4, "dashboard-design", "raw colors", checkRawColors, true],
  [4, "dashboard-design", "spacing scale", checkSpacingScale, true],
  [4, "dashboard-design", "shadows", checkShadows, true],
  [4, "dashboard-motion", "motion values", checkMotionValues, true],
  [4, "dashboard-motion", "reduced motion", checkReducedMotion, true],
];

/**
 * The folder the rules should read, which expect a `src/` tree. An app whose code sits at the
 * root (app/, pages/, components/) is read through a `src` link, and paths are mapped back.
 */
const sourceView = (
  root: string,
): { view: string; back: (p: string) => string } => {
  if (exists(root, "src") || !SOURCE_DIRS.some((d) => exists(root, d)))
    return { view: root, back: (p) => p };
  const view = fs.mkdtempSync(path.join(os.tmpdir(), "audit-"));
  fs.symlinkSync(root, path.join(view, "src"), "dir");
  return { view, back: (p) => p.replace(/^src\//, "") };
};

/**
 * Runs the rules against an app and ranks what they find: tier first, then how often. On a port
 * only the rules that mean the same on any stack run. Rules that cannot run are listed.
 * @param root The app folder.
 * @param rules The rules; RULES by default.
 */
export const runAudit = (
  root: string,
  rules: AuditRule[] = RULES,
): { findings: Finding[]; skipped: Skipped[] } => {
  const porting = choosePath(root).path === "port";
  const { view, back } = sourceView(root);
  const skipped: Skipped[] = [];
  const findings = rules
    .filter(([, , , , house]) => !(porting && house))
    .flatMap(([tier, skill, rule, check]): Finding[] => {
      let found: Violation[];
      try {
        found = check(view);
      } catch (error) {
        skipped.push({
          rule,
          reason: error instanceof Error ? error.message : String(error),
        });
        return [];
      }
      if (found.length === 0) return [];
      return [
        {
          tier,
          skill,
          rule,
          count: found.length,
          files: [...new Set(found.map((v) => back(v.path)))].slice(0, 10),
        },
      ];
    })
    .sort((a, b) => a.tier - b.tier || b.count - a.count);
  return { findings, skipped };
};

/**
 * The ranked findings only (see runAudit).
 * @param root The app folder.
 */
export const auditApp = (root: string): Finding[] => runAudit(root).findings;

const report = (root: string): string[] => {
  const entry = choosePath(root);
  const lines = [
    `# Dashboard audit: ${root}`,
    "",
    `Path: **${entry.path}**`,
    ...entry.reasons.map((r) => `- ${r}`),
    "",
  ];
  if (entry.path === "monorepo") {
    for (const app of entry.reasons)
      lines.push(...report(path.join(root, app)), "");
    return lines;
  }
  if (entry.path === "create") return lines;
  const { findings, skipped } = runAudit(root);
  lines.push(
    "| Tier | Skill | Rule | Count | Files |",
    "|---|---|---|---|---|",
  );
  for (const f of findings)
    lines.push(
      `| ${f.tier} | ${f.skill} | ${f.rule} | ${f.count} | ${f.files.join(", ")} |`,
    );
  if (findings.length === 0) lines.push("", "No findings.");
  if (skipped.length > 0)
    lines.push(
      "",
      "Rules not run (the audit is incomplete by these):",
      ...skipped.map((x) => `- ${x.rule}: ${x.reason}`),
    );
  return lines;
};

const main = (): void => {
  process.stdout.write(
    `${report(path.resolve(process.argv[2] ?? ".")).join("\n")}\n`,
  );
};

if (import.meta.main) main();
