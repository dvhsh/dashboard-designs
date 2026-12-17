/**
 * @file errors.test.ts
 * @author David Heffler (@dvhsh)
 * @created 2026-12-16
 * @description Tests the swallowed-error, console and arrow-function rules.
 * @whererun [SERVER]
 */

import { describe, expect, test } from "vitest";
import {
  checkArrowFunctions,
  checkNoConsole,
  checkSwallowedErrors,
} from "../../templates/stack/tests/architecture/rules/errors";
import { project } from "../_helpers/project";

const one = (body: string) =>
  checkSwallowedErrors(project({ "src/lib/x.ts": body }));

describe("checkSwallowedErrors", () => {
  test("empty catch fails", () => {
    expect(one("try { a(); } catch {}")[0]?.rule).toBe("swallowed-errors");
    expect(one("try { a(); } catch (e) {\n}")).toHaveLength(1);
  });

  test("catch with reason comment passes", () => {
    expect(one("try { a(); } catch {\n  // optional cache warm-up\n}")).toEqual(
      [],
    );
    expect(
      one("try { a(); } catch { /* telemetry must never break a page */ }"),
    ).toEqual([]);
    expect(
      one("try { a(); } catch {} // telemetry must never break a page"),
    ).toEqual([]);
  });

  test("typed catch, two-line promise catch and unrelated comment above still fail", () => {
    expect(one("try { a(); } catch (e: unknown) {}")).toHaveLength(1);
    expect(one("await f().catch(() => {\n});")).toHaveLength(1);
    expect(one("// load the user\ntry { a(); } catch {}")).toHaveLength(1);
  });

  test("promise catch returning null fails", () => {
    expect(one("await f().catch(() => null);")[0]?.message).toMatch(/line 1/);
    expect(one("await f().catch(() => {});")).toHaveLength(1);
    expect(one("await f().catch((err) => log(err));")).toEqual([]);
  });

  test("catch that handles the error passes", () => {
    expect(one("try { a(); } catch (e) {\n  report(e);\n}")).toEqual([]);
  });
});

describe("checkNoConsole", () => {
  test("console.log fails", () => {
    const [v] = checkNoConsole(project({ "src/lib/x.ts": "console.log(1);" }));
    expect(v?.rule).toBe("no-console");
  });

  test("console in a comment or string passes", () => {
    expect(
      checkNoConsole(
        project({
          "src/lib/x.ts": `// console.log(1)\nconst s = "console.log";`,
        }),
      ),
    ).toEqual([]);
  });
});

describe("checkArrowFunctions", () => {
  test("flags function declarations and expressions in src and tests", () => {
    const found = checkArrowFunctions(
      project({
        "src/lib/a.ts": "export function a() {}",
        "src/lib/b.ts": "const b = async function () {};",
        "tests/c.test.ts": "function helper<T>(x: T) { return x; }",
      }),
    );
    expect(found.map((v) => v.path)).toEqual([
      "src/lib/a.ts",
      "src/lib/b.ts",
      "tests/c.test.ts",
    ]);
  });

  test("allows arrows, generators, comments and the word in strings", () => {
    expect(
      checkArrowFunctions(
        project({
          "src/lib/a.ts": [
            "// function old() {}",
            "export const a = () => 1;",
            'const msg = "put it inside each function and go";',
            "function* gen() { yield 1; }",
          ].join("\n"),
        }),
      ),
    ).toEqual([]);
  });
});
