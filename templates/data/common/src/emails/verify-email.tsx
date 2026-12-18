/**
 * @file verify-email.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The email address check, sent when REQUIRE_EMAIL_VERIFICATION is on.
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
export const VerifyEmail = ({
  url,
  hours,
  t,
  lang,
}: {
  url: string;
  hours: number;
  t: EmailText;
  lang: string;
}) => (
  <EmailLayout preview={t("verify.preview")} lang={lang} t={t}>
    <Heading as="h1" style={mailText.heading}>
      {t("verify.heading")}
    </Heading>
    <Text style={mailText.body}>{t("verify.body")}</Text>
    <EmailAction href={url} label={t("verify.action")} t={t} />
    <Text style={mailText.muted}>{t("verify.note", { hours })}</Text>
  </EmailLayout>
);
