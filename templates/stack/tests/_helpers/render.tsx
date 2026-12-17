/**
 * @file render.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Minimal component test renderer on react-dom/client and act, plus a
 *   matchMedia stub for reduced-motion and pointer queries. No testing-library.
 * @whererun [SERVER]
 */

import { act, type ReactNode } from "react";
import { createRoot } from "react-dom/client";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

/**
 * Answers `matchMedia` queries: true for each query in `matching`, false otherwise.
 * @param matching Media queries that match, e.g. "(prefers-reduced-motion: reduce)".
 */
export const stubMedia = (matching: string[] = []): void => {
  window.matchMedia = ((query: string) => ({
    matches: matching.some((m) => query.includes(m)),
    media: query,
    onchange: null,
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
    dispatchEvent: () => false,
  })) as typeof window.matchMedia;
};

/**
 * Renders `ui` into a fresh container attached to the document.
 * @param ui The element to render.
 */
export const render = (ui: ReactNode) => {
  const container = document.createElement("div");
  document.body.append(container);
  const root = createRoot(container);
  act(() => root.render(ui));
  return {
    container,
    rerender: (next: ReactNode) => act(() => root.render(next)),
    unmount: () => {
      act(() => root.unmount());
      container.remove();
    },
  };
};

export { act };

/**
 * jsdom has no showModal or close: stub them to toggle `open`, so focus inside works.
 * @returns Spies on showModal and close.
 */
export const stubDialog = () => {
  const calls = { showModal: 0, close: 0 };
  Object.assign(HTMLDialogElement.prototype, {
    showModal(this: HTMLDialogElement) {
      calls.showModal++;
      this.setAttribute("open", "");
    },
    close(this: HTMLDialogElement) {
      calls.close++;
      this.removeAttribute("open");
    },
  });
  return calls;
};
