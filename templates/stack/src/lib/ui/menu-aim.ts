/**
 * @file menu-aim.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Menu aim for hover submenus: while the pointer moves from an item toward its open
 *   submenu, crossing a neighbouring item does not switch submenus. The safe area is the triangle
 *   from the pointer to the submenu's near edge, so it works on either side (RTL included).
 * @whererun [CLIENT]
 */

"use client";

import { useEffect, useRef } from "react";

/** A point in viewport pixels. */
export type Point = { x: number; y: number };
/** The submenu's box, as `getBoundingClientRect` gives it. */
export type Box = { left: number; right: number; top: number; bottom: number };

/** Twice the signed area of triangle a, b, c: its sign says which side of ab c is on. */
const cross = (a: Point, b: Point, c: Point) =>
  (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);

/**
 * True when `p` lies in the triangle from `origin` to the submenu's near edge.
 * @param p Where the pointer is now.
 * @param origin Where it was before.
 * @param box The open submenu.
 */
export const inSafeTriangle = (p: Point, origin: Point, box: Box): boolean => {
  const x = box.left >= origin.x ? box.left : box.right;
  const top = { x, y: box.top };
  const bottom = { x, y: box.bottom };
  const d1 = cross(origin, top, p);
  const d2 = cross(top, bottom, p);
  const d3 = cross(bottom, origin, p);
  const negative = d1 < 0 || d2 < 0 || d3 < 0;
  const positive = d1 > 0 || d2 > 0 || d3 > 0;
  return !(negative && positive);
};

/** How long a switch waits while the pointer is on its way to the submenu. */
export const AIM_DELAY_MS = 300;

/**
 * The aim tracker, free of React so it can be tested.
 * @param submenu The open submenu's box, or null when none is open.
 * @param delay Wait before a deferred switch happens anyway.
 */
export const createAim = (submenu: () => Box | null, delay = AIM_DELAY_MS) => {
  let last: Point | null = null;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const cancel = () => {
    clearTimeout(timer);
    timer = undefined;
  };
  return {
    /** Record the pointer; call on every pointermove over the menu. */
    move: (p: Point) => {
      last = p;
    },
    /** The pointer entered an item: switch now, or after `delay` if it is heading for the submenu. */
    enter: (p: Point, activate: () => void) => {
      cancel();
      const box = submenu();
      const origin = last;
      last = p;
      if (!box || !origin || !inSafeTriangle(p, origin, box)) {
        activate();
        return;
      }
      timer = setTimeout(activate, delay);
    },
    /** Drop a pending switch (the pointer reached the submenu, or the menu closed). */
    cancel,
  };
};

/**
 * Menu aim for a hover menu. Call `move` on pointermove over the menu, `enter` when the pointer
 * enters an item, and `cancel` when it enters the submenu.
 * @param submenu Ref to the open submenu element.
 */
export const useMenuAim = (submenu: { current: HTMLElement | null }) => {
  const aim = useRef(createAim(() => submenu.current?.getBoundingClientRect() ?? null));
  useEffect(() => aim.current.cancel, []);
  return aim.current;
};
