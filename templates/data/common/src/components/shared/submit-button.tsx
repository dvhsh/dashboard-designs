/**
 * @file submit-button.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The submit button of a server-action form: busy while the action runs.
 * @whererun [CLIENT]
 */
"use client";

import type { ReactNode } from "react";
import { useFormStatus } from "react-dom";
import { Press } from "@/components/shared/motion/press";

/** Submit for the enclosing form. Disabled and busy while it is pending. */
export const SubmitButton = ({
  children,
  pendingLabel,
}: {
  children: ReactNode;
  pendingLabel: string;
}) => {
  const { pending } = useFormStatus();
  return (
    <Press
      type="submit"
      disabled={pending}
      aria-busy={pending}
      className="bg-accent text-accent-fg concentric px-4 py-2 text-sm font-medium disabled:opacity-50"
    >
      {pending ? pendingLabel : children}
    </Press>
  );
};
