/**
 * @file action.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description A button with the same link printed under it, for clients that block buttons.
 *   i18n-namespace: email
 * @whererun [SERVER]
 */

import { Button, Link, Section, Text } from "@react-email/components";
import { mailText } from "@/emails/layout";
import type { EmailText } from "@/lib/mail/text";

/**
 * The one call to action in an email.
 * @param props The link and the button label.
 */
export const EmailAction = ({ href, label, t }: { href: string; label: string; t: EmailText }) => (
  <Section style={{ margin: "8px 0 20px" }}>
    <Button href={href} style={mailText.button}>
      {label}
    </Button>
    <Text style={{ ...mailText.muted, margin: "16px 0 0" }}>
      {t("paste")}{" "}
      <Link href={href} style={mailText.link}>
        {href}
      </Link>
    </Text>
  </Section>
);
