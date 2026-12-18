/**
 * @file password-changed.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The notice after a password change or reset.
 *   i18n-namespace: email
 * @whererun [SERVER]
 */
import { Heading, Text } from "@react-email/components";
import { EmailAction } from "@/emails/action";
import { EmailLayout, mailText } from "@/emails/layout";
import type { EmailText } from "@/lib/mail/text";

/**
 * @param props The forgot-password link, and the recipient's translator and locale.
 */
export const PasswordChangedEmail = ({
  resetUrl,
  t,
  lang,
}: {
  resetUrl: string;
  t: EmailText;
  lang: string;
}) => (
  <EmailLayout preview={t("passwordChanged.preview")} lang={lang} t={t}>
    <Heading as="h1" style={mailText.heading}>
      {t("passwordChanged.heading")}
    </Heading>
    <Text style={mailText.body}>{t("passwordChanged.body")}</Text>
    <Text style={mailText.body}>{t("passwordChanged.ifNotYou")}</Text>
    <EmailAction href={resetUrl} label={t("passwordChanged.action")} t={t} />
  </EmailLayout>
);
