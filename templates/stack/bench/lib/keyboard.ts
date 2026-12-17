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
 */
export const walkFindings = (
  stops: WalkStop[],
  expected: string[],
  opts: { forced: boolean },
): string[] => {
  const found: string[] = [];
  const first = stops[0];
  if (first && first.label !== SKIP_LABEL) found.push(`first-stop: ${first.label}`);
  for (let i = 2; i < stops.length; i++) {
    const [a, b, c] = [stops[i - 2], stops[i - 1], stops[i]];
    if (a && b && c && a.key === b.key && b.key === c.key) {
      found.push(`trap: ${c.label}`);
      break;
    }
  }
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
