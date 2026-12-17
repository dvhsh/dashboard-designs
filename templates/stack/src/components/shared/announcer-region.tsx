/**
 * @file announcer-region.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The page's only live regions, mounted once in the root layout: polite status and assertive alert. Write to them with announce.
 * @whererun [SHARED]
 */

import { ANNOUNCER_ALERT_ID, ANNOUNCER_REGION_ID } from "@/lib/feedback/announce";

/** Hidden polite and assertive regions that announce writes into. Render once. */
export const AnnouncerRegion = () => (
  <>
    <p
      id={ANNOUNCER_REGION_ID}
      role="status"
      aria-live="polite"
      aria-atomic="true"
      className="sr-only"
    />
    <p
      id={ANNOUNCER_ALERT_ID}
      role="alert"
      aria-live="assertive"
      aria-atomic="true"
      className="sr-only"
    />
  </>
);
