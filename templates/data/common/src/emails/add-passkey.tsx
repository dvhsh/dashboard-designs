/**
 * @file add-passkey.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The lost-passkey email: a one-time link to add a new passkey.
 * @whererun [SERVER]
 */

import { Heading, Text } from "@react-email/components";
import { EmailAction } from "@/emails/action";
import { EmailLayout, mailText } from "@/emails/layout";

/** Subject line. */
export const ADD_PASSKEY_SUBJECT = "Add a new passkey";

/**
 * @param props The link and how many minutes it works.
 */
export const AddPasskeyEmail = ({ url, minutes }: { url: string; minutes: number }) => (
  <EmailLayout preview="Add a passkey to get back in">
    <Heading as="h1" style={mailText.heading}>
      Add a new passkey
    </Heading>
    <Text style={mailText.body}>Someone asked for a way back into the account for this email.</Text>
    <EmailAction href={url} label="Add a passkey" />
    <Text style={mailText.muted}>
      The link works once, for {minutes} minutes. If you did not ask, ignore this email. Your
      passkeys stay as they are.
    </Text>
  </EmailLayout>
);
