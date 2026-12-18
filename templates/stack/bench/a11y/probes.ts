/**
 * @file probes.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Playwright probes that measure a page for the pure checks in bench/lib: the Tab walk, reflow, clipping under text resize and spacing, and desktop target sizes.
 * @whererun [SERVER]
 */

import type { Page } from "playwright";
import { outlineDrawn, WALK_CAP, type WalkStop } from "../lib/keyboard";
import type { ClipBox } from "../lib/layout";
import type { TargetRect } from "../lib/tap";

const FOCUSABLE = "a[href], button, input, select, textarea, summary, [tabindex]";
const SKIPPED = '[inert], [aria-hidden="true"], dialog:not([open]), [data-a11y-skip-walk]';

/** Text spacing override values (WCAG 1.4.12). */
const SPACING_CSS = `* { line-height: 1.5 !important; letter-spacing: 0.12em !important; word-spacing: 0.16em !important; }
p { margin-bottom: 2em !important; }`;

/**
 * Stamps a key on every element a keyboard user should reach and returns those keys. The skip
 * link is left out: the walk checks it separately as the first stop.
 * @param page The page.
 */
const stampExpected = (page: Page): Promise<string[]> =>
  page.evaluate(
    ({ focusable, skipped }) => {
      const keys: string[] = [];
      document.querySelectorAll<HTMLElement>(focusable).forEach((el, i) => {
        el.dataset.walkKey = `w${i}`;
        const disabled = el.matches(":disabled");
        const visible =
          el.getClientRects().length > 0 && getComputedStyle(el).visibility !== "hidden";
        const skip = el.closest(skipped) || el.getAttribute("href") === "#main";
        if (el.tabIndex >= 0 && !disabled && visible && !skip) keys.push(`w${i}`);
      });
      return keys;
    },
    { focusable: FOCUSABLE, skipped: SKIPPED },
  );

/**
 * Measures the focused element. An element mounted after the stamp gets its own key on first
 * focus, so late elements never share one.
 */
const measureFocus = async (page: Page): Promise<WalkStop | null> => {
  const raw = await page.evaluate(() => {
    const el = document.activeElement as HTMLElement | null;
    if (!el || el === document.body) return null;
    const style = getComputedStyle(el);
    const outline = {
      style: style.outlineStyle,
      width: style.outlineWidth,
      color: style.outlineColor,
    };
    const focusShadow = style.boxShadow;
    const r = el.getBoundingClientRect();
    const inset = 1;
    const points: [number, number][] = [
      [r.left + inset, r.top + inset],
      [r.right - inset, r.top + inset],
      [r.left + inset, r.bottom - inset],
      [r.right - inset, r.bottom - inset],
      [r.left + r.width / 2, r.top + r.height / 2],
    ];
    const covered = points.filter(([x, y]) => {
      const top = document.elementFromPoint(x, y);
      return top !== null && top !== el && !el.contains(top) && !top.contains(el);
    }).length;
    const blurredShadow = el.dataset.walkShadow ?? "none";
    if (!el.dataset.walkKey) {
      const late = Number(document.documentElement.dataset.walkLate ?? 0) + 1;
      document.documentElement.dataset.walkLate = String(late);
      el.dataset.walkKey = `late${late}`;
    }
    return {
      key: el.dataset.walkKey,
      label:
        (el.getAttribute("aria-label") ?? el.textContent ?? el.tagName).trim().slice(0, 40) ||
        el.tagName,
      skip: el.getAttribute("href") === "#main",
      outline,
      shadowChanged: focusShadow !== blurredShadow,
      coveredPoints: covered,
    };
  });
  return raw ? { ...raw, outline: outlineDrawn(raw.outline) } : null;
};

/**
 * Waits until nothing has scrolled for 100 ms (at most 1 s): focus can start a smooth scroll, and
 * the stop is judged where it comes to rest.
 * @param page The page.
 */
