/**
 * @file action.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description A button with the same link printed under it, for clients that block buttons.
 * @whererun [SERVER]
 */

import { Button, Link, Section, Text } from "@react-email/components";
import { mailText } from "@/emails/layout";

/**
 * The one call to action in an email.
 * @param props The link and the button label.
 */
export const EmailAction = ({ href, label }: { href: string; label: string }) => (
  <Section style={{ margin: "8px 0 20px" }}>
    <Button href={href} style={mailText.button}>
      {label}
    </Button>
    <Text style={{ ...mailText.muted, margin: "16px 0 0" }}>
      Or paste this link into your browser:{" "}
      <Link href={href} style={mailText.link}>
        {href}
      </Link>
    </Text>
  </Section>
);
