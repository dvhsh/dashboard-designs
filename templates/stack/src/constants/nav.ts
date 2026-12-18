/**
 * @file nav.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The app's pages, as the command palette and the app shell list them. Every href must match a page route (architecture tests).
 * @whererun [SHARED]
 */

import { TARGET_NAV } from "@/constants/target-nav";
import type { MessageKey } from "@/i18n/english";
import type { AppPath } from "@/i18n/navigation";

/**
 * One page the palette can open. `label` and `keywords` are message keys; `keywords` names a
 * space-separated list of words that match searches the label does not contain. `tab` puts it in
 * the phone tab bar (the first four count). `children` are pages below it: the sidebar lists them
 * under it, the phone drawer opens them as a second layer.
 */
export type NavItem = {
  href: AppPath;
  label: MessageKey;
  keywords?: MessageKey;
  tab?: boolean;
  children?: NavItem[];
};

export const NAV: NavItem[] = [
  { href: "/overview", label: "nav.overview", tab: true },
  { href: "/records", label: "nav.records", keywords: "nav.keywords.records", tab: true },
  {
    href: "/settings",
    label: "nav.settings",
    keywords: "nav.keywords.settings",
    tab: true,
    children: [
      { href: "/settings/security", label: "nav.security" },
      { href: "/settings/workspace", label: "nav.workspace" },
      { href: "/settings/webhooks", label: "nav.webhooks" },
    ],
  },
  { href: "/help", label: "nav.help", keywords: "nav.keywords.help", tab: true },
  ...TARGET_NAV,
];

/** Where a page outside NAV is linked from. `link` is the exact text `file` must hold (default `href="<route>"`); dynamic routes need it. */
export type ParentLink = { parent: string; file: string; link?: string };

/**
 * Pages outside NAV, keyed by route (`/records/[id]`), with the file that links to them. The
 * reachability check fails a page in neither table and an entry whose page, file or link is gone.
 * Write `link` in double quotes; keep each entry a plain object literal.
 */
export const PARENT_LINKED: Record<string, ParentLink> = {
  // The motion gallery: off unless MOTION_GALLERY=true; the bench visits it.
  "/motion": { parent: "bench", file: "bench/lib/routes.ts", link: "/motion" },
  // Help pages: listed on the help index.
  // Legal mode: re-acceptance, reached by the dashboard's legal check.
  "/legal/accept": {
    parent: "/overview",
    file: "src/components/legal/legal-check.tsx",
    link: "/legal/accept",
  },
  // Legal mode: linked from the app shell footer and the cookie banner.
  "/legal/[slug]": {
    parent: "/overview",
    file: "src/components/shared/legal/legal-links.tsx",
    link: "`/legal/${p.slug}`",
  },
  "/help/[slug]": {
    parent: "/help",
    file: "src/app/[locale]/(dashboard)/help/page.tsx",
    link: "`/help/${page.slug}`",
  },
  // The accessibility statement: linked from the sidebar and drawer footers (and the sign-in card).
  "/accessibility": { parent: "/overview", file: "src/components/shared/app-shell.tsx" },
  // Signed-out pages link to each other; the proxy sends every signed-out visitor to sign-in.
  "/sign-in": { parent: "/register", file: "src/app/[locale]/(auth)/register/page.tsx" },
  "/register": { parent: "/sign-in", file: "src/app/[locale]/(auth)/sign-in/page.tsx" },
  "/forgot-password": { parent: "/sign-in", file: "src/app/[locale]/(auth)/sign-in/page.tsx" },
  // Reset links are mailed; the forgot-password page sends them.
  "/reset-password": {
    parent: "/forgot-password",
    file: "src/lib/mail/messages.ts",
    link: "`/reset-password?token=",
  },
  "/lost-passkey": { parent: "/sign-in", file: "src/app/[locale]/(auth)/sign-in/page.tsx" },
  // Add-a-passkey links are mailed; the lost-passkey page sends them.
  "/add-passkey": {
    parent: "/lost-passkey",
    file: "src/lib/mail/messages.ts",
    link: "`/add-passkey?token=",
  },
  // The sign-in form sends an account with TOTP on here.
  "/verify-2fa": {
    parent: "/sign-in",
    file: "src/app/[locale]/(auth)/actions.ts",
    link: "`/verify-2fa?next=",
  },
  // The dashboard's TOTP gate sends an account the policy holds here.
  "/setup-2fa": {
    parent: "/overview",
    file: "src/components/auth/totp-check.tsx",
    link: "/setup-2fa",
  },
  // Dev only: the log mailer points here instead of sending.
  "/dev/emails": { parent: "/overview", file: "src/lib/mail/log.ts", link: "/dev/emails" },
  "/settings/security": { parent: "/settings", file: "src/components/settings/settings-body.tsx" },
  // The workspace switcher links to the active workspace's projects; settings to its members.
  "/projects": { parent: "/overview", file: "src/components/workspaces/workspace-switcher.tsx" },
  "/settings/workspace": { parent: "/settings", file: "src/components/settings/settings-body.tsx" },
  "/settings/webhooks": {
    parent: "/settings",
    file: "src/components/workspaces/projects-body.tsx",
  },
  // Workspace invitations arrive by mail.
  "/workspace-invite": {
    parent: "/settings",
    file: "src/lib/auth/auth.ts",
    link: "/workspace-invite?id=",
  },
  // The bell in the app shell links here on every page.
  "/notifications": { parent: "/overview", file: "src/components/shared/notification-bell.tsx" },
  // Invite links are made in settings and copied out by an admin.
  "/invite": {
    parent: "/settings",
    file: "src/app/[locale]/(dashboard)/settings/actions.ts",
    link: "`/invite?token=",
  },
};
