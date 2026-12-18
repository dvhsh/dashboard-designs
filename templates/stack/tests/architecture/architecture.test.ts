/**
 * @file architecture.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Runs every house architecture rule against this app.
 * @whererun [SERVER]
 */

import fs from "node:fs";
import path from "node:path";
import { describe, expect, test } from "vitest";
import {
  BOUNDARIES,
  CONSOLE,
  DUPLICATE_TITLES,
  EXPECTED_BOUNDARIES,
  LOADING,
  SWALLOWED,
  TEST_MIRROR,
  UI_PRIMITIVES,
} from "./config";
import {
  checkAccessibleAuth,
  checkChartAlternative,
  checkDragAlternative,
  checkFocusOutline,
  checkPositiveTabindex,
  checkSkipWalk,
} from "./rules/a11y";
import { type Allowlist, applyAllowlist } from "./rules/allowlist";
import { checkAuthClientImports } from "./rules/auth-client";
import { checkBoundaries } from "./rules/boundaries";
import { checkChartImports, checkChartLazy } from "./rules/charts";
import { checkCloudflareIsolation, checkNoNodeOnlyOnWorkers } from "./rules/cloudflare";
import { checkKeydownListeners, checkNavRoutes, checkShortcutIds } from "./rules/commands";
import {
  checkComponentFileNames,
  checkOneComponentPerFile,
  checkRouteFilesCompose,
} from "./rules/components";
import { checkRawTables, checkTableLabels, checkUrlWrites } from "./rules/data-views";
import {
  checkArbitraryValues,
  checkRawColors,
  checkShadows,
  checkSkeletons,
  checkSpacingScale,
} from "./rules/design";
import { checkEnvExample } from "./rules/env";
import { checkArrowFunctions, checkNoConsole, checkSwallowedErrors } from "./rules/errors";
import { checkBrowserDialogs, checkLiveRegions } from "./rules/feedback";
import type { Violation } from "./rules/files";
import { checkNoDashes, checkReachability } from "./rules/governance";
import { checkI18nLinks, checkJsxText, checkMessageKeys } from "./rules/i18n";
import { checkAriaImports } from "./rules/inputs";
import { checkMailImports } from "./rules/mail";
import { checkMdxImports, checkMdxMeta, checkMdxRegistry } from "./rules/mdx";
import { checkTestMirror } from "./rules/mirror";
import { checkBottomBar, checkHoverOnly, checkViewportUnits } from "./rules/mobile";
import { checkMotionImports, checkMotionValues, checkReducedMotion } from "./rules/motion";
import { checkExpressiveFence } from "./rules/motion-expressive";
import { checkDefaultPages } from "./rules/pages";
import {
  checkClientZod,
  checkEffectFetch,
  checkFontLoading,
  checkImgSizes,
  checkQuerySignal,
  checkRawImg,
} from "./rules/performance";
import { checkFocusRing, checkPreviewImage, checkThinText } from "./rules/polish";
import { checkBannerBlindness, checkOnePrimary } from "./rules/principles";
import {
  checkBoundaryInventory,
  checkLoadingFiles,
  checkMetadata,
  checkUiPrimitives,
} from "./rules/routes";
import { checkCacheScope, checkUseServerExports } from "./rules/server";
import { checkSignInMethods } from "./rules/sign-in";
import { checkStreamHome } from "./rules/streaming";
import {
  checkDependencies,
  checkFileHeaders,
  checkFolderMap,
  checkForbiddenFiles,
  checkNoColocatedTests,
  parseAllowedDeps,
} from "./rules/structure";
import { checkTenantScope } from "./rules/tenant";
import { checkTextAlign, checkUiCase } from "./rules/ui-case";

const root = process.cwd();
const allowed = parseAllowedDeps(
  fs.readFileSync(path.join(root, "docs", "dependencies.md"), "utf8"),
);

