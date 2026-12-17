/**
 * @file layout.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The frame every email shares: app name, one 560 px column, theme colours, footer.
 * @whererun [SERVER]
 */

import { Body, Container, Head, Hr, Html, Preview, Section, Text } from "@react-email/components";
import type { CSSProperties, ReactNode } from "react";
import { PWA_APP } from "@/constants/pwa";
import { MAIL_COLORS, MAIL_FONT } from "@/lib/mail/theme";

/** Shared text styles for templates. */
export const mailText = {
  body: {
    color: MAIL_COLORS["dominant-fg"],
    fontSize: "15px",
    lineHeight: "24px",
    margin: "0 0 16px",
  },
  muted: {
    color: MAIL_COLORS["muted-fg"],
    fontSize: "13px",
    lineHeight: "20px",
    margin: "0 0 12px",
  },
  heading: {
    color: MAIL_COLORS["dominant-fg"],
    fontSize: "20px",
    fontWeight: 600,
    lineHeight: "28px",
    margin: "0 0 16px",
  },
  button: {
    backgroundColor: MAIL_COLORS.accent,
    borderRadius: "8px",
    color: MAIL_COLORS["accent-fg"],
    display: "inline-block",
    fontSize: "15px",
    fontWeight: 600,
    padding: "12px 20px",
    textDecoration: "none",
  },
  link: { color: MAIL_COLORS.accent, wordBreak: "break-all" },
} satisfies Record<string, CSSProperties>;

/**
 * The email frame.
 * @param props `preview` is the inbox snippet; `children` the message.
 */
export const EmailLayout = ({ preview, children }: { preview: string; children: ReactNode }) => (
  <Html lang="en">
    <Head />
    <Preview>{preview}</Preview>
    <Body style={{ backgroundColor: MAIL_COLORS["surface-0"], fontFamily: MAIL_FONT, margin: 0 }}>
      <Container style={{ maxWidth: "560px", padding: "32px 16px" }}>
        <Text style={{ ...mailText.muted, fontWeight: 600, margin: "0 0 16px" }}>
          {PWA_APP.name}
        </Text>
        <Section
          style={{
            backgroundColor: MAIL_COLORS["surface-1"],
            border: `1px solid ${MAIL_COLORS.border}`,
            borderRadius: "12px",
            padding: "28px",
          }}
        >
          {children}
        </Section>
        <Hr style={{ borderColor: MAIL_COLORS.border, margin: "24px 0 12px" }} />
        <Text style={mailText.muted}>
          You got this because of an action on {PWA_APP.name}. If it was not you, you can ignore it.
        </Text>
      </Container>
    </Body>
  </Html>
);
