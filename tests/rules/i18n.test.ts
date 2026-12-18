/**
 * @file i18n.test.ts
 * @author David Heffler (@dvhsh)
 * @created 2026-12-17
 * @description Tests the i18n rules: visible JSX text and text props come from messages, every
 *   translation matches English's keys and ICU arguments, no English key goes unused, and routing
 *   goes through @/i18n/navigation.
 * @whererun [SERVER]
 */

import { describe, expect, test } from "vitest";
import {
  checkI18nLinks,
  checkJsxText,
  checkMessageKeys,
} from "../../templates/stack/tests/architecture/rules/i18n";
import { project } from "../_helpers/project";

const messages = (v: { message: string }[]) => v.map((x) => x.message);

describe("i18n-jsx-text", () => {
  test("text and text props written in JSX fail", () => {
    const root = project({
      "src/components/a.tsx": [
        "export const A = () => (",
        "  <div>",
        "    <p>Save changes</p>",
        '    <button aria-label="Close" type="button" />',
        '    <input placeholder={"Search records"} />',
        "    <span title='Two words'>{n} items left</span>",
        "  </div>",
        ");",
      ].join("\n"),
    });
    expect(messages(checkJsxText(root))).toEqual([
      'src/components/a.tsx:3 "Save changes"',
      'src/components/a.tsx:4 aria-label="Close"',
      'src/components/a.tsx:5 placeholder="Search records"',
      'src/components/a.tsx:6 title="Two words"',
      'src/components/a.tsx:6 "items left"',
    ]);
  });

  test("messages, punctuation, ignored lines and excluded folders pass", () => {
    const root = project({
      "src/components/a.tsx": [
        'const t = (k: string) => k; const x = 1 < 2 ? "Plain string" : "";',
        "export const A = () => (",
        "  <div>",
        '    <p>{t("save")}</p>',
        '    <button aria-label={t("close")} type="button" className="text-sm" />',
        "    <span>· / — ⌘K &nbsp;</span>",
        "    {/* i18n-ignore: a brand name */}",
        "    <b>Acme</b>",
        "    <i>Acme</i> {/* i18n-ignore */}",
        "  </div>",
        ");",
      ].join("\n"),
      "src/i18n/x.tsx": "export const X = () => <p>English here</p>;",
      "tests/a.test.tsx": "export const X = () => <p>English here</p>;",
      "src/components/gallery/demo.tsx":
        "/** @description Demo. i18n-ignore-file: dev-only gallery */\n\nconst a = 1;\nexport const D = () => <p>Press me {a}</p>;",
    });
    expect(checkJsxText(root)).toEqual([]);
  });
});

describe("i18n-keys", () => {
  const en = JSON.stringify({
    save: "Save",
    rows: "{count, plural, one {# row} other {# rows}}",
  });
  const uses = 'const t = useTranslations("common"); t("save"); t("rows");';

  test("matching translations and used keys pass", () => {
    const root = project({
      "messages/en/common.json": en,
      "messages/de/common.json": JSON.stringify({ save: "Speichern" }),
      "src/a.tsx": uses,
    });
    expect(checkMessageKeys(root)).toEqual([]);
  });

  test("an extra key, a dropped argument or case, and a broken message fail", () => {
    const root = project({
      "messages/en/common.json": JSON.stringify({
        save: "Save",
        bad: "{oops",
        rows: "{count} rows",
      }),
      "messages/de/common.json": JSON.stringify({
        save: "Speichern",
        ghost: "Geist",
        rows: "Zeilen",
      }),
      "src/a.tsx":
        'const t = useTranslations("common"); t("save"); t("rows"); t("bad");',
    });
    expect(messages(checkMessageKeys(root))).toEqual([
      'messages/en/common.json: "bad" does not parse',
      'messages/de/common.json: "ghost" is not an English key',
      'messages/de/common.json: "rows" has no arguments where English has count',
    ]);
  });

  test("an English key no code uses fails; full keys, namespaces and prefixes count", () => {
    const root = project({
      "messages/en/nav.json": JSON.stringify({
        overview: "Overview",
        records: "Records",
      }),
      "messages/en/records.json": JSON.stringify({
        table: { empty: "None", kinds: { a: "A", b: "B" } },
        unused: "Nobody",
      }),
      "src/constants/nav.ts":
        'export const NAV = [{ label: "nav.overview" }, { label: "nav.records" }];',
      "src/a.tsx":
        'const t = useTranslations("records.table"); t("empty"); t(`kinds.${kind}`);',
      "messages/en/email.json": JSON.stringify({ invite: { heading: "Hi" } }),
      "messages/en/account.json": JSON.stringify({
        short: "Use at least {min}.",
      }),
      "src/lib/forms.ts":
        "const min = 8; z.string().min(min, `account.short?min=${min}`);",
      "src/emails/invite.tsx":
        '/** @description Invite. i18n-namespace: email */\nexport const E = ({ t }) => t("invite.heading");',
    });
    expect(messages(checkMessageKeys(root))).toEqual([
      'messages/en/records.json: "unused" is used nowhere',
    ]);
  });
});

describe("i18n-links", () => {
  test("next/link and next/navigation routing fail outside src/i18n", () => {
    const root = project({
      "src/a.tsx":
        'import Link from "next/link";\nimport { redirect, notFound } from "next/navigation";',
      "src/b.tsx":
        'import { useSearchParams, notFound } from "next/navigation";',
      "src/c.tsx":
        'import {\n  usePathname,\n  useSearchParams,\n} from "next/navigation";',
      "src/i18n/navigation.ts": 'import Link from "next/link";',
    });
    expect(messages(checkI18nLinks(root))).toEqual([
      "src/a.tsx imports next/link: use Link from @/i18n/navigation",
      "src/a.tsx imports redirect from next/navigation: use @/i18n/navigation",
      "src/c.tsx imports usePathname from next/navigation: use @/i18n/navigation",
    ]);
  });
});
