/**
 * @file magic-link.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The sign-in link email: one click signs in, once, for a few minutes.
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
export const MagicLinkEmail = ({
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
  <EmailLayout preview={t("magicLink.preview")} lang={lang} t={t}>
    <Heading as="h1" style={mailText.heading}>
      {t("magicLink.heading")}
    </Heading>
    <Text style={mailText.body}>{t("magicLink.body")}</Text>
    <EmailAction href={url} label={t("magicLink.action")} t={t} />
    <Text style={mailText.muted}>{t("magicLink.note", { minutes })}</Text>
  </EmailLayout>
);
