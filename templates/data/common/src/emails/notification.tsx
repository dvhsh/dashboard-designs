/**
 * @file notification.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description A notification by email: its text, already in the recipient's language, and a link to it.
 * @whererun [SERVER]
 */
import { Heading, Text } from "@react-email/components";
import { EmailAction } from "@/emails/action";
import { EmailLayout, mailText } from "@/emails/layout";
import type { EmailText } from "@/lib/mail/text";

/**
 * @param props The notification's text, where it leads, and the recipient's translator and locale.
 */
export const NotificationEmail = ({
  text,
  url,
  t,
  lang,
}: {
  text: string;
  url: string;
  t: EmailText;
  lang: string;
}) => (
  <EmailLayout preview={t("notification.preview", { text })} lang={lang} t={t}>
    <Heading as="h1" style={mailText.heading}>
      {t("notification.heading")}
    </Heading>
    <Text style={mailText.body}>{text}</Text>
    <EmailAction href={url} label={t("notification.action")} t={t} />
  </EmailLayout>
);
