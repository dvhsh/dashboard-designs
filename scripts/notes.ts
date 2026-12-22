/**
 * @file notes.ts
 * @author David Heffler (@dvhsh)
 * @created 2026-12-22
 * @description Local notes on where the plugin fell short in real use, and the scan that keeps private project names out of this public repo. Everything stays in ~/.dashboard-designs (or DASHBOARD_NOTES_DIR); nothing is sent anywhere, and nothing is written until `on` is run. Usage: see references/notes.md.
 * @whererun [SERVER]
 */

import { execFileSync } from "node:child_process";
import { createHash, randomUUID } from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { parseArgs } from "node:util";

const ROOT = path.join(import.meta.dirname, "..");
/** The plugin folders a note can be about, and whose text is public already. */
const PUBLIC_DIRS = ["skills", "templates", "references", "scripts"];

/** One place the plugin fell short. Holds no app name, path or code. */
export type Note = {
  id: string;
  date: string;
  /** Salted hash of the app folder: tells two apps apart without naming them. */
  app: string;
  /** Plugin file at fault, relative to the plugin's root. */
  file: string;
  /** `workaround`: the agent had to deviate. `correction`: the person changed the result. */
  source: "workaround" | "correction";
  problem: string;
  fix: string;
  done?: boolean;
};

/** Something private found in text, and where. */
export type Leak = { where: string; found: string };

const escapeRegExp = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/**
 * Matches a private name however it is written: acme-ops, acme_ops, Acme Ops, acmeOps.
 * Short names must stand alone, or "bb" would match half the repo.
 */
export const nameMatcher = (name: string): RegExp => {
  const body = name
    .split(/[-_\s./]+/)
    .filter(Boolean)
    .map(escapeRegExp)
    .join("[-_\\s./]?");
  return name.length < 5
    ? new RegExp(`(?<![a-z0-9])${body}(?![a-z0-9])`, "i")
    : new RegExp(body, "i");
};

/** A path into someone's home folder: it gives away how they name and keep their projects. */
export const HOME_FOLDER =
  /~\/(?:Documents|Desktop|Downloads|Projects|Developer|Code|dev|src|work)\/[\w.-]+/gi;

/** Personal or private strings that need no list: home paths and real email addresses. */
const GENERIC = [
  HOME_FOLDER,
  /(?:\/Users|\/home)\/(?!you\b|me\b|user\b|node\b|bun\b|runner\b)[\w.-]+/g,
  /[\w.+-]+@(?!(?:[\w-]+\.)*example\.(?:com|org|net)\b)[\w-]+(?:\.[\w-]+)*\.[a-z]{2,}\b/gi,
];
const EMAIL_OK = /^(?:noreply@anthropic\.com|git@github\.com)$/i;

/**
 * Private strings in a text.
 * @param where Label for the text, such as a commit or file.
 * @param text What would become public.
 * @param names Private names to look for.
 * @param publicText Text whose home paths and addresses are public already. Names are found regardless.
 */
export const findLeaks = (
  where: string,
  text: string,
  names: string[],
  publicText = "",
): Leak[] => {
  const named = names.flatMap((n) => {
    const hit = text.match(nameMatcher(n))?.[0];
    return hit ? [{ where, found: hit }] : [];
  });
  const generic = GENERIC.flatMap((re) =>
    [...text.matchAll(re)]
      .map((m) => m[0])
      .filter((found) => !EMAIL_OK.test(found) && !publicText.includes(found))
      .map((found) => ({ where, found })),
  );
  return [...named, ...generic];
};

const git = (cwd: string, ...args: string[]): string =>
  execFileSync("git", args, {
    cwd,
    encoding: "utf8",
    maxBuffer: 256 * 1024 * 1024,
    stdio: ["ignore", "pipe", "pipe"],
  });

/**
 * Names that identify an app: its folder, package name and git remote's owner and repo.
 * @param app The app's folder.
 */
