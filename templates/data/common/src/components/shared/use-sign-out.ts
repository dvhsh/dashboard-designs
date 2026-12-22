/**
 * @file use-sign-out.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Sign out of this device and load sign-in as a full page. A soft navigation would
 *   keep the browser's query cache (the account menu's name and email, workspaces, records), and
 *   the next person to sign in on the same tab would see it until it refetched.
 * @whererun [CLIENT]
 */

"use client";

import { useCallback } from "react";

/** Full-page navigation; injectable for tests. */
const assign = (to: string) => window.location.assign(to);

/**
 * Returns the sign-out handler.
 * @param end Ends the session on the server and answers the sign-in path (`signOutAction`).
 * @param go Navigates to the sign-in page (defaults to a full page load).
 */
export const useSignOut = (end: () => Promise<string>, go: (to: string) => void = assign) =>
  useCallback(async () => {
    go(await end());
  }, [end, go]);
