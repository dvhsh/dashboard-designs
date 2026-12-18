/**
 * @file workspace-invite.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description An invitation to join a workspace: who invited, which workspace, and the link to accept.
 * @whererun [SERVER]
 */
import { Heading, Text } from "@react-email/components";
import { EmailAction } from "@/emails/action";
import { EmailLayout, mailText } from "@/emails/layout";
import type { EmailText } from "@/lib/mail/text";

/**
 * @param props The invitation link, the workspace and inviter names, and the recipient's translator and locale.
 */
export const WorkspaceInviteEmail = ({
  url,
  workspace,
  inviter,
  t,
  lang,
}: {
  url: string;
  workspace: string;
  inviter: string;
  t: EmailText;
  lang: string;
}) => (
  <EmailLayout preview={t("workspaceInvite.preview", { workspace })} lang={lang} t={t}>
    <Heading as="h1" style={mailText.heading}>
      {t("workspaceInvite.heading", { workspace })}
    </Heading>
    <Text style={mailText.body}>{t("workspaceInvite.body", { workspace, inviter })}</Text>
    <EmailAction href={url} label={t("workspaceInvite.action")} t={t} />
  </EmailLayout>
);