export const namesOf = (app: string): string[] => {
  const names = [path.basename(path.resolve(app))];
  const pkg = path.join(app, "package.json");
  if (fs.existsSync(pkg)) {
    const { name } = JSON.parse(fs.readFileSync(pkg, "utf8"));
    if (typeof name === "string")
      names.push(...name.replace("@", "").split("/"));
  }
  try {
    const url = git(app, "remote", "get-url", "origin").trim();
    names.push(
      ...url
        .replace(/\.git$/, "")
        .split(/[/:]/)
        .slice(-2),
    );
  } catch {
    // No git, or no remote: the folder and package names have to do.
  }
  return [...new Set(names.map((n) => n.toLowerCase()).filter(Boolean))];
};

const home = () =>
  process.env.DASHBOARD_NOTES_DIR ??
  path.join(os.homedir(), ".dashboard-designs");
const notesFile = () => path.join(home(), "notes.jsonl");
const privateFile = () => path.join(home(), "private.json");

/**
 * The salt for app hashes, and private names: `names` were read off apps, `listed` were given by
 * the person. A listed name is always looked for, even if it is public somewhere already.
 */
type Private = { salt: string; names: string[]; listed: string[] };

const readPrivate = (): Private =>
  JSON.parse(fs.readFileSync(privateFile(), "utf8"));
const writePrivate = (value: Private): void =>
  fs.writeFileSync(privateFile(), `${JSON.stringify(value, null, 2)}\n`, {
    mode: 0o600,
  });
const readNotes = (): Note[] =>
  fs
    .readFileSync(notesFile(), "utf8")
    .split("\n")
    .filter(Boolean)
    .map((line) => JSON.parse(line));

/** Turn notes on. Safe to run again. */
export const turnOn = (): void => {
  fs.mkdirSync(home(), { recursive: true, mode: 0o700 });
  if (!fs.existsSync(privateFile()))
    writePrivate({ salt: randomUUID(), names: [], listed: [] });
  if (!fs.existsSync(notesFile()))
    fs.writeFileSync(notesFile(), "", { mode: 0o600 });
};

/** Whether the person turned notes on. */
export const isOn = (): boolean => fs.existsSync(privateFile());

/**
 * Remember names to keep out of the repo.
 * @param names Names, in any case.
 * @param kind `listed` when the person gave them, `names` when read off an app.
 */
export const addPrivate = (
  names: string[],
  kind: "names" | "listed" = "listed",
): void => {
  const current = readPrivate();
  const all = [...current[kind], ...names.map((n) => n.toLowerCase())];
  writePrivate({ ...current, [kind]: [...new Set(all)].sort() });
};

/** Private names to look for, given text that is public already. */
const secretNames = (
  publicText: string,
): { secret: string[]; skipped: string[] } => {
  const { names, listed } = readPrivate();
  const unlisted = names.filter((n) => !listed.includes(n));
  const skipped = unlisted.filter((n) => nameMatcher(n).test(publicText));
  return {
    secret: [...listed, ...unlisted.filter((n) => !skipped.includes(n))],
    skipped,
  };
};

/** All text the plugin ships, so a name that is already public is not treated as private. */
const shippedText = (): string =>
  PUBLIC_DIRS.flatMap((dir) =>
    fs
      .readdirSync(path.join(ROOT, dir), {
        recursive: true,
        withFileTypes: true,
      })
      .filter((e) => e.isFile())
      .map((e) => fs.readFileSync(path.join(e.parentPath, e.name), "utf8")),
  ).join("\n");

/**
 * Save a note. Throws, and saves nothing, if it names the app or anything else private.
 * @param app Folder of the app where it happened.
 * @param input What went wrong and what would fix it.
 */
