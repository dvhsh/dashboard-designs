/**
 * @file change-email.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Sent to the current address when someone asks to move the account to a new one: the change waits for this confirmation.
 * @whererun [SERVER]
 */
import { Heading, Text } from "@react-email/components";
import { EmailAction } from "@/emails/action";
import { EmailLayout, mailText } from "@/emails/layout";
import type { EmailText } from "@/lib/mail/text";

/**
 * @param props The confirm link, the requested address, and the recipient's translator and locale.
 */
export const ChangeEmailEmail = ({
  url,
  newEmail,
  t,
  lang,
}: {
  url: string;
  newEmail: string;
  t: EmailText;
  lang: string;
}) => (
  <EmailLayout preview={t("changeEmail.preview", { newEmail })} lang={lang} t={t}>
    <Heading as="h1" style={mailText.heading}>
      {t("changeEmail.heading")}
    </Heading>
    <Text style={mailText.body}>{t("changeEmail.body", { newEmail })}</Text>
    <Text style={mailText.body}>{t("changeEmail.ifNotYou")}</Text>
    <EmailAction href={url} label={t("changeEmail.action")} t={t} />
  </EmailLayout>
);
