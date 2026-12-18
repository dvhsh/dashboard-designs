/**
 * @file command-button.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Opens the command palette from the page, for touch screens and anyone who does not
 *   know the shortcut. Shows the shortcut's keys for this platform.
 * @whererun [CLIENT]
 */

"use client";

import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { Press } from "@/components/shared/motion/press";
import { SHORTCUTS } from "@/constants/shortcuts";
import { formatChord, isApple } from "@/lib/command/chord";

/** The window event the palette listens for. */
export const OPEN_PALETTE_EVENT = "command:open";

const KEYS = SHORTCUTS.find((s) => s.id === "open-palette")?.keys ?? [];

/** A search-style button that opens the palette. */
export const CommandButton = () => {
  // The platform is known only in the browser; the server renders the non-Apple keys.
  const t = useTranslations("shell.palette");
  const [apple, setApple] = useState(false);
  useEffect(() => setApple(isApple(navigator)), []);
  return (
    <Press
      activateOn="pointerdown"
      onClick={() => window.dispatchEvent(new Event(OPEN_PALETTE_EVENT))}
      className="rounded-2 text-muted-fg flex items-center gap-3 border px-3 py-1 text-sm"
    >
      <span>{t("open")}</span>
      <kbd className="font-sans text-xs">{formatChord(KEYS, apple)}</kbd>
    </Press>
  );
};