const settleScroll = (page: Page): Promise<void> =>
  page.evaluate(
    () =>
      new Promise<void>((resolve) => {
        const timers = { quiet: 0, limit: 0 };
        const done = () => {
          clearTimeout(timers.quiet);
          clearTimeout(timers.limit);
          document.removeEventListener("scroll", onScroll, true);
          resolve();
        };
        const onScroll = () => {
          clearTimeout(timers.quiet);
          timers.quiet = window.setTimeout(done, 100);
        };
        timers.quiet = window.setTimeout(done, 100);
        timers.limit = window.setTimeout(done, 1000);
        document.addEventListener("scroll", onScroll, true);
      }),
  );

/**
 * Tabs through the page from the top and records each stop.
 * @param page The page, freshly loaded.
 */
export const walk = async (page: Page): Promise<{ stops: WalkStop[]; expected: string[] }> => {
  const expected = await stampExpected(page);
  await page.evaluate(() => {
    document.querySelectorAll<HTMLElement>("[data-walk-key]").forEach((el) => {
      el.dataset.walkShadow = getComputedStyle(el).boxShadow;
    });
    (document.activeElement as HTMLElement | null)?.blur();
    window.scrollTo(0, 0);
  });
  const stops: WalkStop[] = [];
  for (let i = 0; i < WALK_CAP; i++) {
    await page.keyboard.press("Tab");
    await settleScroll(page);
    const stop = await measureFocus(page);
    if (!stop) break;
    if (stops.length > 0 && stop.key === stops[0]?.key) break;
    stops.push(stop);
  }
  return { stops, expected };
};

/**
 * The page's scrolling widths. Content that scrolls inside its own box (a wide table) does not
 * widen the page, so it never fails here.
 */
export const reflow = (page: Page): Promise<{ scrollWidth: number; clientWidth: number }> =>
  page.evaluate(() => {
    const root = document.scrollingElement ?? document.documentElement;
    return { scrollWidth: root.scrollWidth, clientWidth: root.clientWidth };
  });

/** Boxes with overflow hidden that hold text, as measured now. */
export const clip = (page: Page): Promise<ClipBox[]> =>
  page.evaluate(() =>
    [...document.querySelectorAll<HTMLElement>("body *")]
      .filter((el) => {
        const s = getComputedStyle(el);
        return (
          (s.overflowY === "hidden" || s.overflow === "hidden") &&
          el.getClientRects().length > 0 &&
          !el.closest('[aria-hidden="true"], .sr-only, [data-a11y-clip-ok]') &&
          s.position !== "absolute"
        );
      })
      .map((el) => ({
        label: `${el.tagName.toLowerCase()} "${(el.textContent ?? "").trim().slice(0, 30)}"`,
        scrollHeight: el.scrollHeight,
        clientHeight: el.clientHeight + 1,
        hasText: [...el.childNodes].some(
          (n) => n.nodeType === 3 && (n.textContent ?? "").trim() !== "",
        ),
      })),
  );

/** Sets the root text size to 200% (WCAG 1.4.4). */
export const resizeText = (page: Page) =>
  page.evaluate(() => {
    document.documentElement.style.fontSize = "200%";
  });

/** Injects the WCAG 1.4.12 text spacing override. */
export const spaceText = (page: Page) => page.addStyleTag({ content: SPACING_CSS });

/** Every visible interactive target's box. */
export const targets = (page: Page): Promise<TargetRect[]> =>
  page.evaluate(
    (focusable) =>
      [...document.querySelectorAll<HTMLElement>(focusable)]
        .filter(
          (el) =>
            el.getClientRects().length > 0 &&
            !el.closest('[aria-hidden="true"], [inert]') &&
            el.getAttribute("href") !== "#main",
        )
        .map((el) => {
          const r = el.getBoundingClientRect();
          const inline =
            el.tagName === "A" &&
            el.parentElement !== null &&
            getComputedStyle(el).display === "inline" &&
            (el.parentElement.textContent ?? "").trim().length >
              (el.textContent ?? "").trim().length;
          return {
            label:
              (el.getAttribute("aria-label") ?? el.textContent ?? el.tagName).trim().slice(0, 30) ||
              el.tagName,
            x: r.x,
            y: r.y,
            w: r.width,
            h: r.height,
            inline,
          };
        }),
    FOCUSABLE,
  );
