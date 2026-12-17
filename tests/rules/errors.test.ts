/**
 * @file errors.test.ts
 * @author David Heffler (@dvhsh)
 * @created 2026-12-16
 * @description Tests the swallowed-error and console rules.
 * @whererun [SERVER]
 */

import { describe, expect, test } from "vitest";
import {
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
