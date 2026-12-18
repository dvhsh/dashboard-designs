/**
 * @file env-examples.test.ts
 * @author David Heffler (@dvhsh)
 * @created 2026-12-18
 * @description Drift guard: the shipped env examples, compose files and wrangler vars list exactly the env keys the templates read.
 * @whererun [SERVER]
 */

import fs from "node:fs";
import path from "node:path";
import { describe, expect, test } from "vitest";

const root = path.join(__dirname, "..", "templates");

const read = (f: string): string => fs.readFileSync(path.join(root, f), "utf8");

/** Set by Node, Next or the Dockerfile, or injected by next.config `env`: never configured by hand. */
const PLATFORM = new Set([
  "NODE_ENV",
  "NEXT_RUNTIME",
  "NEXT_PHASE",
  "BUILD_VERSION",
  "CAPTCHA_BUILT_SITE_KEY",
]);

/** Keys that are secrets: they belong in .dev.vars on Workers, never in wrangler vars. */
const SECRET = /SECRET|TOKEN|API_KEY/;

/** Keys only Cloudflare reads (Analytics Engine on /admin/metrics). */
const CLOUDFLARE_ONLY = new Set(["CF_ACCOUNT_ID", "CF_ANALYTICS_TOKEN"]);

/** Keys declared in the zod `fields` object of the stack env schema. */
const schemaKeys = (): string[] => {
  const body =
    /const fields = \{([\s\S]*?)\n\};/.exec(
      read("stack/src/lib/env.ts"),
    )?.[1] ?? "";
  return [...body.matchAll(/^ {2}([A-Z][A-Z0-9_]*):/gm)].map(
    (m) => m[1] as string,
  );
};

/** Every template source file (code only, tests excluded). */
const sources = (): string[] =>
  fs
    .readdirSync(root, { recursive: true, withFileTypes: true })
    .filter((e) => e.isFile() && /\.(ts|tsx|mjs|js)$/.test(e.name))
    .map((e) => path.relative(root, path.join(e.parentPath, e.name)))
    .filter((f) => !/(^|\/)(tests|bench)\//.test(f));

/** Keys read straight from process.env (or the raw source in env.ts) outside the schema. */
const directKeys = (): string[] =>
  sources().flatMap((f) =>
    [...read(f).matchAll(/\b(?:process\.env|source)\.([A-Z][A-Z0-9_]*)/g)].map(
      (m) => m[1] as string,
    ),
  );

/** Keys a shipped env example assigns (`KEY=` lines that are not comments). */
const exampleKeys = (f: string): string[] =>
  [...read(f).matchAll(/^([A-Z][A-Z0-9_]*)=/gm)].map((m) => m[1] as string);

/** Every key a person may configure. */
const configurable = (): Set<string> =>
  new Set([...schemaKeys(), ...directKeys()].filter((k) => !PLATFORM.has(k)));

describe("env examples", () => {
  test("the schema parses to a sensible key list", () => {
    expect(schemaKeys()).toEqual(
      expect.arrayContaining(["APP_URL", "BETTER_AUTH_SECRET", "LOG_LEVEL"]),
    );
  });

  test(".env.example lists every key the templates read, and nothing else", () => {
    const wanted = [...configurable()].sort();
    const listed = exampleKeys("governance/.env.example");
    expect(listed.length).toBe(new Set(listed).size);
    expect([...new Set(listed)].sort()).toEqual(wanted);
  });

  test("every .env.example key has a comment above it", () => {
    const lines = read("governance/.env.example").split("\n");
    lines.forEach((line, i) => {
      if (/^[A-Z][A-Z0-9_]*=/.test(line))
        expect(lines[i - 1], line).toMatch(/^#/);
    });
  });

  test("examples hold placeholders, never secret values", () => {
    for (const f of [
      "governance/.env.example",
      "target/cloudflare/.dev.vars.example",
    ])
      for (const m of read(f).matchAll(/^([A-Z][A-Z0-9_]*)=(.*)$/gm))
        if (SECRET.test(m[1] as string)) expect(m[2], `${f} ${m[1]}`).toBe("");
  });

  test(".dev.vars.example lists every secret the Worker can read, and only known keys", () => {
    const known = configurable();
    const listed = exampleKeys("target/cloudflare/.dev.vars.example");
    for (const k of listed) expect(known, k).toContain(k);
    const secrets = [...known].filter((k) => SECRET.test(k));
    expect(listed).toEqual(expect.arrayContaining(secrets));
  });

  test("wrangler vars hold only known, non-secret keys", () => {
    const vars =
      /"vars":\s*\{([^}]*)\}/.exec(
        read("target/cloudflare/wrangler.jsonc"),
      )?.[1] ?? "";
    const keys = [...vars.matchAll(/"([A-Z][A-Z0-9_]*)"\s*:/g)].map(
      (m) => m[1] as string,
    );
    expect(keys.length).toBeGreaterThan(0);
    for (const k of keys) {
      expect(configurable(), k).toContain(k);
      expect(k).not.toMatch(SECRET);
    }
  });

  test("compose files pass every runtime key into the app container", () => {
    const wanted = [...configurable()].filter(
      (k) =>
        !CLOUDFLARE_ONLY.has(k) &&
        !["SKIP_ENV_VALIDATION", "I18N_PSEUDO", "SOURCE_COMMIT"].includes(k),
    );
    for (const f of ["data/postgres/compose.yaml", "data/mongo/compose.yaml"]) {
      const app = /\n {2}app:\n([\s\S]*?)\n {2}\w+:\n/.exec(read(f))?.[1] ?? "";
      const env = /environment:\n([\s\S]*?)(?:\n {4}\w|$)/.exec(app)?.[1] ?? "";
      for (const k of wanted)
        expect(env, `${f} ${k}`).toMatch(new RegExp(`^ {6}${k}:`, "m"));
    }
  });
});
