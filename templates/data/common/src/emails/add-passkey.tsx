/**
 * @file add-passkey.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The lost-passkey email: a one-time link to add a new passkey.
 *   i18n-namespace: email
 * @whererun [SERVER]
 */
import { Heading, Text } from "@react-email/components";
import { EmailAction } from "@/emails/action";
import { EmailLayout, mailText } from "@/emails/layout";
import type { EmailText } from "@/lib/mail/text";

/**
 * @param props The link, its lifetime, and the recipient's translator and locale.
 */
export const AddPasskeyEmail = ({
  url,
  minutes,
  t,
  lang,
}: {
  url: string;
  minutes: number;
  t: EmailText;
  lang: string;
}) => (
  <EmailLayout preview={t("addPasskey.preview")} lang={lang} t={t}>
    <Heading as="h1" style={mailText.heading}>
      {t("addPasskey.heading")}
    </Heading>
    <Text style={mailText.body}>{t("addPasskey.body")}</Text>
    <EmailAction href={url} label={t("addPasskey.action")} t={t} />
    <Text style={mailText.muted}>{t("addPasskey.note", { minutes })}</Text>
  </EmailLayout>
);
