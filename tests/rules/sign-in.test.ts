/**
 * @file sign-in.test.ts
 * @author David Heffler (@dvhsh)
 * @created 2026-12-17
 * @description Tests the sign-in-methods rule: SIGN_IN must leave at least one method on.
 * @whererun [SERVER]
 */

import { describe, expect, test } from "vitest";
import { checkSignInMethods } from "../../templates/stack/tests/architecture/rules/sign-in";
import { project } from "../_helpers/project";

const FILE = "src/constants/auth.ts";
const with_ = (body: string) =>
  project({ [FILE]: `export const SIGN_IN: SignInMethods = ${body};\n` });

describe("sign-in-methods rule", () => {
  test("one method on passes", () => {
    expect(
      checkSignInMethods(with_("{ password: true, passkey: false }")),
    ).toEqual([]);
    expect(
      checkSignInMethods(with_("{ password: false, passkey: true }")),
    ).toEqual([]);
  });

  test("every method off fails", () => {
    const found = checkSignInMethods(
      with_("{\n  password: false,\n  passkey: false,\n}"),
    );
    expect(found.map((v) => v.rule)).toEqual(["sign-in-methods"]);
  });

  test("a magic link alone is a way in", () => {
    expect(
      checkSignInMethods(
        with_(
          "{ password: false, passkey: false, magicLink: true, totp: false }",
        ),
      ),
    ).toEqual([]);
  });

  test("totp is not a way in", () => {
    const found = checkSignInMethods(
      with_(
        '{ password: false, passkey: false, magicLink: false, totp: "required" }',
      ),
    );
    expect(found.map((v) => v.rule)).toContain("sign-in-methods");
  });

  test("totp with passwords off fails", () => {
    const found = checkSignInMethods(
      with_(
        '{ password: false, passkey: true, magicLink: false, totp: "optional" }',
      ),
    );
    expect(found.map((v) => v.message).join()).toMatch(/password/);
  });

  test("totp with passwords on passes", () => {
    expect(
      checkSignInMethods(
        with_(
          '{ password: true, passkey: false, magicLink: false, totp: "admins" }',
        ),
      ),
    ).toEqual([]);
  });

  test("a missing SIGN_IN fails", () => {
    expect(
      checkSignInMethods(project({ [FILE]: "export const X = 1;\n" })),
    ).toHaveLength(1);
  });
});
