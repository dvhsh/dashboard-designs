/**
 * @file shortcuts.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Every keyboard shortcut in the app. useShortcut binds only ids listed here, the shortcut sheet lists them all, and the architecture tests fail an id that is missing.
 * @whererun [SHARED]
 */

/** One shortcut. `keys` use "Mod" for Command on Apple and Ctrl elsewhere, then one key. */
export type Shortcut = {
  id: string;
  keys: string[];
  label: string;
  group: string;
  /** "palette" shortcuts fire only while the command palette is open. */
  scope: "global" | "palette";
};

export const SHORTCUTS: Shortcut[] = [
  {
    id: "open-palette",
    keys: ["Mod", "K"],
    label: "Open command palette",
    group: "Navigation",
    scope: "global",
  },
  { id: "show-shortcuts", keys: ["?"], label: "Show shortcuts", group: "Help", scope: "global" },
  {
    id: "refresh-activity",
    keys: ["Alt", "R"],
    label: "Refresh activity",
    group: "Overview",
    scope: "global",
  },
];
