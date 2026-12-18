/**
 * @file toast-item.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description One toast in the stack: rises in, fades out, keeps its time left across pauses and calls the toast's onPause and onResume.
 * @whererun [CLIENT]
 */

"use client";

import { motion } from "motion/react";
import { useTranslations } from "next-intl";
import { useEffect, useRef } from "react";
import { Press } from "@/components/shared/motion/press";
import { usePrefersReducedMotion } from "@/components/shared/motion/use-prefers-reduced-motion";
import { EASED, RISE_OFFSET, STACK_SCALE_STEP, STACK_VISIBLE } from "@/constants/motion";
import { dismiss, type Toast } from "@/lib/feedback/toast-store";

const KIND_CLASS: Record<Toast["kind"], string> = {
  info: "",
  success: "border-success",
  error: "border-danger",
};

/**
 * One toast: message, optional action, close button. Runs its own timer, paused with the stack.
 * @param props.toast The toast.
 * @param props.depth Place behind the newest toast in a collapsed stack; 0 when on top or
 *   when the stack is expanded.
 * @param props.paused True while the stack is hovered, focused or the tab is hidden.
 * @param props.onClose Closes it from its own buttons and hands focus back.
 */
export const ToastItem = ({
  toast,
  depth = 0,
  paused,
  onClose,
}: {
  toast: Toast;
  depth?: number;
  paused: boolean;
  onClose: (id: string) => void;
}) => {
  const t = useTranslations("feedback");
  const remaining = useRef(toast.duration);
  const wasPaused = useRef(false);
  const reduce = usePrefersReducedMotion();

  useEffect(() => {
    if (paused) {
      if (!wasPaused.current) {
        wasPaused.current = true;
        toast.onPause?.();
      }
      return;
    }
    if (wasPaused.current) {
      wasPaused.current = false;
      toast.onResume?.();
    }
    if (remaining.current === null) return;
    const start = Date.now();
    const timer = setTimeout(() => dismiss(toast.id), remaining.current);
    return () => {
      clearTimeout(timer);
      if (remaining.current !== null)
        remaining.current = Math.max(0, remaining.current - (Date.now() - start));
    };
  }, [paused, toast]);

  return (
    <motion.li
      layout={!reduce}
      initial={{ opacity: 0, y: reduce ? 0 : RISE_OFFSET }}
      animate={{
        opacity: depth < STACK_VISIBLE ? 1 : 0,
        y: reduce ? 0 : -depth * RISE_OFFSET,
        scale: reduce ? 1 : 1 - depth * STACK_SCALE_STEP,
      }}
      exit={{ opacity: 0 }}
      transition={EASED}
      data-toast={toast.id}
      style={{ zIndex: STACK_VISIBLE - depth }}
      className={`surface-3 frame rounded-3 col-start-1 row-start-1 flex items-center gap-3 border px-4 py-3 text-sm ${KIND_CLASS[toast.kind]}`}
    >
      <p className="flex-1">{toast.message}</p>
      {toast.action && (
        <Press
          className="concentric text-accent px-2 py-1 font-medium"
          onClick={() => {
            toast.action?.run();
            onClose(toast.id);
          }}
        >
          {toast.action.label}
        </Press>
      )}
      <Press
        aria-label={t("dismiss")}
        className="concentric text-muted-fg px-2 py-1"
        onClick={() => onClose(toast.id)}
      >
        ×
      </Press>
    </motion.li>
  );
};
