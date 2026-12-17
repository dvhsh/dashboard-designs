/**
 * @file reset-password.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The password reset email.
 * @whererun [SERVER]
 */

import { Heading, Text } from "@react-email/components";
import { EmailAction } from "@/emails/action";
import { EmailLayout, mailText } from "@/emails/layout";

/** Subject line. */
export const RESET_SUBJECT = "Reset your password";

/**
 * @param props The reset link and how many minutes it works.
 */
export const ResetPasswordEmail = ({ url, minutes }: { url: string; minutes: number }) => (
  <EmailLayout preview="Choose a new password">
    <Heading as="h1" style={mailText.heading}>
      Reset your password
    </Heading>
    <Text style={mailText.body}>Someone asked to reset the password for this email.</Text>
    <EmailAction href={url} label="Choose a new password" />
    <Text style={mailText.muted}>
      The link works once, for {minutes} minutes. If you did not ask, your password stays as it is.
    </Text>
  </EmailLayout>
);