export const addNote = (
  app: string,
  input: Pick<Note, "file" | "source" | "problem" | "fix">,
): Note => {
  const file = path.normalize(input.file);
  if (
    !PUBLIC_DIRS.includes(file.split(path.sep)[0] ?? "") ||
    !fs.existsSync(path.join(ROOT, file))
  )
    throw new Error(
      `--file must be a file in this plugin (${PUBLIC_DIRS.join(", ")}), not one in the app: ${input.file}`,
    );
  // Remembered even when the note is refused: the scan needs the name either way.
  addPrivate(namesOf(app), "names");
  const { salt } = readPrivate();
  const text = `${input.problem}\n${input.fix}`;
  const { secret } = secretNames(shippedText());
  const leaks = [
    ...findLeaks("note", text, secret),
    ...[...text.matchAll(/https?:\/\/\S+/g)].map((m) => ({
      where: "note",
      found: m[0],
    })),
  ];
  if (leaks.length > 0)
    throw new Error(
      `Not saved: the note contains ${leaks.map((l) => l.found).join(", ")}. Describe it with the plugin's sample names (records, overview) instead.`,
    );
  const note: Note = {
    id: randomUUID().slice(0, 8),
    date: new Date().toISOString().slice(0, 10),
    app: createHash("sha256")
      .update(salt + path.resolve(app))
      .digest("hex")
      .slice(0, 8),
    ...input,
    file,
  };
  fs.appendFileSync(notesFile(), `${JSON.stringify(note)}\n`);
  return note;
};

/** Open notes grouped by plugin file, the ones seen in most apps first. */
export const openNotes = (): {
  file: string;
  apps: number;
  notes: Note[];
}[] => {
  const byFile = Map.groupBy(
    readNotes().filter((n) => !n.done),
    (n) => n.file,
  );
  return [...byFile]
    .map(([file, notes]) => ({
      file,
      apps: new Set(notes.map((n) => n.app)).size,
      notes,
    }))
    .sort((a, b) => b.apps - a.apps || b.notes.length - a.notes.length);
};

/** Mark notes as dealt with. Throws on an id that does not exist. */
export const closeNotes = (ids: string[]): void => {
  const notes = readNotes();
  const missing = ids.filter((id) => !notes.some((n) => n.id === id));
  if (missing.length > 0)
    throw new Error(`No such note: ${missing.join(", ")}`);
  fs.writeFileSync(
    notesFile(),
    notes
      .map((n) => (ids.includes(n.id) ? { ...n, done: true } : n))
      .map((n) => `${JSON.stringify(n)}\n`)
      .join(""),
  );
};

/**
 * Private strings in one text that is about to be posted, such as an issue. Needs no checkout.
 * @param text What would become public.
 */
export const checkText = (text: string): Leak[] =>
  findLeaks("text", text, secretNames(shippedText()).secret);

/** Lines a diff adds, and the names of files it touches. */
const added = (diff: string): string =>
  diff
    .split("\n")
    .filter((l) => l.startsWith("+") || l.startsWith("rename to "))
    .join("\n");

/**
 * Look for private strings in everything a push of this branch would publish: each commit's
 * message and added lines (a name removed by a later commit is still in the history), the branch
 * name, work not committed yet, and any extra text such as a pull request body.
 * @param repo This plugin's checkout.
 * @param base Branch or commit that is public already.
 * @param extra More text, by label.
 * @param head The commit being pushed. Without it: HEAD, and work not committed yet.
 * @returns What it found, and names it did not look for because `base` contains them.
 */
