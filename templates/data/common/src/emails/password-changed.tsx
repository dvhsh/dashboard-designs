/**
 * @file password-changed.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The notice after a password change or reset.
 * @whererun [SERVER]
 */

import { Heading, Text } from "@react-email/components";
import { EmailAction } from "@/emails/action";
import { EmailLayout, mailText } from "@/emails/layout";

/** Subject line. */
export const PASSWORD_CHANGED_SUBJECT = "Your password was changed";

/**
 * @param props Where to reset the password if the change was not theirs.
 */
export const PasswordChangedEmail = ({ resetUrl }: { resetUrl: string }) => (
  <EmailLayout preview="Your password was just changed">
    <Heading as="h1" style={mailText.heading}>
      Your password was changed
    </Heading>
    <Text style={mailText.body}>
      The password for this account was just changed, and every other device was signed out.
    </Text>
    <Text style={mailText.body}>If that was not you, reset it now.</Text>
    <EmailAction href={resetUrl} label="Reset password" />
  </EmailLayout>
);
