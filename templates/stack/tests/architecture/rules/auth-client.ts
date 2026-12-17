/**
 * @file auth-client.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Auth client checks: better-auth's browser client lives in one file
 * (dashboard-auth-methods).
 * @whererun [SERVER]
 */

import { code, violation } from "./design";
import { read, stripComments, type Violation } from "./files";

const CLIENT = "src/lib/auth/client.ts";

/** Static, dynamic and require imports of the browser client entry points. */
const BROWSER =
  /(?:from\s*|import\s*\(?\s*|require\s*\(\s*)["'](?:better-auth\/(?:client|react)|@better-auth\/[\w-]+\/client)["']/;

/**
 * Only the auth client imports better-auth's browser entry points. Everything but the WebAuthn
 * ceremonies goes through server actions, so the client stays small.
 * @param root Project root.
 */
export const checkAuthClientImports = (root: string): Violation[] =>
  code(root).flatMap((file) =>
    file !== CLIENT && BROWSER.test(stripComments(read(root, file)))
      ? [
          violation(
            "auth-client-imports",
            file,
            `better-auth browser client outside ${CLIENT}: use its helpers`,
          ),
        ]
      : [],
  );
