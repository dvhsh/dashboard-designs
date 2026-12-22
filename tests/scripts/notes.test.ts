/**
 * @file notes.test.ts
 * @author David Heffler (@dvhsh)
 * @created 2026-12-22
 * @description Local notes never hold an app's name, and the scan finds private names anywhere a push would publish them.
 * @whererun [SERVER]
 */

import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import {
  addNote,
  addPrivate,
  checkText,
  closeNotes,
  findLeaks,
  isOn,
  nameMatcher,
  openNotes,
  scan,
  turnOn,
} from "../../scripts/notes";
import { project } from "../_helpers/project";

const git = (cwd: string, ...args: string[]) =>
  execFileSync(
    "git",
    [
      "-c",
      "user.name=t",
      "-c",
      "user.email=t@example.com",
      "-c",
      "commit.gpgsign=false",
      ...args,
    ],
    { cwd, encoding: "utf8" },
  );

/** An app whose folder, package and remote all have names nobody else should see. */
const secretApp = (): string => {
  const app = path.join(
    project({
      "zorbly-ops/package.json": JSON.stringify({
        name: "@quuxcorp/zorbly-admin",
      }),
    }),
    "zorbly-ops",
  );
  git(app, "init", "-q");
  git(app, "remote", "add", "origin", "git@github.com:wibbleco/zorbly.git");
  return app;
};
const note = {
  file: "skills/dashboard-stack/SKILL.md",
  source: "workaround",
  problem: "Step 6 refuses to overwrite src/proxy.ts",
  fix: "Let the data layer replace it",
} as const;
let dir: string;

beforeEach(() => {
  dir = path.join(project({}), "notes");
  vi.stubEnv("DASHBOARD_NOTES_DIR", dir);
});
afterEach(() => {
  vi.unstubAllEnvs();
});

test("off until turned on, and turning on again keeps what is there", () => {
  expect(isOn()).toBe(false);
  expect(fs.existsSync(dir)).toBe(false);
  turnOn();
  addNote(secretApp(), note);
  turnOn();
  expect(openNotes()).toHaveLength(1);
});

describe("addNote", () => {
  beforeEach(turnOn);

  test("the saved note does not say which app it came from", () => {
    addNote(secretApp(), note);
    const saved = fs.readFileSync(path.join(dir, "notes.jsonl"), "utf8");
    expect(saved).toContain("Step 6");
    expect(saved).not.toMatch(/zorbly|quuxcorp|wibbleco|\/tmp|\/var/i);
  });

  test.each([
    "The ZorblyOps header overlaps",
    "quuxcorp needs a wider table",
    "wibbleco/zorbly has two menus",
    `Broken in ${"/Users/"}someone/code/app`,
    `Broken in ${"~/"}Documents/dev/thing`,
    "See https://internal.host/ticket/1",
    `Asked by jo@${"client.io"}`,
  ])("refuses %s", (problem) => {
    expect(() => addNote(secretApp(), { ...note, problem })).toThrow(
      /Not saved/,
    );
    expect(openNotes()).toEqual([]);
  });

  test("a file in the app is refused", () => {
    for (const file of ["src/app/page.tsx", "skills/../../x", "skills/nope.md"])
      expect(() => addNote(secretApp(), { ...note, file })).toThrow(/--file/);
  });

  test("groups by file, counts apps, and drops closed notes", () => {
    const one = secretApp();
    addNote(one, { ...note, file: "scripts/render.ts" });
    addNote(one, { ...note, file: "scripts/render.ts" });
    addNote(one, note);
    const last = addNote(secretApp(), note);
    expect(openNotes().map((g) => [g.file, g.apps, g.notes.length])).toEqual([
      ["skills/dashboard-stack/SKILL.md", 2, 2],
      ["scripts/render.ts", 1, 2],
    ]);
    closeNotes([last.id]);
    expect(openNotes()[0]?.file).toBe("scripts/render.ts");
    expect(() => closeNotes(["nope"])).toThrow(/No such note/);
  });
});

describe("nameMatcher", () => {
  test("finds a name however it is written", () => {
    for (const s of ["acme-ops", "acme_ops", "Acme Ops", "useAcmeOpsTable"])
      expect(nameMatcher("acme-ops").test(s), s).toBe(true);
  });

  test("a short name has to stand alone", () => {
    expect(nameMatcher("bb").test("rubber")).toBe(false);
    expect(nameMatcher("bb").test("the bb app")).toBe(true);
  });
});

