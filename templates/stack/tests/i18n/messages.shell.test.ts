/**
 * @file messages.shell.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Any page may render a shared component, so every namespace those components read is sent on every page. A missing one shows raw keys such as `inputs.chooseFile`.
 * @whererun [SERVER]
 */
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { NAV } from "@/constants/nav";
import { SHELL } from "@/i18n/messages";

/**
 * Namespaces sent by the one layout or page that renders their components, rather than on every
 * page: the root layout sends `legal`, the dashboard layout (home of the notification bell) sends
 * `notifications`, the settings page (home of the avatar upload) sends `uploads`.
 */
const SENT_BY: Record<string, string> = {
  legal: "src/app/[locale]/layout.tsx",
  notifications: "src/app/[locale]/(dashboard)/layout.tsx",
  uploads: "src/app/[locale]/(dashboard)/settings/page.tsx",
};

const SHARED = join(process.cwd(), "src/components/shared");

const files = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? files(join(dir, e.name)) : /\.tsx?$/.test(e.name) ? [join(dir, e.name)] : [],
  );

const used = (): Set<string> => {
  const out = new Set<string>();
  for (const file of files(SHARED)) {
    const source = readFileSync(file, "utf8");
    for (const m of source.matchAll(/useTranslations\(\s*["'`](\w+)/g)) out.add(m[1] ?? "");
    for (const m of source.matchAll(/\btext\(\s*["'`](\w+)\./g)) out.add(m[1] ?? "");
  }
  return out;
};

describe("shell namespaces", () => {
  it("cover every menu label, the deploy target's too", () => {
    const missing = NAV.map((item) => item.label.split(".")[0] ?? "").filter(
      (ns) => !(SHELL as string[]).includes(ns),
    );
    expect(missing).toEqual([]);
  });

  it("cover every namespace a shared component reads", () => {
    const missing = [...used()].filter((ns) => {
      if ((SHELL as string[]).includes(ns)) return false;
      const sender = SENT_BY[ns];
      return !sender || !readFileSync(join(process.cwd(), sender), "utf8").includes(`"${ns}"`);
    });
    expect(missing).toEqual([]);
  });
});
