/**
 * @file invite.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The invite email: an admin's one-time link to make an account.
 * @whererun [SERVER]
 */

import { Heading, Text } from "@react-email/components";
import { PWA_APP } from "@/constants/pwa";
import { EmailAction } from "@/emails/action";
import { EmailLayout, mailText } from "@/emails/layout";

/** Subject line. */
export const INVITE_SUBJECT = `You're invited to ${PWA_APP.name}`;

/**
 * @param props The invite link, who sent it, and when it stops working (a readable date).
 */
export const InviteEmail = ({
  url,
  inviter,
  expires,
}: {
  url: string;
  inviter: string;
  expires: string;
}) => (
  <EmailLayout preview={`${inviter} invited you to ${PWA_APP.name}`}>
    <Heading as="h1" style={mailText.heading}>
      You're invited
    </Heading>
    <Text style={mailText.body}>
      {inviter} invited you to {PWA_APP.name}. Make your account with the link below.
    </Text>
    <EmailAction href={url} label="Make your account" />
    <Text style={mailText.muted}>The link works once, until {expires}.</Text>
  </EmailLayout>
);