test("example addresses and generic homes are not leaks", () => {
  expect(
    findLeaks("x", "a@example.com b@mail.example.org /home/node/app", []),
  ).toEqual([]);
});

describe("scan", () => {
  let repo: string;
  const commit = (message: string) => {
    git(repo, "add", "-A");
    git(repo, "commit", "-qm", message);
  };

  beforeEach(() => {
    turnOn();
    addPrivate(["zorbly"]);
    addPrivate(["records"], "names");
    repo = project({ "a.md": "The records page.\n" });
    git(repo, "init", "-qb", "main");
    commit("first");
    git(repo, "checkout", "-qb", "fix/table");
  });

  test("clean work passes, and names already public are listed as skipped", () => {
    fs.writeFileSync(path.join(repo, "a.md"), "The records page, wider.\n");
    commit("fix: wider");
    expect(scan(repo, "main")).toEqual({ leaks: [], skipped: ["records"] });
  });

  test("a name the person listed is found even if it is public already", () => {
    addPrivate(["records"]);
    fs.writeFileSync(path.join(repo, "a.md"), "The records page, wider.\n");
    expect(scan(repo, "main")).toEqual({
      leaks: [{ where: "uncommitted changes", found: "records" }],
      skipped: [],
    });
  });

  test("a text to post is checked without a checkout", () => {
    expect(checkText("Zorbly is slow").map((l) => l.found)).toEqual(["Zorbly"]);
    expect(checkText("The records page is slow")).toEqual([]);
  });

  test("an address the public branch already has is not a leak, a new one is, once", () => {
    const [old, fresh] = ["ana", "ben"].map((n) => `${n}@${"client.io"}`);
    git(repo, "checkout", "-q", "main");
    fs.writeFileSync(path.join(repo, "c.md"), `${old}\n`);
    commit("sample");
    git(repo, "checkout", "-qb", "fix/mail");
    fs.writeFileSync(path.join(repo, "d.md"), `${old} ${fresh} ${fresh}\n`);
    expect(scan(repo, "main").leaks).toEqual([{ where: "d.md", found: fresh }]);
  });

  test("a name removed by a later commit is still found", () => {
    fs.writeFileSync(path.join(repo, "a.md"), "Zorbly\n");
    commit("one");
    fs.writeFileSync(path.join(repo, "a.md"), "clean\n");
    commit("two");
    const { leaks } = scan(repo, "main");
    expect(leaks).toEqual([
      { where: expect.stringMatching(/changes$/), found: "Zorbly" },
    ]);
  });

  test("a pushed commit is checked on its own, not work left in the folder", () => {
    fs.writeFileSync(path.join(repo, "a.md"), "zorbly\n");
    commit("bad");
    const bad = git(repo, "rev-parse", "HEAD").trim();
    git(repo, "checkout", "-q", "main");
    fs.writeFileSync(path.join(repo, "loose.md"), "zorbly\n");
    expect(scan(repo, "main", {}, "main").leaks).toEqual([]);
    expect(scan(repo, "main", {}, bad).leaks).toHaveLength(1);
  });

  test("looks at messages, the branch, loose files, file names and extra text", () => {
    git(repo, "checkout", "-qb", "fix/zorbly-table");
    fs.writeFileSync(path.join(repo, "b.md"), "b\n");
    commit("fix: for zorbly");
    fs.writeFileSync(path.join(repo, "a.md"), "zorbly\n");
    fs.writeFileSync(path.join(repo, "zorbly.png"), "");
    const where = scan(repo, "main", { body: "Seen in Zorbly" }).leaks.map(
      (l) => l.where,
    );
    expect(where).toEqual([
      "branch name",
      "uncommitted changes",
      "body",
      expect.stringMatching(/message$/),
      "zorbly.png",
    ]);
  });
});

test("every skill says how to record a note", () => {
  const skills = path.join(__dirname, "../../skills");
  for (const name of fs.readdirSync(skills))
    expect(
      fs.readFileSync(path.join(skills, name, "SKILL.md"), "utf8"),
      name,
    ).toContain("${CLAUDE_PLUGIN_ROOT}/references/notes.md");
});
