/**
 * @file theme-switch.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Theme switching: cycles system, light and dark, remembers the choice and
 *   cross-fades the page through a view transition where the browser has one.
 * @whererun [CLIENT]
 */

"use client";

import { useTranslations } from "next-intl";
import { type MouseEvent, useEffect, useState } from "react";
import { Press } from "./press";

/** A theme choice; "system" follows the operating system. */
export type Theme = "system" | "light" | "dark";

const ORDER: Theme[] = ["system", "light", "dark"];
const KEY = "theme";

/**
 * The theme after `theme` in the cycle.
 * @param theme Current choice.
 */
export const nextTheme = (theme: Theme): Theme =>
  ORDER[(ORDER.indexOf(theme) + 1) % ORDER.length] as Theme;

/**
 * Pins `theme` on the document and stores it; "system" removes both.
 * @param theme The choice to apply.
 */
export const applyTheme = (theme: Theme): void => {
  const root = document.documentElement;
  if (theme === "system") delete root.dataset.theme;
  else root.dataset.theme = theme;
  try {
    if (theme === "system") localStorage.removeItem(KEY);
    else localStorage.setItem(KEY, theme);
  } catch {
    // Storage blocked (private mode, sandboxed frame): the choice lasts until reload.
  }
};

/** The pinned theme: ThemeScript has already copied it from storage onto the document. */
const current = (): Theme => {
  const value = document.documentElement.dataset.theme;
  return value === "light" || value === "dark" ? value : "system";
};

/** Button that cycles the colour theme. Pair with ThemeScript so a pinned theme never flashes. */
export const ThemeSwitch = () => {
  const [theme, setTheme] = useState<Theme | null>(null);
  useEffect(() => setTheme(current()), []);
  const t = useTranslations("shell.theme");
  const shown = theme ?? "system";
  const cycle = (event: MouseEvent<HTMLButtonElement>) => {
    const next = nextTheme(shown);
    // The wipe grows from the pointer; from a keyboard press (no pointer), from the button.
    const box = event.currentTarget.getBoundingClientRect();
    const pointer = event.detail > 0;
    const root = document.documentElement.style;
    root.setProperty("--wipe-x", `${pointer ? event.clientX : box.left + box.width / 2}px`);
    root.setProperty("--wipe-y", `${pointer ? event.clientY : box.top + box.height / 2}px`);
    setTheme(next);
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (document.startViewTransition && !still)
      document.startViewTransition(() => applyTheme(next));
    else applyTheme(next);
  };
  return (
    <Press
      activateOn="pointerdown"
      onClick={cycle}
      aria-label={t("label", { current: t(shown), next: t(nextTheme(shown)) })}
      className={`bg-secondary text-secondary-fg h-6 rounded-full px-3 text-sm capitalize transition-opacity ${theme ? "" : "opacity-0"}`}
    >
      {t(shown)}
    </Press>
  );
};
