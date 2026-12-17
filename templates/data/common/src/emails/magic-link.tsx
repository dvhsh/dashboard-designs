/**
 * @file magic-link.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The sign-in link email: one click signs in, once, for a few minutes.
 * @whererun [SERVER]
 */

import { Heading, Text } from "@react-email/components";
import { EmailAction } from "@/emails/action";
import { EmailLayout, mailText } from "@/emails/layout";

/** Subject line. */
export const MAGIC_LINK_SUBJECT = "Your sign-in link";

/**
 * @param props The link and how many minutes it works.
 */
export const MagicLinkEmail = ({ url, minutes }: { url: string; minutes: number }) => (
  <EmailLayout preview="Sign in with one click">
    <Heading as="h1" style={mailText.heading}>
      Sign in
    </Heading>
    <Text style={mailText.body}>Someone asked to sign in to the account for this email.</Text>
    <EmailAction href={url} label="Sign in" />
    <Text style={mailText.muted}>
      The link works once, for {minutes} minutes. If you did not ask, ignore this email: nobody can
      sign in without it.
    </Text>
  </EmailLayout>
);
