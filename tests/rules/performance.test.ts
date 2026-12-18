/**
 * @file performance.test.ts
 * @author David Heffler (@dvhsh)
 * @created 2026-12-17
 * @description Tests the performance checks: no fetch in effects, no raw <img>, query functions
 *   take the signal, fill images give sizes, fonts load through next/font, no zod in client bundles.
 * @whererun [SERVER]
 */

import { describe, expect, test } from "vitest";
import {
  checkClientZod,
  checkEffectFetch,
  checkFontLoading,
  checkImgSizes,
  checkQuerySignal,
  checkRawImg,
} from "../../templates/stack/tests/architecture/rules/performance";
import { project } from "../_helpers/project";

const rules = (v: { rule: string }[]) => v.map((x) => x.rule);
const all = (root: string) => [
  ...checkEffectFetch(root),
  ...checkRawImg(root),
  ...checkQuerySignal(root),
  ...checkImgSizes(root),
  ...checkFontLoading(root),
];

describe("performance rules", () => {
  test("the house patterns pass", () => {
    const root = project({
      "src/components/shared/a.tsx": `export const A = () => {
  useEffect(() => { document.title = "x"; }, []);
  const q = useQuery({ queryKey: ["a"], queryFn: ({ signal }) => fetchA(signal), enabled: true });
  return <Img src={pic} alt="" fill sizes="100vw" />;
};`,
      "src/app/x/page.tsx":
        'export const P = () => <Prefetched queries={[{ queryKey: k, queryFn: listActivity }]}><Img src={a} alt="" width={4} height={4} /></Prefetched>;',
      "src/components/ui/avatar.tsx":
        'export const A = () => <img src="x" alt="" />;',
      "src/app/theme.css": "@theme { --font-sans: var(--font-body); }",
      "src/app/fonts.ts": 'import { Inter } from "next/font/google";',
    });
    expect(all(root)).toEqual([]);
  });

  test("fetch inside an effect passes only in src/lib/streaming", () => {
    const body =
      "export const u = () => { useEffect(() => { fetch('/x').then(setX); }, []); };";
    const root = project({
      "src/lib/streaming/use-x.ts": body,
      "src/lib/use-x.ts": body,
      "src/lib/streaming-extra/use-x.ts": body,
    });
    expect(
      checkEffectFetch(root)
        .map((v) => v.path)
        .sort(),
    ).toEqual(["src/lib/streaming-extra/use-x.ts", "src/lib/use-x.ts"]);
    expect(checkEffectFetch(root)[0]?.message).toContain("useEventStream");
  });

  test("fetch inside an effect fails", () => {
    const root = project({
      "src/app/a.tsx":
        "export const A = () => { useEffect(() => { fetch('/x').then(setX); }, []); return null; };",
      "src/app/b.tsx":
        "export const B = () => { useEffect(() => {\n  const run = async () => { await fetch(url(id)); };\n  run();\n}, [id]); return null; };",
    });
    expect(rules(checkEffectFetch(root))).toEqual([
      "effect-fetch",
      "effect-fetch",
    ]);
  });

  test("raw img fails outside ui/", () => {
    const root = project({
      "src/app/a.tsx": 'export const A = () => <img src="/a.png" alt="" />;',
      "src/components/shared/b.tsx":
        '// a raw <img> here would fail\nexport const tip = "use <Img>, not <img>";',
    });
    expect(checkRawImg(root).map((v) => v.path)).toEqual(["src/app/a.tsx"]);
  });

  test("an inline query function must use its signal", () => {
    const root = project({
      "src/app/a.tsx":
        'export const A = () => useQuery({ queryKey: ["a"], queryFn: () => fetch("/a").then((r) => r.json()) });',
      "src/app/b.tsx":
        'export const B = () => useQuery({ queryKey: ["b"], queryFn: async () => {\n  const r = await fetch("/b");\n  return r.json();\n} });',
      "src/app/c.tsx":
        'export const C = () => useQuery({ queryKey: ["c"], queryFn: ({ signal }) => getC(signal) });',
    });
    expect(checkQuerySignal(root).map((v) => v.path)).toEqual([
      "src/app/a.tsx",
      "src/app/b.tsx",
    ]);
  });

  test("fill images need sizes", () => {
    const root = project({
      "src/app/a.tsx":
        'export const A = () => <Img src={a} alt="" fill className="x" />;',
      "src/app/b.tsx":
        'export const B = () => <Img\n  src={b}\n  alt=""\n  fill\n  sizes="50vw"\n/>;',
      "src/app/c.tsx":
        "export const C = () => <Img src={c} alt={`${n} > 1`} fill />;",
    });
    expect(checkImgSizes(root).map((v) => v.path)).toEqual([
      "src/app/a.tsx",
      "src/app/c.tsx",
    ]);
  });

  test("fonts load through next/font", () => {
    const root = project({
      "src/app/x.css": "@font-face { font-family: X; src: url(x.woff2); }",
      "src/app/layout.tsx":
        'export const L = () => <link href="https://fonts.googleapis.com/css2?family=Inter" rel="stylesheet" />;',
    });
    expect(rules(checkFontLoading(root))).toEqual([
      "font-loading",
      "font-loading",
    ]);
  });

  test("edge cases: forwarded context, fill={false}, comments, apostrophes", () => {
    const root = project({
      "src/app/a.tsx":
        'export const A = () => useQuery({ queryKey: ["a"], queryFn: (ctx) => getA(ctx) });',
      "src/app/b.tsx":
        'export const B = () => <Img src={b} alt="" fill={false} width={4} height={4} />;',
      "src/app/c.ts":
        "// we moved off fonts.googleapis.com to next/font\nexport const c = 1;",
    });
    expect(all(root)).toEqual([]);
    const jsx = project({
      "src/app/d.tsx":
        'export const D = () => <div><p>Don\'t</p><img src="/d.png" alt="" /></div>;',
    });
    expect(rules(checkRawImg(jsx))).toEqual(["raw-img"]);
  });

  test("zod reached from a client component fails; types, server actions and dynamic imports pass", () => {
    const root = project({
      "src/components/a.tsx":
        '"use client";\nimport { LIMIT } from "@/lib/schemas";\nexport const A = () => LIMIT;',
      "src/lib/schemas.ts":
        'import { z } from "zod";\nexport const LIMIT = 1;\nexport const s = z.string();',
      "src/components/b.tsx":
        '/** header */\n"use client";\nimport type { T } from "@/lib/schemas";\nimport { type U } from "@/lib/schemas";\nimport { save } from "./actions";\nconst L = () => import("@/lib/schemas");\nexport const B = () => null;',
      "src/components/actions.ts":
        '"use server";\nimport { z } from "zod";\nexport const save = async () => z;',
      "src/lib/server-only.ts":
        'import { z } from "zod";\nexport const s = z.string();',
    });
    expect(checkClientZod(root).map((v) => v.path)).toEqual([
      "src/lib/schemas.ts",
    ]);
  });
});
