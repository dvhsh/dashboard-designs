/**
 * @file mail.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Mail checks: the resend SDK stays behind the Mailer interface (dashboard-email).
 * @whererun [SERVER]
 */

import { code, violation } from "./design";
import { read, stripComments, type Violation } from "./files";

const PROVIDER = "src/lib/mail/resend.ts";

/** `from "resend"`, `import "resend"`, `import("resend")`, `require("resend")`, subpaths too. */
const RESEND = /(?:from\s*|import\s*\(?\s*|require\s*\(\s*)["']resend(?:\/[\w-]+)*["']/;

/**
 * Only the Resend provider imports the SDK; the app sends through `sendMail` and a `Mailer`, so
 * swapping providers touches one file.
 * @param root Project root.
 */
export const checkMailImports = (root: string): Violation[] =>
  code(root).flatMap((file) =>
    file !== PROVIDER && RESEND.test(stripComments(read(root, file)))
      ? [violation("mail-imports", file, `resend outside ${PROVIDER}: send through sendMail`)]
      : [],
  );
