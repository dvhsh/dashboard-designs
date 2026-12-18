/**
 * @file use-shown-error.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The error a React Aria input shows, with the same rules as Field: the client's own first, else the server's until the field is edited, and a new attempt brings the server's verdict back.
 * @whererun [CLIENT]
 */

"use client";

import { useState } from "react";

/**
 * The error to show: the client's own, else the server's until the field is edited. A new
 * `attempt` clears both, so a fresh server answer always shows.
 * @param error The server's error.
 * @param attempt The form state; a new value is a new submit.
 * @returns `shown`, and `setLocal`/`edit` for the input's own checks.
 */
export const useShownError = (error: string | undefined, attempt: unknown) => {
  const [local, setLocal] = useState<string>();
  const [edited, setEdited] = useState(false);
  const [seen, setSeen] = useState(attempt);
  if (seen !== attempt) {
    setSeen(attempt);
    setEdited(false);
    setLocal(undefined);
  }
  const shown = local ?? (edited ? undefined : error);
  return { shown, setLocal, edit: () => setEdited(true) };
};
