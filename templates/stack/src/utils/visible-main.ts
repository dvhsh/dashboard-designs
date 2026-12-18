/**
 * @file visible-main.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Finds the page's main region that shows. Next keeps visited pages mounted in hidden Activity trees, so `#main` and `<main>` can appear several times and the first is not always the one on screen.
 * @whererun [CLIENT]
 */

/** True when neither the element nor an ancestor is display: none or hidden. */
const shows = (el: HTMLElement): boolean => {
  if (typeof el.checkVisibility === "function" && !el.checkVisibility()) return false;
  for (let node: HTMLElement | null = el; node; node = node.parentElement) {
    if (node.hidden || getComputedStyle(node).display === "none") return false;
  }
  return true;
};

/**
 * The `<main>` that shows, made focusable (tabindex -1) so focus can move to it.
 * @param doc The document to search.
 * @returns Null when no main shows.
 */
export const visibleMain = (doc: Document = document): HTMLElement | null => {
  const main = [...doc.querySelectorAll<HTMLElement>("main")].find(shows) ?? null;
  if (main && !main.hasAttribute("tabindex")) main.tabIndex = -1;
  return main;
};
