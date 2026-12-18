/**
 * @file shortcuts.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Every keyboard shortcut in the app. useShortcut binds only ids listed here, the shortcut sheet lists them all, and the architecture tests fail an id that is missing.
 * @whererun [SHARED]
 */

import type { MessageKey } from "@/i18n/english";

/** One shortcut. `keys` use "Mod" for Command on Apple and Ctrl elsewhere, then one key. */
export type Shortcut = {
  id: string;
  keys: string[];
  /** Message key of what the shortcut does. */
  label: MessageKey;
  /** Message key of the group heading. */
  group: MessageKey;
  /** "palette" shortcuts fire only while the command palette is open. */
  scope: "global" | "palette";
};

export const SHORTCUTS: Shortcut[] = [
  {
    id: "open-palette",
    keys: ["Mod", "K"],
    label: "shell.shortcuts.openPalette",
    group: "shell.shortcuts.groups.navigation",
    scope: "global",
  },
  {
    id: "show-shortcuts",
    keys: ["?"],
    label: "shell.shortcuts.show",
    group: "shell.shortcuts.groups.help",
    scope: "global",
  },
  {
    id: "refresh-activity",
    keys: ["Alt", "R"],
    label: "shell.shortcuts.refreshActivity",
    group: "shell.shortcuts.groups.overview",
    scope: "global",
  },
];