export const scan = (
  repo: string,
  base: string,
  extra: Record<string, string> = {},
  head?: string,
): { leaks: Leak[]; skipped: string[] } => {
  const publicText = git(repo, "grep", "-hI", "", base, "--", ".");
  const { secret, skipped } = secretNames(publicText);

  const texts: [string, string][] = [
    ["branch name", git(repo, "branch", "--show-current")],
    ...(head
      ? []
      : ([
          ["uncommitted changes", added(git(repo, "diff", "--text", "HEAD"))],
        ] as [string, string][])),
    ...Object.entries(extra),
  ];
  for (const sha of git(repo, "rev-list", `${base}..${head ?? "HEAD"}`)
    .split("\n")
    .filter(Boolean)) {
    const short = sha.slice(0, 7);
    texts.push([
      `${short} message`,
      git(repo, "log", "-1", "--format=%B", sha),
    ]);
    texts.push([
      `${short} changes`,
      // -m: a merge can add lines neither parent has.
      added(git(repo, "show", "-m", "--text", "--format=", sha)),
    ]);
  }
  for (const file of (head
    ? ""
    : git(repo, "ls-files", "-oz", "--exclude-standard")
  )
    .split("\0")
    .filter(Boolean))
    texts.push([
      file,
      `${file}\n${fs.readFileSync(path.join(repo, file), "utf8")}`,
    ]);
  return {
    leaks: [
      ...new Map(
        texts
          .flatMap(([where, text]) =>
            findLeaks(where, text, secret, publicText),
          )
          .map((l) => [`${l.where}\0${l.found}`, l]),
      ).values(),
    ],
    skipped,
  };
};

const USAGE = `Usage: bun notes.ts <command>
  on                          turn notes on (creates ~/.dashboard-designs)
  add --app <folder> --file <plugin file> --source workaround|correction --problem <text> --fix <text>
  list                        open notes, most widespread first
  done <id>...                mark notes as dealt with
  private <name>...           names the scan must keep out, such as clients
  check --text <file>         private names in a text you are about to post, such as an issue
  scan [--base main] [--head <commit>] [--text <file>]   private names in what a push would publish`;

const main = (): number => {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      app: { type: "string" },
      file: { type: "string" },
      source: { type: "string" },
      problem: { type: "string" },
      fix: { type: "string" },
      base: { type: "string", default: "main" },
      text: { type: "string" },
      head: { type: "string" },
    },
  });
  const [command, ...rest] = positionals;
  if (command === "on") {
    turnOn();
    console.log(`Notes are on, in ${home()}`);
    return 0;
  }
  if (command === "add" && !isOn()) {
    console.log("Notes are off; nothing saved.");
    return 0;
  }
  if (!isOn()) {
    console.error("Notes are off. Turn them on with: bun scripts/notes.ts on");
    return 1;
  }
  const { app, file, source, problem, fix } = values;
  if (
    command === "add" &&
    app &&
    file &&
    problem &&
    fix &&
    (source === "workaround" || source === "correction")
  ) {
    console.log(`Saved ${addNote(app, { file, source, problem, fix }).id}`);
    return 0;
  }
  if (command === "list") {
    for (const { file, apps, notes } of openNotes()) {
      console.log(`${file} (${apps} app${apps === 1 ? "" : "s"})`);
      for (const n of notes)
        console.log(
          `  ${n.id} ${n.date} ${n.source}: ${n.problem}\n    fix: ${n.fix}`,
        );
    }
    return 0;
  }
  if (command === "done" && rest.length > 0) {
    closeNotes(rest);
    return 0;
  }
  if (command === "private" && rest.length > 0) {
    addPrivate(rest);
    return 0;
  }
  if (command === "check" && values.text) {
    const leaks = checkText(fs.readFileSync(values.text, "utf8"));
    for (const { found } of leaks) console.log(`LEAK ${found}`);
    console.log(leaks.length > 0 ? "Do not post." : "No private names found.");
    return leaks.length > 0 ? 1 : 0;
  }
  if (command === "scan") {
    const { leaks, skipped } = scan(
      process.cwd(),
      values.base,
      values.text
        ? { [values.text]: fs.readFileSync(values.text, "utf8") }
        : {},
      values.head,
    );
    if (skipped.length > 0)
      console.log(
        `Not looked for, already public in ${values.base}: ${skipped.join(", ")}`,
      );
    for (const { where, found } of leaks)
      console.log(`LEAK ${where}: ${found}`);
    console.log(leaks.length > 0 ? "Do not push." : "No private names found.");
    return leaks.length > 0 ? 1 : 0;
  }
  console.error(USAGE);
  return 1;
};

if (import.meta.main) {
  try {
    process.exitCode = main();
  } catch (error) {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  }
}
