/**
 * @file ui-gaps.test.ts
 * @author David Heffler (@dvhsh)
 * @created 2026-12-17
 * @description Tests the phase 13 rules: sentence case in messages, and no justified text or centred prose.
 * @whererun [SERVER]
 */

import { describe, expect, test } from "vitest";
import {
  checkTextAlign,
  checkUiCase,
} from "../../templates/stack/tests/architecture/rules/ui-case";
import { project } from "../_helpers/project";

describe("ui-case rule", () => {
  test("a Title Case message of three or more words fails", () => {
    const root = project({
      "messages/en/a.json": JSON.stringify({
        save: { label: "Save All Changes" },
      }),
    });
    expect(checkUiCase(root).map((v) => v.message)).toEqual([
      'messages/en/a.json: "save.label" is Title Case: use sentence case ("Save All Changes")',
    ]);
  });

  test("sentence case, acronyms, placeholders and allowed names pass", () => {
    const root = project({
      "messages/en/a.json": JSON.stringify({
        a: "Save all changes",
        b: "Sign in",
        c: "API Key ID",
        d: "{count} new items",
        e: "Cloudflare Workers AI",
      }),
    });
    expect(checkUiCase(root, new Set(["Cloudflare Workers AI"]))).toEqual([]);
  });

  test("other locales are not checked", () => {
    const root = project({
      "messages/de/a.json": JSON.stringify({ a: "Alle Daten Speichern Jetzt" }),
    });
    expect(checkUiCase(root)).toEqual([]);
  });
});

describe("text-align rule", () => {
  test("justified text and centred prose fail", () => {
    const root = project({
      "src/components/a.tsx":
        'export const A = () => <div className="text-justify" />;',
      "src/components/b.tsx":
        'export const B = () => <p className="max-w-prose text-center">x</p>;',
    });
    expect(checkTextAlign(root).map((v) => v.path)).toEqual([
      "src/components/a.tsx",
      "src/components/b.tsx",
    ]);
  });

  test("a centred heading, button or one-line message passes", () => {
    const root = project({
      "src/components/a.tsx":
        'export const A = () => <><h2 className="text-center">x</h2><button className="text-center" /><p className="py-5 text-center">x</p></>;',
    });
    expect(checkTextAlign(root)).toEqual([]);
  });

  test("cn() and template class lists are read whole", () => {
    const root = project({
      "src/components/a.tsx":
        'export const A = () => <div className={cn("prose", "text-center")} />;',
      "src/components/b.tsx":
        "export const B = ({ x }) => <div className={`max-w-prose ${x} text-justify`} />;",
    });
    expect(checkTextAlign(root).map((v) => v.path)).toEqual([
      "src/components/a.tsx",
      "src/components/b.tsx",
    ]);
  });
});

describe("ui-case: two words and names inside", () => {
  test("a two-word Title Case label fails", () => {
    const root = project({
      "messages/en/a.json": JSON.stringify({ a: "Danger Zone" }),
    });
    expect(checkUiCase(root).map((v) => v.rule)).toEqual(["ui-case"]);
  });

  test("an allowed name inside a longer message passes, the rest still checked", () => {
    const root = project({
      "messages/en/a.json": JSON.stringify({
        a: "Open Acme Cloud",
        b: "Open Acme Cloud Now Please",
      }),
    });
    expect(
      checkUiCase(root, new Set(["Acme Cloud"])).map((v) => v.message),
    ).toEqual([
      'messages/en/a.json: "b" is Title Case: use sentence case ("Open Acme Cloud Now Please")',
    ]);
  });
});
