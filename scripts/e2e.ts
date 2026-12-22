/**
 * @file e2e.ts
 * @author David Heffler (@dvhsh)
 * @created 2026-12-22
 * @description Builds a new app the way the skills say to and runs its gates. The commands come from dashboard-stack's SKILL.md itself, so a mistake there fails here; only the steps the skill describes in prose are written out below. Usage (Bun): bun scripts/e2e.ts <pair> [--out <empty folder>], where <pair> is one of PAIRS.
 * @whererun [SERVER]
 */

import { spawn } from "node:child_process";
import { once } from "node:events";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { renderTemplates } from "./render";

const ROOT = path.join(import.meta.dirname, "..");
const NAME = "demo";
const DESCRIPTION = "Demo dashboard.";
const OWNER = "Test Owner";
const GITHUB = "testowner";

/** The database and target pairs dashboard-stack accepts. */
export const PAIRS = {
  "postgres-coolify": { db: "postgres", target: "coolify" },
  "mongo-coolify": { db: "mongo", target: "coolify" },
  "d1-cloudflare": { db: "d1", target: "cloudflare" },
  "postgres-cloudflare": { db: "postgres", target: "cloudflare" },
} as const;

/** One database and one deploy target. */
export type Pair = (typeof PAIRS)[keyof typeof PAIRS];

const DB_LABEL = { postgres: "Postgres", mongo: "MongoDB", d1: null } as const;

/** The first capture of `pattern`, or an error that names what the skill no longer has. */
const need = (text: string, pattern: RegExp, what: string): string => {
  const found = text.match(pattern)?.[1];
  if (found === undefined)
    throw new Error(`dashboard-stack/SKILL.md: cannot find ${what}`);
  return found;
};

/** A numbered step ("4", "6b") of the skill's new-app mode, up to the next one. */
const step = (skill: string, id: string): string =>
  need(
    `${need(skill, /## Mode: new\n([\s\S]*?)\n## Mode: audit/, "the new-app mode")}\n0. `,
    new RegExp(`\\n${id}\\. ([\\s\\S]*?)(?=\\n\\d+[a-z]?\\. )`),
    `step ${id}`,
  );

/** The first fenced block of a language in a step, without its indentation. */
const block = (text: string, lang: string, what: string): string =>
  need(
    text,
    new RegExp(`\`\`\`${lang}\\n([\\s\\S]*?)\\n\\s*\`\`\``),
    what,
  ).replace(/^ {3}/gm, "");

/** The skill's placeholders filled for one pair. Throws on one it does not know. */
const fillIn = (command: string, { db, target }: Pair): string => {
  const filled = command
    .replaceAll("<name>", NAME)
    .replaceAll("<description>", DESCRIPTION)
    .replaceAll("<public|private>", "private")
    .replaceAll("<owner>", OWNER)
    .replaceAll("<handle>", GITHUB)
    .replaceAll("<mongo|postgres|d1>", db)
    .replaceAll("<coolify|cloudflare>", target);
  const left = filled.match(/<[a-z][^<>\n]*>/i);
  if (left)
    throw new Error(`dashboard-stack/SKILL.md: unknown placeholder ${left[0]}`);
  return filled;
};

/**
 * The shell commands the skill gives for one pair, in order.
 * @param skill Text of dashboard-stack's SKILL.md.
 * @param pair Database and target.
 * @returns One script per step, with a label for the log.
 */
export const skillCommands = (
  skill: string,
  pair: Pair,
): { label: string; run: string }[] => {
  const fenced = (id: string) =>
    block(step(skill, id), "bash", `step ${id}'s commands`);
  const data = step(skill, "6");
  const label = DB_LABEL[pair.db];
  const commands = [
    { label: "2 scaffold", run: fenced("2") },
    { label: "3 merge", run: `${fenced("3")}\nrm -rf .scaffold` },
    { label: "4 install", run: fenced("4") },
    { label: "5 stack layer", run: fenced("5") },
    { label: "6 data layers", run: fenced("6") },
    {
      label: "6 install auth",
      run: need(data, /- Both: `(bun add [^`]+)`/, "step 6's shared packages"),
    },
    ...(label
      ? [
          {
            label: "6 install driver",
            run: need(
              data,
              new RegExp(`- ${label}: \`(bun add [^\`]+)\``),
              `step 6's ${label} packages`,
            ),
          },
        ]
      : []),
    { label: "6b target layer", run: fenced("6b") },
    {
      label: "install target",
      run:
        pair.target === "coolify"
          ? need(
              step(skill, "6b"),
              /- Coolify: [^\n]*?Install `(bun add [^`]+)`/,
              "step 6b's Coolify packages",
            )
          : // The lines after it create Cloudflare resources, which needs an account.
            need(fenced("6c"), /^(bun add .+)$/m, "step 6c's packages"),
    },
  ];
  return commands.map((c) => ({ ...c, run: fillIn(c.run, pair) }));
};

/**
 * The package.json scripts the skill sets for one pair.
 * @param skill Text of dashboard-stack's SKILL.md.
 * @param pair Database and target.
 * @returns Script name to command.
 */
export const skillScripts = (
  skill: string,
  { target }: Pair,
): Record<string, string> => {
  const scripts: Record<string, string> = JSON.parse(
    `{${block(step(skill, "8"), "json", "step 8's scripts")}}`,
  );
  if (target === "coolify") return scripts;
  const line = need(
    step(skill, "6c"),
    /- Scripts: ([^\n]+)/,
    "step 6c's scripts",
  );
  for (const [, key, value] of line.matchAll(/`"([\w-]+)": "([^"`]+)"`/g))
    if (key && value) scripts[key] = value;
  scripts.typecheck = `bun run cf-typegen && ${scripts.typecheck}`;
  return scripts;
};

