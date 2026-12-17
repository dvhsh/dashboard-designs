/**
 * @file theme-switch.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Theme switching: cycles system, light and dark, remembers the choice and
 *   cross-fades the page through a view transition where the browser has one.
 * @whererun [CLIENT]
 */

"use client";

import { useEffect, useState } from "react";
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
  if (theme === "system") {
    delete root.dataset.theme;
    localStorage.removeItem(KEY);
  } else {
    root.dataset.theme = theme;
    localStorage.setItem(KEY, theme);
  }
};

const stored = (): Theme => {
  const value = localStorage.getItem(KEY);
  return value === "light" || value === "dark" ? value : "system";
};

/** Button that cycles the colour theme. Pair with ThemeScript so a pinned theme never flashes. */
export const ThemeSwitch = () => {
  const [theme, setTheme] = useState<Theme>("system");
  useEffect(() => setTheme(stored()), []);
  const cycle = () => {
    const next = nextTheme(theme);
    setTheme(next);
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (document.startViewTransition && !still)
      document.startViewTransition(() => applyTheme(next));
    else applyTheme(next);
  };
  return (
    <Press
      onClick={cycle}
      aria-label={`Theme: ${theme}. Switch to ${nextTheme(theme)}`}
      className="bg-secondary text-secondary-fg h-6 rounded-full px-3 text-sm capitalize"
    >
      {theme}
    </Press>
  );
};
