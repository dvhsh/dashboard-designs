/**
 * @file pending-button.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description A button whose action runs in a transition: one run per press, aria-busy while it runs, a spinner only if it takes longer than DURATION.base (no flash), errors shown as error toasts.
 * @whererun [CLIENT]
 */

"use client";

import { useTranslations } from "next-intl";
import {
  type ComponentProps,
  type ReactNode,
  useEffect,
  useRef,
  useState,
  useTransition,
} from "react";
import { Press } from "@/components/shared/motion/press";
import { DURATION } from "@/constants/motion";
import { useText } from "@/i18n/use-text";
import { toast } from "@/lib/feedback/toast-store";

/**
 * Button for async work.
 * @param props.action The work. A rejection becomes an error toast with its message.
 * @param props.pendingLabel Text while it runs; the children by default.
 */
export const PendingButton = ({
  action,
  children,
  pendingLabel,
  className = "",
  ...props
}: Omit<ComponentProps<typeof Press>, "onClick" | "children"> & {
  action: () => unknown;
  children: ReactNode;
  pendingLabel?: ReactNode;
}) => {
  const t = useTranslations("feedback");
  const text = useText();
  const [pending, startTransition] = useTransition();
  const [spinner, setSpinner] = useState(false);
  const busy = useRef(false);

  useEffect(() => {
    if (!pending) return setSpinner(false);
    const timer = setTimeout(() => setSpinner(true), DURATION.base * 1000);
    return () => clearTimeout(timer);
  }, [pending]);

  const run = () => {
    if (busy.current) return;
    busy.current = true;
    startTransition(async () => {
      try {
        await action();
      } catch (e) {
        toast(e instanceof Error ? text(e.message) : t("failed"), { kind: "error" });
      } finally {
        busy.current = false;
      }
    });
  };

  return (
    <Press
      {...props}
      className={`inline-flex items-center gap-2 disabled:opacity-50 ${className}`}
      disabled={pending || props.disabled}
      aria-busy={pending}
      onClick={run}
    >
      {spinner && (
        <span
          data-spinner
          aria-hidden
          className="size-3 animate-spin rounded-full border-2 border-current border-t-transparent"
        />
      )}
      {pending && pendingLabel ? pendingLabel : children}
    </Press>
  );
};