/** Replace text in a file, or fail: a silent miss would test an app nobody gets. */
const edit = (file: string, edits: [from: string, to: string][]): void => {
  let text = fs.readFileSync(file, "utf8");
  for (const [from, to] of edits) {
    if (!text.includes(from))
      throw new Error(`${path.basename(file)}: cannot find ${from}`);
    text = text.replace(from, () => to);
  }
  fs.writeFileSync(file, text);
};

/** Step 6c's edits to next.config.ts and wrangler.jsonc, with made-up resource ids. */
const configureCloudflare = (app: string, { db }: Pair): void => {
  const config = path.join(app, "next.config.ts");
  edit(config, [
    [
      'import createMDX from "@next/mdx";\n',
      'import createMDX from "@next/mdx";\nimport { initOpenNextCloudflareForDev } from "@opennextjs/cloudflare";\n',
    ],
    ['  output: "standalone",\n', ""],
    ["cacheComponents: true", "cacheComponents: false"],
    ["  partialPrefetching: true,\n", ""],
    [
      'images: { formats: ["image/avif", "image/webp"] }',
      'images: { formats: ["image/avif", "image/webp"], loader: "custom", loaderFile: "./src/lib/images/cloudflare-loader.ts" }',
    ],
  ]);
  fs.appendFileSync(config, "\nif (dev) initOpenNextCloudflareForDev();\n");
  const binding =
    db === "d1"
      ? `"d1_databases": [{ "binding": "DB", "database_name": "${NAME}", "database_id": "local", "migrations_dir": "migrations" }]`
      : '"hyperdrive": [{ "binding": "HYPERDRIVE", "id": "local", "localConnectionString": "postgres://u:p@localhost:5432/x" }]';
  edit(path.join(app, "wrangler.jsonc"), [
    ['"LOG_LEVEL": "info" }\n', `"LOG_LEVEL": "info" },\n  ${binding}\n`],
  ]);
};

/** Step 7: the generated home page under [locale], in house style, and no layout above it. */
const placeHomePage = (app: string): void => {
  fs.rmSync(path.join(app, "src/app/layout.tsx"));
  fs.rmSync(path.join(app, "src/app/page.tsx"));
  fs.writeFileSync(
    path.join(app, "src/app/[locale]/page.tsx"),
    `/**
 * @file page.tsx
 * @author ${OWNER} (@${GITHUB})
 * @created ${new Date().toISOString().slice(0, 10)}
 * @description Placeholder home page until the design stage.
 * @whererun [SERVER]
 */

import type { Metadata } from "next";

export const metadata: Metadata = { title: "Home" };

/** Placeholder home page. */
const Home = () => (
  <main>
    {/* i18n-ignore: placeholder until the design stage */}
    <h1>Hello world!</h1>
  </main>
);
export default Home;
`,
  );
};

/**
 * The security overrides the skill adds to package.json for one pair.
 * @param skill Text of dashboard-stack's SKILL.md.
 * @param pair Database and target.
 * @returns Package name to minimum version.
 */
export const skillOverrides = (
  skill: string,
  { target }: Pair,
): Record<string, string> =>
  Object.assign(
    {},
    ...(target === "cloudflare" ? ["6", "6c"] : ["6"]).map((id) =>
      JSON.parse(
        need(
          step(skill, id),
          /`"overrides": (\{[^`]+\})`/,
          `step ${id}'s overrides`,
        ),
      ),
    ),
  );

