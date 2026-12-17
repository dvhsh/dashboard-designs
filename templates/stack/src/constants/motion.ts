/**
 * @file motion.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Motion tokens for every animated surface. Durations step by the golden ratio
 *   (120, 190, 310 ms) and match `--duration-*` in src/app/theme.css (a test keeps them equal).
 *   Springs are critically damped: no bounce.
 * @whererun [SHARED]
 */

/** Transition durations in seconds. Nothing enters slower than `slow`. */
export const DURATION = { fast: 0.12, base: 0.19, slow: 0.31 } as const;

/** Ease-out curve (cubic-bezier control points) for every eased transition. */
export const EASE_OUT: [number, number, number, number] = [0.22, 1, 0.36, 1];

/** Quick spring for press, toggle and indicator feedback. Damping ratio about 1. */
export const SPRING_SNAPPY = { type: "spring", stiffness: 500, damping: 45, mass: 1 } as const;

/** Spring for layout reflow (reorder, expand, stack). Damping ratio about 1. */
export const SPRING_LAYOUT = { type: "spring", stiffness: 300, damping: 35, mass: 1 } as const;

/** Eased transition at a token duration. */
export const EASED = { duration: DURATION.base, ease: EASE_OUT } as const;

/** Scale applied to a pressed control. */
export const PRESS_SCALE = 0.97;

/** Pixels an entering block rises from (spacing-2). */
export const RISE_OFFSET = 8;

/** Pixels a sliding panel travels as it enters or leaves (spacing-5). */
export const SLIDE_OFFSET = 28;

/** Seconds between consecutive staggered entrances. */
export const STAGGER_STEP = 0.04;

/** Items past this index enter together, so a long list never waits on its tail. */
export const STAGGER_MAX_STEPS = 6;

/**
 * Entrance delay in seconds for the item at `index`.
 * @param index Position in the list, from 0.
 */
export const stagger = (index: number): number =>
  Math.min(Math.max(index, 0), STAGGER_MAX_STEPS) * STAGGER_STEP;

/** Milliseconds a hold-to-confirm control must be held before it fires. */
export const HOLD_TO_CONFIRM_MS = 1000;

/** Rows above this count skip per-row layout animation. */
export const LAYOUT_ROW_LIMIT = 100;

/** Width in pixels of one revealed swipe action (spacing-7). */
export const SWIPE_ACTION_WIDTH = 72;

/** How far a dragged row stretches past its limits (0 is rigid, 1 is free). */
export const DRAG_ELASTIC = 0.1;

/** Leftward fling speed (px/s) that opens a swipe row whatever its offset. */
export const SWIPE_OPEN_VELOCITY = 300;

/** Route bar: seconds to creep toward `ROUTE_PROGRESS_CAP` while a navigation is pending. */
export const ROUTE_PROGRESS_TRICKLE = 8;

/** Fraction of the width the route bar may reach before the navigation commits. */
export const ROUTE_PROGRESS_CAP = 0.9;

/** Milliseconds after which a route bar whose navigation never committed hides itself. */
export const ROUTE_PROGRESS_TIMEOUT_MS = 8000;

/** Milliseconds a removed item can be undone before the removal commits. */
export const UNDO_TIMEOUT_MS = 5000;

/** Fraction of the pointer's distance from centre a magnetic element follows. */
export const MAGNET_STRENGTH = 0.2;

/** Dots in one particle burst. */
export const PARTICLE_COUNT = 8;

/** Fraction of an overscroll pull the content follows. */
export const OVERSCROLL_RESISTANCE = 0.3;

/** Furthest overscroll travel in px (spacing-6). */
export const OVERSCROLL_MAX = 44;

/**
 * Ease-in-out curve for an element that travels across the screen while visible (a thumb, a
 * carousel slide). Enters and exits stay on `EASE_OUT`. CSS: `ease-move`.
 */
export const EASE_IN_OUT: [number, number, number, number] = [0.65, 0, 0.35, 1];

/** Scale a menu, dropdown or popover starts from, at its trigger's edge. Never from 0. */
export const POPOVER_SCALE = 0.95;

/** Exits run one golden step shorter than their entrance. */
export const EXIT_RATIO = 0.62;

/**
 * Exit duration in seconds for an entrance of `seconds`, rounded to the millisecond.
 * @param seconds The entrance duration.
 */
export const exitDuration = (seconds: number): number =>
  Math.round(seconds * EXIT_RATIO * 1000) / 1000;

/**
 * Expressive tier only (`shared/motion/expressive/`): longer, with overshoot. Damping ratio
 * about 0.5. Never on data, forms or tables (`motion-expressive` rule).
 */
export const EXPRESSIVE = {
  duration: 0.6,
  spring: { type: "spring", stiffness: 260, damping: 16, mass: 1 },
  overshoot: 1.2,
} as const;

/** Furthest 3D tilt in degrees (expressive `Tilt`). */
export const TILT_MAX_DEG = 8;

/** Milliseconds between glyph changes in expressive `TextDecode`. */
export const DECODE_STEP_MS = 30;

/** Seconds a checkmark takes to draw. */
export const CHECK_DRAW = DURATION.base;

/** Spring each odometer digit column rolls with. */
export const ODOMETER_SPRING = SPRING_LAYOUT;

/** Milliseconds a progress button shows its done state before going back to idle. */
export const PROGRESS_DONE_MS = 1500;

/** Widest a switch thumb stretches while it travels. */
export const SQUASH_STRETCH = 1.15;

/** Scale lost by each toast behind the newest in a collapsed stack. */
export const STACK_SCALE_STEP = 0.05;

/** Toasts drawn in a collapsed stack; the rest wait behind, unseen until it expands. */
export const STACK_VISIBLE = 3;

/** Scale of a lifted (dragged) row. */
export const DRAG_LIFT_SCALE = 1.03;

/** Pieces in one expressive confetti burst. */
export const CONFETTI_COUNT = 24;

/** Scale of the cards beside the active one in expressive `CarouselDepth`. */
export const CAROUSEL_SIDE_SCALE = 0.85;

/** Seconds an expressive organic shimmer takes for one slow drift. */
export const SHIMMER_DRIFT = 8;
