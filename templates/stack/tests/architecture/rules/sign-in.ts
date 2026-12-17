/**
 * @file sign-in.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Sign-in checks: SIGN_IN in src/constants/auth.ts leaves at least one method on.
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
 * With every method off nobody can sign in, so the switch must keep one on (dashboard-auth-methods).
 * @param root Project root.
 */
export const checkSignInMethods = (root: string): Violation[] => {
  const body = existsSync(join(root, FILE))
    ? LITERAL.exec(stripComments(read(root, FILE)))?.[1]
    : undefined;
  if (body === undefined)
    return [violation("sign-in-methods", FILE, "SIGN_IN not found: export the methods object")];
  return /:\s*true\b/.test(body)
    ? []
    : [violation("sign-in-methods", FILE, "every method in SIGN_IN is off: nobody can sign in")];
};
