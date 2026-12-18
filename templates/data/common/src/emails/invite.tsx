/**
 * @file invite.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The invite email: an admin's one-time link to make an account.
 *   i18n-namespace: email
 * @whererun [SERVER]
 */
import { Heading, Text } from "@react-email/components";
import { PWA_APP } from "@/constants/pwa";
import { EmailAction } from "@/emails/action";
import { EmailLayout, mailText } from "@/emails/layout";
import type { EmailText } from "@/lib/mail/text";

/**
 * @param props The invite link, who sent it, when it stops working (a readable date), and the
 *   recipient's translator and locale.
 */
export const InviteEmail = ({
  url,
  inviter,
  expires,
  t,
  lang,
}: {
  url: string;
  inviter: string;
  expires: string;
  t: EmailText;
  lang: string;
}) => (
  <EmailLayout preview={t("invite.preview", { inviter, app: PWA_APP.name })} lang={lang} t={t}>
    <Heading as="h1" style={mailText.heading}>
      {t("invite.heading")}
    </Heading>
    <Text style={mailText.body}>{t("invite.body", { inviter, app: PWA_APP.name })}</Text>
    <EmailAction href={url} label={t("invite.action")} t={t} />
    <Text style={mailText.muted}>{t("invite.note", { expires })}</Text>
  </EmailLayout>
);
