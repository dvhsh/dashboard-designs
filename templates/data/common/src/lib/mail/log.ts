/**
 * @file log.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The dev mailer: logs who would get what, never the body (it holds tokens).
 * @whererun [SERVER]
 */

import type { Mailer } from "@/lib/mail/types";
import type { Logger } from "@/lib/observability/types";

/**
 * A mailer that logs the recipient's domain and the subject, and points at the preview page.
 * @param logger Where to log.
 */
export const logMailer = (logger: Pick<Logger, "info">): Mailer => ({
  name: "log",
  send: async ({ to, subject }) => {
    logger.info(
      { mail: { domain: to.split("@")[1] ?? "", subject } },
      "mail not sent (no RESEND_API_KEY): preview templates at /dev/emails",
    );
    return { id: "log" };
  },
});
