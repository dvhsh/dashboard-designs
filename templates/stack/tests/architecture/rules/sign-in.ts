/**
 * @file sign-in.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Sign-in checks: SIGN_IN in src/constants/auth.ts leaves at least one way in on, and
 * TOTP only with passwords.
 * @whererun [SERVER]
 */

import { existsSync } from "node:fs";
import { join } from "node:path";
import { violation } from "./design";
import { read, stripComments, type Violation } from "./files";

const FILE = "src/constants/auth.ts";

/** `SIGN_IN ... = { ... }`, the object literal's body. */
const LITERAL = /\bSIGN_IN\b[^=]*=\s*\{([^}]*)\}/;

/**
 * With password, passkey and magicLink all off nobody can sign in (TOTP is a second factor, not a
 * way in). TOTP also needs passwords on (dashboard-auth-methods).
 * @param root Project root.
 */
export const checkSignInMethods = (root: string): Violation[] => {
  const body = existsSync(join(root, FILE))
    ? LITERAL.exec(stripComments(read(root, FILE)))?.[1]
    : undefined;
  if (body === undefined)
    return [violation("sign-in-methods", FILE, "SIGN_IN not found: export the methods object")];
  const on = (key: string) => new RegExp(`\\b${key}\\s*:\\s*(true|"[a-z]+")`).test(body);
  const found: Violation[] = [];
  if (!["password", "passkey", "magicLink"].some(on))
    found.push(
      violation("sign-in-methods", FILE, "every way in is off in SIGN_IN: nobody can sign in"),
    );
  if (on("totp") && !on("password"))
    found.push(
      violation(
        "sign-in-methods",
        FILE,
        "totp needs password on: better-auth enables TOTP with a password",
      ),
    );
  return found;
};