const RULES: [string, () => Violation[], Allowlist?][] = [
  ["folder map", () => checkFolderMap(root)],
  ["no eslint or prettier config", () => checkForbiddenFiles(root)],
  ["no colocated tests", () => checkNoColocatedTests(root)],
  ["file headers", () => checkFileHeaders(root)],
  ["dependencies", () => checkDependencies(root, allowed)],
  ["import boundaries", () => checkBoundaries(root, BOUNDARIES)],
  ["one component per file", () => checkOneComponentPerFile(root)],
  ["component file names", () => checkComponentFileNames(root)],
  ["route files compose", () => checkRouteFilesCompose(root)],
  ["swallowed errors", () => checkSwallowedErrors(root), SWALLOWED],
  ["no console", () => checkNoConsole(root), CONSOLE],
  ["cloudflare isolation", () => checkCloudflareIsolation(root)],
  ["no node-only packages on workers", () => checkNoNodeOnlyOnWorkers(root)],
  ["arrow functions", () => checkArrowFunctions(root)],
  ["use server exports", () => checkUseServerExports(root)],
  ["cache scope", () => checkCacheScope(root)],
  ["test mirror", () => checkTestMirror(root), TEST_MIRROR],
  ["env example", () => checkEnvExample(root)],
  ["metadata", () => checkMetadata(root), DUPLICATE_TITLES],
  ["loading files", () => checkLoadingFiles(root), LOADING],
  ["error boundaries", () => checkBoundaryInventory(root, EXPECTED_BOUNDARIES)],
  ["ui primitives", () => checkUiPrimitives(root), UI_PRIMITIVES],
  ["arbitrary values", () => checkArbitraryValues(root)],
  ["raw colors", () => checkRawColors(root)],
  ["spacing scale", () => checkSpacingScale(root)],
  ["shadows and radii", () => checkShadows(root)],
  ["skeletons", () => checkSkeletons(root)],
  ["motion values", () => checkMotionValues(root)],
  ["motion imports", () => checkMotionImports(root)],
  ["reduced motion", () => checkReducedMotion(root)],
  ["motion expressive", () => checkExpressiveFence(root)],
  ["one primary", () => checkOnePrimary(root)],
  ["banner blindness", () => checkBannerBlindness(root)],
  ["focus outline", () => checkFocusOutline(root)],
  ["chart alternative", () => checkChartAlternative(root)],
  ["no positive tabindex", () => checkPositiveTabindex(root)],
  ["drag alternative", () => checkDragAlternative(root)],
  ["accessible auth", () => checkAccessibleAuth(root)],
  ["skip walk", () => checkSkipWalk(root)],
  ["effect fetch", () => checkEffectFetch(root)],
  ["raw img", () => checkRawImg(root)],
  ["query signal", () => checkQuerySignal(root)],
  ["img sizes", () => checkImgSizes(root)],
  ["font loading", () => checkFontLoading(root)],
  ["client zod", () => checkClientZod(root)],
  ["keydown listeners", () => checkKeydownListeners(root)],
  ["shortcut ids", () => checkShortcutIds(root)],
  ["nav routes", () => checkNavRoutes(root)],
  ["table labels", () => checkTableLabels(root)],
  ["raw tables", () => checkRawTables(root)],
  ["url writes", () => checkUrlWrites(root)],
  ["live regions", () => checkLiveRegions(root)],
  ["browser dialogs", () => checkBrowserDialogs(root)],
  ["viewport units", () => checkViewportUnits(root)],
  ["hover only", () => checkHoverOnly(root)],
  ["chart imports", () => checkChartImports(root)],
  ["chart lazy", () => checkChartLazy(root)],
  ["stream home", () => checkStreamHome(root)],
  ["no dashes", () => checkNoDashes(root)],
  ["reachability", () => checkReachability(root)],
  ["thin text", () => checkThinText(root)],
  ["bottom bar", () => checkBottomBar(root)],
  ["sentence case", () => checkUiCase(root)],
  ["text align", () => checkTextAlign(root)],
  ["preview image", () => checkPreviewImage(root)],
  ["default pages", () => checkDefaultPages(root)],
  ["mail imports", () => checkMailImports(root)],
  ["mdx registry", () => checkMdxRegistry(root)],
  ["mdx meta", () => checkMdxMeta(root)],
  ["mdx imports", () => checkMdxImports(root)],
  ["i18n jsx text", () => checkJsxText(root)],
  ["i18n keys", () => checkMessageKeys(root)],
  ["i18n links", () => checkI18nLinks(root)],
  ["sign-in methods", () => checkSignInMethods(root)],
  ["auth client imports", () => checkAuthClientImports(root)],
  ["focus ring", () => checkFocusRing(root)],
  ["aria imports", () => checkAriaImports(root)],
  ["tenant scope", () => checkTenantScope(root)],
];

describe("architecture", () => {
  for (const [name, check, allow] of RULES) {
    test(name, () => {
      expect(applyAllowlist(name, check(), allow)).toEqual([]);
    });
  }
});