/** Steps 4, 6, 6c and 8: licence, scripts and security overrides in package.json. */
const writePackageJson = (app: string, skill: string, pair: Pair): void => {
  const file = path.join(app, "package.json");
  const pkg = JSON.parse(fs.readFileSync(file, "utf8"));
  pkg.license = "UNLICENSED";
  pkg.scripts = { ...pkg.scripts, ...skillScripts(skill, pair) };
  pkg.overrides = skillOverrides(skill, pair);
  fs.writeFileSync(file, `${JSON.stringify(pkg, null, 2)}\n`);
};

/**
 * What a new app's own CI runs, and the build its target deploys. Groups run one after another,
 * the lanes in a group side by side, the steps in a lane in order: typecheck and build share .next.
 */
const gates = ({ target }: Pair): { label: string; run: string }[][][] => [
  [
    [{ label: "audit", run: "bun audit" }],
    [{ label: "lint", run: "bun run lint" }],
  ],
  [
    [{ label: "test:ci", run: "bun run test:ci" }],
    [
      { label: "typecheck", run: "bun run typecheck" },
      {
        label: "build",
        run:
          target === "coolify"
            ? "bun run build"
            : "bunx opennextjs-cloudflare build",
      },
    ],
  ],
];

/** Run one script in the app with its output in a log. Prints the log's end if it fails. */
const sh = async (
  app: string,
  logs: string,
  label: string,
  run: string,
  env: Record<string, string> = {},
): Promise<boolean> => {
  const log = path.join(logs, `${label.replace(/\W+/g, "-")}.log`);
  const out = fs.openSync(log, "w");
  const started = Date.now();
  const child = spawn("bash", ["-euo", "pipefail", "-c", run], {
    cwd: app,
    stdio: ["ignore", out, out],
    env: {
      ...process.env,
      CLAUDE_PLUGIN_ROOT: ROOT,
      CI: "true",
      NEXT_TELEMETRY_DISABLED: "1",
      SKIP_ENV_VALIDATION: "true",
      APP_URL: "http://localhost:3000",
      ...env,
    },
  });
  const [status] = await once(child, "close");
  fs.closeSync(out);
  const seconds = Math.round((Date.now() - started) / 1000);
  console.log(`${status === 0 ? "ok  " : "FAIL"} ${label} (${seconds}s)`);
  if (status !== 0)
    console.log(fs.readFileSync(log, "utf8").split("\n").slice(-60).join("\n"));
  return status === 0;
};

/** Build the app in `out`, then run every gate, even after one fails. */
const run = async (pair: Pair, out: string): Promise<boolean> => {
  const skill = fs.readFileSync(
    path.join(ROOT, "skills/dashboard-stack/SKILL.md"),
    "utf8",
  );
  const app = path.join(out, "app");
  const logs = path.join(out, "logs");
  fs.mkdirSync(app, { recursive: true });
  fs.mkdirSync(logs);
  // bunx unpacks into the temp folder, and two runs starting together would share it and collide.
  const TMPDIR = path.join(out, "tmp");
  fs.mkdirSync(TMPDIR);
  const created = new Date().toISOString().slice(0, 10);
  renderTemplates(path.join(ROOT, "templates/governance"), app, {
    name: NAME,
    description: DESCRIPTION,
    year: created.slice(0, 4),
    created,
    owner: OWNER,
    github: GITHUB,
    visibility: "private",
  });
  for (const { label, run } of skillCommands(skill, pair))
    if (!(await sh(app, logs, label, run, { TMPDIR }))) return false;
  placeHomePage(app);
  if (pair.target === "cloudflare") configureCloudflare(app, pair);
  writePackageJson(app, skill, pair);
  if (
    !(await sh(
      app,
      logs,
      "10 format",
      "bun install && bunx biome check --write .",
    ))
  )
    return false;
  const lane = async (steps: { label: string; run: string }[]) => {
    let ok = true;
    for (const { label, run } of steps)
      ok = (await sh(app, logs, label, run)) && ok;
    return ok;
  };
  let ok = true;
  for (const group of gates(pair))
    ok = (await Promise.all(group.map(lane))).every(Boolean) && ok;
  return ok;
};

if (import.meta.main) {
  const [name, option, folder] = process.argv.slice(2);
  const pair = Object.entries(PAIRS).find(([key]) => key === name)?.[1];
  if (!pair || (option !== undefined && (option !== "--out" || !folder))) {
    console.error(
      `Usage: bun scripts/e2e.ts <${Object.keys(PAIRS).join("|")}> [--out <empty folder>]`,
    );
    process.exit(1);
  }
  const out = folder
    ? path.resolve(folder)
    : fs.mkdtempSync(path.join(os.tmpdir(), `e2e-${name}-`));
  if (fs.existsSync(out) && fs.readdirSync(out).length > 0) {
    console.error(`${out} is not empty`);
    process.exit(1);
  }
  console.log(`${name} in ${out}`);
  process.exit((await run(pair, out)) ? 0 : 1);
}
