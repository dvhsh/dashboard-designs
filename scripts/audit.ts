/**
 * @file audit.ts
 * @author David Heffler (@dvhsh)
 * @created 2026-12-17
 * @description The plugin's entry audit for an existing folder: says whether to create a dashboard, improve one already on the house stack, or port one from another stack, and ranks what the architecture rules find by what matters most. Usage: bun scripts/audit.ts <app folder>.
 * @whererun [SERVER]
 */

import fs from "node:fs";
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

/** Which entry path fits a folder, and why. */
export type EntryPath = {
  path: "create" | "improve" | "port";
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

const ROUTERS = [
  "react-router-dom",
  "react-router",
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
const OTHER_FRAMEWORKS = [
  "nuxt",
  "vue",
  "@sveltejs/kit",
  "svelte",
  "@angular/core",
  "solid-js",
  "astro",
  "gatsby",
  "express",
];

/**
 * Create, improve or port.
 * @param root The folder.
 */
export const choosePath = (root: string): EntryPath => {
  const file = path.join(root, "package.json");
  if (!fs.existsSync(file)) return { path: "create", reasons: [] };
  const pkg = JSON.parse(fs.readFileSync(file, "utf8")) as Record<
    string,
    Record<string, string> | undefined
  >;
  const deps = { ...pkg.dependencies, ...pkg.devDependencies };
  const has = (name: string) => name in deps;
  const reasons: string[] = [];
  if (!has("next")) reasons.push("no Next.js");
  for (const f of OTHER_FRAMEWORKS) if (has(f)) reasons.push(`framework: ${f}`);
  for (const r of ROUTERS) if (has(r)) reasons.push(`router: ${r}`);
  for (const u of UIS) if (has(u)) reasons.push(`ui: ${u}`);
  if (!has("tailwindcss")) reasons.push("no Tailwind CSS");
  if (has("next") && !fs.existsSync(path.join(root, "src/app")))
    reasons.push(
      fs.existsSync(path.join(root, "pages"))
        ? "pages router, not src/app"
        : "no src/app",
    );
  return { path: reasons.length === 0 ? "improve" : "port", reasons };
};

/** Rules the audit runs, each with its tier and the skill that fixes it. Tier 1: people locked out or put at risk. */
const RULES: [
  Finding["tier"],
  string,
  string,
  (root: string) => Violation[],
][] = [
  [1, "dashboard-a11y", "focus outline", checkFocusOutline],
  [1, "dashboard-a11y", "focus ring", checkFocusRing],
  [1, "dashboard-a11y", "positive tabindex", checkPositiveTabindex],
  [1, "dashboard-a11y", "accessible auth", checkAccessibleAuth],
  [1, "dashboard-feedback", "browser dialogs", checkBrowserDialogs],
  [1, "dashboard-feedback", "live regions", checkLiveRegions],
  [1, "dashboard-workspaces", "tenant scope", checkTenantScope],
  [1, "dashboard-governance", "cache scope", checkCacheScope],
  [2, "dashboard-stack", "swallowed errors", checkSwallowedErrors],
  [2, "dashboard-stack", "use server exports", checkUseServerExports],
  [2, "dashboard-performance", "effect fetch", checkEffectFetch],
  [2, "dashboard-performance", "query signal", checkQuerySignal],
  [2, "dashboard-data-views", "url writes", checkUrlWrites],
  [2, "dashboard-data-views", "table labels", checkTableLabels],
  [3, "dashboard-stack", "boundaries", checkBoundaries],
  [3, "dashboard-stack", "arrow functions", checkArrowFunctions],
  [3, "dashboard-stack", "no console", checkNoConsole],
  [3, "dashboard-i18n", "jsx text", checkJsxText],
  [3, "dashboard-performance", "raw img", checkRawImg],
  [3, "dashboard-data-views", "raw tables", checkRawTables],
  [4, "dashboard-design", "arbitrary values", checkArbitraryValues],
  [4, "dashboard-design", "raw colors", checkRawColors],
  [4, "dashboard-design", "spacing scale", checkSpacingScale],
  [4, "dashboard-design", "shadows", checkShadows],
  [4, "dashboard-motion", "motion values", checkMotionValues],
  [4, "dashboard-motion", "reduced motion", checkReducedMotion],
];

/**
 * Runs the rules against an app and ranks what they find: tier first, then how often.
 * A rule that cannot run on this app (it expects a file the app lacks) is skipped.
 * @param root The app folder.
 */
export const auditApp = (root: string): Finding[] =>
  RULES.flatMap(([tier, skill, rule, check]): Finding[] => {
    let found: Violation[];
    try {
      found = check(root);
    } catch {
      return []; // a rule that needs a file this app lacks has nothing to say
    }
    if (found.length === 0) return [];
    return [
      {
        tier,
        skill,
        rule,
        count: found.length,
        files: [...new Set(found.map((v) => v.path))].slice(0, 10),
      },
    ];
  }).sort((a, b) => a.tier - b.tier || b.count - a.count);

const main = (): void => {
  const root = path.resolve(process.argv[2] ?? ".");
  const entry = choosePath(root);
  const lines = [
    `# Dashboard audit: ${root}`,
    "",
    `Path: **${entry.path}**`,
    ...entry.reasons.map((r) => `- ${r}`),
    "",
  ];
  if (entry.path !== "create") {
    lines.push(
      "| Tier | Skill | Rule | Count | Files |",
      "|---|---|---|---|---|",
    );
    for (const f of auditApp(root))
      lines.push(
        `| ${f.tier} | ${f.skill} | ${f.rule} | ${f.count} | ${f.files.join(", ")} |`,
      );
  }
  process.stdout.write(`${lines.join("\n")}\n`);
};

if (import.meta.main) main();
