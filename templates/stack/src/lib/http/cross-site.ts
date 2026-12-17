/**
 * @file cross-site.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Refuses cookie-authenticated requests sent from other sites, using Origin and Sec-Fetch-Site.
 * @whererun [SERVER]
 */

import { jsonError } from "@/lib/http/respond";

const FOREIGN = new Set(["cross-site", "same-site"]);

/**
 * A 403 when the request came from another site, else null. No CSRF tokens needed.
 * Skip it for bearer-authenticated routes: those carry no ambient credentials.
 * @param request Incoming request.
 * @param appUrl The app's public URL (env.APP_URL).
 */
export const refuseCrossSite = (request: Request, appUrl: string): Response | null => {
  const origin = request.headers.get("origin");
  const allowed = new Set([new URL(request.url).origin, new URL(appUrl).origin]);
  const foreignOrigin = origin !== null && !allowed.has(origin);
  const fetchSite = request.headers.get("sec-fetch-site");
  const foreignFetch = fetchSite !== null && FOREIGN.has(fetchSite);
  return foreignOrigin || foreignFetch
    ? jsonError("FORBIDDEN", "This request has to come from this site.")
    : null;
};
