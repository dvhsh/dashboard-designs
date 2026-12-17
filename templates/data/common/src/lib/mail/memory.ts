/**
 * @file memory.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description A mailer that keeps every message in a list. For tests.
 * @whererun [SERVER]
 */

import type { Mailer, MailMessage } from "@/lib/mail/types";

/** A memory mailer and what it has sent, oldest first. */
export type MemoryMailer = Mailer & { sent: MailMessage[] };

/**
 * A mailer that records instead of sending.
 * @param fail When set, every send throws this error (to test failure paths).
 */
export const memoryMailer = (fail?: Error): MemoryMailer => {
  const sent: MailMessage[] = [];
  return {
    name: "memory",
    sent,
    send: async (message) => {
      if (fail) throw fail;
      sent.push(message);
      return { id: `memory-${sent.length}` };
    },
  };
};
