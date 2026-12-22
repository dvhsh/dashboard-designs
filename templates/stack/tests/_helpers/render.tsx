/**
 * @file render.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Minimal component test renderer on react-dom/client and act, plus a
 *   matchMedia stub for reduced-motion and pointer queries. No testing-library.
 * @whererun [SERVER]
 */

import { NextIntlClientProvider } from "next-intl";
import { act, type ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterAll } from "vitest";
import { ENGLISH } from "@/i18n/english";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

/** Roots this test file rendered. */
const roots = new Set<Root>();

// An animation still running when jsdom goes away would render into nothing and fail the run.
afterAll(() => {
  for (const root of roots) {
    try {
      act(() => root.unmount());
    } catch {
      // The test cleared the document under a portal: there is nothing left to take down.
    }
  }
  roots.clear();
});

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
  roots.add(root);
  // Components render with the English messages, as the app's default locale.
  const wrap = (node: ReactNode) => (
    <NextIntlClientProvider locale="en" messages={ENGLISH}>
      {node}
    </NextIntlClientProvider>
  );
  act(() => root.render(wrap(ui)));
  return {
    container,
    rerender: (next: ReactNode) => act(() => root.render(wrap(next))),
    unmount: () => {
      act(() => root.unmount());
      roots.delete(root);
      container.remove();
    },
  };
};

export { act };

/** Enough for a response to be read, the cache to publish it, and the render and its effects to follow. */
const SETTLE_TURNS = 10;

/**
 * Let `ms` of real time pass, then let what it set off finish. A sleep alone is a guess about how
 * fast the machine is; each turn here waits for the event loop, so a slow one gets longer.
 * @param ms Real milliseconds to wait first, such as a debounce.
 */
export const settle = async (ms = 0): Promise<void> => {
  await act(() => new Promise((resolve) => setTimeout(resolve, ms)));
  for (let turn = 0; turn < SETTLE_TURNS; turn++)
    await act(() => new Promise((resolve) => setTimeout(resolve, 0)));
};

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
