/**
 * @file use-run-action.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Run a settings action: toast its error, refresh the page on success.
 * @whererun [CLIENT]
 */
"use client";

import { useRouter } from "@/i18n/navigation";
import type { ActionResult } from "@/lib/action";
import { toast } from "@/lib/feedback/toast-store";

/**
 * Returns `run(promise, success)`: on failure it toasts the error and returns null; on success it
 * toasts `success`, refreshes the server components and returns the data.
 */
export const useRunAction = () => {
  const router = useRouter();
  return async <T>(pending: Promise<ActionResult<T>>, success: string): Promise<T | null> => {
    const result = await pending;
    if (!result.ok) {
      toast(result.error.message, { kind: "error" });
      return null;
    }
    toast(success);
    router.refresh();
    return result.data;
  };
};
