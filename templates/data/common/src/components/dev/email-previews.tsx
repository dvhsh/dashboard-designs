/**
 * @file email-previews.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Every email template rendered with sample data, each in a sandboxed frame.
 *   i18n-ignore-file: dev-only email preview page; it renders the emails, which translate themselves.
 * @whererun [SERVER]
 */

import { env } from "@/lib/env";
import { sampleMails } from "@/lib/mail/messages";
import { renderMail } from "@/lib/mail/send";

/** One section per template: name, subject, the email as a client would show it. */
export const EmailPreviews = async () => {
  const mails = await Promise.all(
    sampleMails(env.APP_URL).map(async (mail) => ({ ...mail, ...(await renderMail(mail.react)) })),
  );
  return (
    <>
      {mails.map((mail) => (
        <section key={mail.template} className="flex flex-col gap-2">
          <h2 className="text-lg font-semibold">
            <code>{mail.template}</code>
          </h2>
          <p className="text-muted-fg text-sm">Subject: {mail.subject}</p>
          <iframe
            title={`${mail.template} email`}
            srcDoc={mail.html}
            sandbox=""
            className="concentric h-svh w-full border"
          />
        </section>
      ))}
    </>
  );
};
