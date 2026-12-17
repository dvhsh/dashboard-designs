/**
 * @file keyboard.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Keyboard walk findings (WCAG 2.1.1, 2.1.2, 2.4.3, 2.4.7, 2.4.11): the skip link is the first Tab stop, nothing traps focus, every focusable element is reached, every stop shows focus, and no stop sits wholly under another element.
 * @whererun [SERVER]
 */

/** Label of the skip link, which must be the first Tab stop. */
export const SKIP_LABEL = "Skip to content";

/** Most Tab presses per walk. */
export const WALK_CAP = 200;

/** Sample points per focused element (corners and centre); all covered means obscured. */
export const SAMPLE_POINTS = 5;

/** The computed outline of a focused element. */
export type OutlineStyle = { style: string; width: string; color: string };

/**
 * Whether an outline is drawn: a style, a width above 0, and a colour that is not transparent.
 * `outline-hidden` (2px solid transparent) draws nothing outside forced colors.
 * @param o Computed outline-style, outline-width and outline-color.
 */
export const outlineDrawn = (o: OutlineStyle): boolean => {
  if (o.style === "none" || !(Number.parseFloat(o.width) > 0)) return false;
  if (o.color === "transparent") return false;
  const alpha = o.color.match(/rgba?\([^)]*[,/]\s*([\d.]+)\s*\)/)?.[1];
  return alpha === undefined || Number(alpha) > 0;
};

/** One Tab stop as measured in the page. */
export type WalkStop = {
  /** Stable id stamped on the element before the walk. */
  key: string;
  /** Accessible name or tag, for the report. */
  label: string;
  /** Computed outline is drawn (style not none, width above 0). */
  outline: boolean;
  /** box-shadow differs from the unfocused state. */
  shadowChanged: boolean;
  /** Sample points where another element is on top. */
  coveredPoints: number;
};

/**
 * Findings for one walk.
 * @param stops Tab stops in order.
 * @param expected Keys of elements that should be reached.
 * @param opts.forced Forced colors is on: box-shadow is not painted, so only an outline counts.
 * A key seen twice before the walk wraps to its first stop, or a walk that reaches WALK_CAP,
 * is a trap: focus is cycling somewhere it cannot leave.
 */
export const walkFindings = (
  stops: WalkStop[],
  expected: string[],
  opts: { forced: boolean },
): string[] => {
  const found: string[] = [];
  const first = stops[0];
  if (first && first.label !== SKIP_LABEL) found.push(`first-stop: ${first.label}`);
  const visited = new Set<string>();
  const repeat = stops.find((s) => (visited.has(s.key) ? true : (visited.add(s.key), false)));
  if (repeat) found.push(`trap: ${repeat.label}`);
  else if (stops.length >= WALK_CAP)
    found.push(`trap: no way back to the start after ${WALK_CAP} stops`);
  const reached = new Set(stops.map((s) => s.key));
  for (const key of expected) if (!reached.has(key)) found.push(`unreached: ${key}`);
  const seen = new Set<string>();
  for (const s of stops) {
    if (seen.has(s.key)) continue;
    seen.add(s.key);
    if (!s.outline && (opts.forced || !s.shadowChanged)) found.push(`no-indicator: ${s.label}`);
    if (s.coveredPoints >= SAMPLE_POINTS) found.push(`obscured: ${s.label}`);
  }
  return found;
};
