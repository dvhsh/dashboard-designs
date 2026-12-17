/**
 * @file log.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The dev mailer: logs who would get what, never the body (it holds tokens).
 * @whererun [SERVER]
 */

import type { Mailer } from "@/lib/mail/types";
import type { Logger } from "@/lib/observability/types";

const LINK = /https?:\/\/\S+/;

/**
 * A mailer that logs the recipient's domain and the subject, and points at the preview page.
 * @param logger Where to log.
 * @param options `showLinks` (dev only: links carry tokens) also logs the first link, so a reset
 *   or an invite can be finished without a key.
 */
export const logMailer = (
  logger: Pick<Logger, "info">,
  { showLinks = false }: { showLinks?: boolean } = {},
): Mailer => ({
  name: "log",
  send: async ({ to, subject, text }) => {
    const link = showLinks ? LINK.exec(text)?.[0] : undefined;
    logger.info(
      { mail: { domain: to.split("@")[1] ?? "", subject, ...(link ? { link } : {}) } },
      "mail not sent (no RESEND_API_KEY): preview templates at /dev/emails",
    );
    return { id: "log" };
  },
});
