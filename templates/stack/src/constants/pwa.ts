/**
 * @file pwa.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The installed app's name and color, read by the manifest and the service worker's offline page.
 * @whererun [SHARED]
 */

/** What the manifest and the offline page need to know about the app. */
export type PwaApp = {
  /** Full name, shown on the install prompt. */
  name: string;
  /** Home-screen label, 12 characters or fewer. */
  shortName: string;
  /** One sentence for the install prompt. */
  description: string;
  /** Page background, used for the splash screen, the title bar and the offline page. */
  color: string;
};

/** This app. The color matches the light theme's page background (`--color-surface-0` in theme.css). */
export const PWA_APP: PwaApp = {
  name: "{{name}}",
  shortName: "{{name}}".slice(0, 12),
  description: "{{description}}",
  color: "#f9fafb",
};
