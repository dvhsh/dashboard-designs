/**
 * @file render.ts
 * @author David Heffler (@dvhsh)
 * @created 2026-12-16
 * @description Copies a template folder into a project, filling {{placeholders}}.
 * @whererun [SERVER]
 */

import fs from "node:fs";
import path from "node:path";

/** Values substituted into templates. Keys match {{key}} in template files. */
export type RenderVars = {
  name: string;
  description: string;
  year: string;
  created: string;
  /** Copyright holder and author name. */
  owner: string;
  /** GitHub handle, without @. */
  github: string;
  visibility: "public" | "private";
};

const LICENSE_FOR = { public: "LICENSE.mit", private: "LICENSE.proprietary" };

/** List every file under a folder, dotfiles included, as relative paths. */
const listFiles = (dir: string, prefix = ""): string[] => {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const relPath = path.join(prefix, entry.name);
    return entry.isDirectory()
      ? listFiles(path.join(dir, entry.name), relPath)
      : [relPath];
  });
};

/** Where each template file goes, with one licence picked and `.tpl` dropped. */
const planFor = (
  srcDir: string,
  outDir: string,
  visibility: RenderVars["visibility"],
): { from: string; to: string }[] => {
  const licences = Object.values(LICENSE_FOR);
  return listFiles(srcDir)
    .filter((f) => !licences.includes(f) || f === LICENSE_FOR[visibility])
    .map((f) => ({
      from: path.join(srcDir, f),
      to: path.join(
        outDir,
        licences.includes(f) ? "LICENSE" : f.replace(/\.tpl$/, ""),
      ),
    }));
};

/** A template's text with its placeholders filled; unknown ones stay. */
const fill = (file: string, vars: RenderVars): string => {
  // name_snake: for identifiers that allow only letters, digits and _ (Analytics Engine datasets).
  const values: Record<string, string> = {
    ...vars,
    name_snake: vars.name.replace(/[^A-Za-z0-9_]/g, "_"),
  };
  return fs
    .readFileSync(file, "utf8")
    .replace(/\{\{(\w+)\}\}/g, (match, key: string) => values[key] ?? match);
};

/**
 * Copy every file in `srcDir` into `outDir`, replacing placeholders.
 * Picks one licence file by visibility and writes it as LICENSE.
 * A `.tpl` suffix is dropped, so configs like biome.json can sit in templates without being read as live config.
 * Checks every target first and writes nothing if any already exists, unless a layer in `over`
 * rendered it and nobody has edited it since.
 * @param srcDir Template folder.
 * @param outDir Project folder.
 * @param vars Placeholder values.
 * @param over Template folders rendered earlier with the same values, whose untouched files this one may replace.
 * @returns Absolute paths of the files written.
 */
export const renderTemplates = (
  srcDir: string,
  outDir: string,
  vars: RenderVars,
  over: string[] = [],
): string[] => {
  const plan = planFor(srcDir, outDir, vars.visibility);
  const earlier = over.flatMap((dir) => planFor(dir, outDir, vars.visibility));
  const replaceable = (to: string): boolean =>
    earlier.some(
      (e) => e.to === to && fill(e.from, vars) === fs.readFileSync(to, "utf8"),
    );

  const clashes = plan.filter((p) => fs.existsSync(p.to) && !replaceable(p.to));
  if (clashes.length > 0)
    throw new Error(
      `Refusing to overwrite: ${clashes.map((p) => path.relative(outDir, p.to)).join(", ")} already exists`,
    );

  for (const { from, to } of plan) {
    const text = fill(from, vars);
    fs.mkdirSync(path.dirname(to), { recursive: true });
    fs.writeFileSync(to, text);
  }
  return plan.map((p) => p.to);
};

/** Read `--flag value` pairs from argv. */
const flag = (args: string[], name: string): string | undefined => {
  const i = args.indexOf(`--${name}`);
  const value = i === -1 ? undefined : args[i + 1];
  return value?.startsWith("--") ? undefined : value;
};

if (import.meta.main) {
  const args = process.argv.slice(2);
  const [src, out] = args;
  const visibility = flag(args, "visibility");
  const name = flag(args, "name");
  if (
    !src ||
    !out ||
    !name ||
    (visibility !== "public" && visibility !== "private")
  ) {
    console.error(
      "Usage: bun render.ts <template-dir> <out-dir> --name <name> --description <text> --visibility public|private [--owner <name>] [--github <handle>] [--created YYYY-MM-DD] [--over <earlier template-dir>]",
    );
    process.exit(1);
  }
  const created =
    flag(args, "created") ?? new Date().toISOString().slice(0, 10);
  const over = flag(args, "over");
  const vars: RenderVars = {
    name,
    description: flag(args, "description") ?? "",
    year: created.slice(0, 4),
    created,
    owner: flag(args, "owner") ?? "David Heffler",
    github: flag(args, "github") ?? "dvhsh",
    visibility,
  };
  const written = renderTemplates(src, out, vars, over ? [over] : []);
  console.log(written.map((f) => path.relative(out, f)).join("\n"));
}
