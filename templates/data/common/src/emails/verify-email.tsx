/**
 * @file verify-email.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The email address check, sent when REQUIRE_EMAIL_VERIFICATION is on.
 * @whererun [SERVER]
 */

import { Heading, Text } from "@react-email/components";
import { EmailAction } from "@/emails/action";
import { EmailLayout, mailText } from "@/emails/layout";

/** Subject line. */
export const VERIFY_SUBJECT = "Confirm your email";

/**
 * @param props The verification link and how many hours it works.
 */
export const VerifyEmail = ({ url, hours }: { url: string; hours: number }) => (
  <EmailLayout preview="Confirm your email to finish signing up">
    <Heading as="h1" style={mailText.heading}>
      Confirm your email
    </Heading>
    <Text style={mailText.body}>Confirm this address to finish setting up your account.</Text>
    <EmailAction href={url} label="Confirm email" />
    <Text style={mailText.muted}>The link works for {hours} hours.</Text>
  </EmailLayout>
);
